// Abasare (VIP Cars drivers) work status: Green = allowed to work, Red = blocked.
// Blocks are made by Police or by the driver's Bar (VIP company) for a set time.
// Rules:
//   - Police can block any Abasare and lift any block.
//   - A Bar can block only its own drivers and lift only blocks its own Bar made.
//   - A Bar cannot replace or shorten a Police block.
//   - A blocked driver cannot be transferred to another Bar until the block ends.
const { Op } = require('sequelize');
const sequelize = require('../config/database');
const { Worker, User, Company, DriverStatusLog } = require('../models');
const { VIP_CARS } = require('../utils/fleetCategory');

const KIGALI_TZ = 'Africa/Kigali';
const DURATION_UNITS = { hours: 3600e3, days: 86400e3, weeks: 7 * 86400e3, months: 30 * 86400e3 };
const MAX_BLOCK_MS = 5 * 365 * 86400e3;

class AbasareError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const isBlocked = (w, now = new Date()) =>
  Boolean(w && w.work_blocked_at && (!w.work_blocked_until || new Date(w.work_blocked_until) > now));

const blockedWhere = (now = new Date()) => ({
  work_blocked_at: { [Op.ne]: null },
  [Op.or]: [{ work_blocked_until: null }, { work_blocked_until: { [Op.gt]: now } }]
});

const allowedWhere = (now = new Date()) => ({
  [Op.or]: [{ work_blocked_at: null }, { work_blocked_until: { [Op.lte]: now } }]
});

// Accepts { until } (date) or { duration_value, duration_unit } where unit is
// hours|days|weeks|months|indefinite. Returns { until: Date|null } (null = until lifted).
const resolveBlockUntil = (body = {}, now = new Date()) => {
  const unit = String(body.duration_unit || '').toLowerCase().trim();
  if (unit === 'indefinite') return { until: null };
  if (body.until) {
    const d = new Date(body.until);
    if (Number.isNaN(d.getTime())) throw new AbasareError(400, 'The block end date is not valid.');
    if (d <= now) throw new AbasareError(400, 'The block end date must be in the future.');
    if (d - now > MAX_BLOCK_MS) throw new AbasareError(400, 'A block can last at most 5 years. Choose "Until lifted" for longer.');
    return { until: d };
  }
  const value = Number(body.duration_value);
  if (!DURATION_UNITS[unit] || !Number.isFinite(value) || value <= 0) {
    throw new AbasareError(400, 'Say how long the block lasts (hours, days, weeks, months) or choose "Until lifted".');
  }
  const ms = value * DURATION_UNITS[unit];
  if (ms > MAX_BLOCK_MS) throw new AbasareError(400, 'A block can last at most 5 years. Choose "Until lifted" for longer.');
  return { until: new Date(now.getTime() + ms) };
};

const loadVipWorker = async (workerId, transaction) => {
  const id = parseInt(workerId, 10);
  if (!Number.isFinite(id)) throw new AbasareError(400, 'Invalid driver id.');
  const worker = await Worker.findByPk(id, {
    include: [
      { model: User, as: 'user', attributes: ['id', 'name', 'phone'] },
      { model: Company, as: 'company', attributes: ['id', 'company_name', 'company_category'] }
    ],
    transaction,
    lock: transaction ? { level: transaction.LOCK.UPDATE, of: Worker } : undefined
  });
  if (!worker) throw new AbasareError(404, 'Driver not found.');
  if (worker.driver_category !== VIP_CARS) {
    throw new AbasareError(400, 'This driver is not an Abasare (VIP Cars) driver.');
  }
  return worker;
};

// actor = { userId, role: 'police'|'company'|'admin', companyId? }
const assertCompanyOwns = (actor, worker) => {
  if (actor.role === 'company' && Number(worker.company_id) !== Number(actor.companyId)) {
    throw new AbasareError(403, 'This driver is not registered under your Bar.');
  }
};

const blockDriver = async (workerId, actor, body = {}) => {
  const reason = String(body.reason || '').trim();
  if (reason.length < 3) throw new AbasareError(400, 'Write the reason for blocking this driver.');
  const { until } = resolveBlockUntil(body);

  return sequelize.transaction(async (transaction) => {
    const worker = await loadVipWorker(workerId, transaction);
    assertCompanyOwns(actor, worker);
    if (actor.role === 'company' && isBlocked(worker) && worker.work_blocked_by_role === 'police') {
      throw new AbasareError(409, 'This driver is already blocked by Police. Only Police can change that block.');
    }
    const now = new Date();
    await worker.update({
      work_blocked_at: now,
      work_blocked_until: until,
      work_block_reason: reason,
      work_blocked_by_role: actor.role,
      work_blocked_by_user_id: actor.userId,
      work_blocked_by_company_id: actor.role === 'company' ? actor.companyId : null
    }, { transaction });
    await DriverStatusLog.create({
      worker_id: worker.id,
      action: 'block',
      by_user_id: actor.userId,
      by_role: actor.role,
      reason,
      blocked_until: until,
      from_company_id: worker.company_id || null
    }, { transaction });
    return worker;
  });
};

const unblockDriver = async (workerId, actor, body = {}) => {
  const reason = String(body.reason || '').trim() || null;
  return sequelize.transaction(async (transaction) => {
    const worker = await loadVipWorker(workerId, transaction);
    assertCompanyOwns(actor, worker);
    if (!isBlocked(worker)) throw new AbasareError(409, 'This driver is not blocked.');
    if (actor.role === 'company') {
      if (worker.work_blocked_by_role !== 'company' || Number(worker.work_blocked_by_company_id) !== Number(actor.companyId)) {
        throw new AbasareError(403, worker.work_blocked_by_role === 'police'
          ? 'This driver was blocked by Police. Only Police can lift it.'
          : 'This block was not made by your Bar.');
      }
    }
    await worker.update({
      work_blocked_at: null,
      work_blocked_until: null,
      work_block_reason: null,
      work_blocked_by_role: null,
      work_blocked_by_user_id: null,
      work_blocked_by_company_id: null
    }, { transaction });
    await DriverStatusLog.create({
      worker_id: worker.id,
      action: 'unblock',
      by_user_id: actor.userId,
      by_role: actor.role,
      reason,
      from_company_id: worker.company_id || null
    }, { transaction });
    return worker;
  });
};

const transferDriver = async (workerId, actor, body = {}) => {
  const toId = parseInt(body.to_company_id, 10);
  if (!Number.isFinite(toId)) throw new AbasareError(400, 'Choose the Bar to transfer this driver to.');
  const reason = String(body.reason || '').trim() || null;

  return sequelize.transaction(async (transaction) => {
    const worker = await loadVipWorker(workerId, transaction);
    assertCompanyOwns(actor, worker);
    if (isBlocked(worker)) {
      throw new AbasareError(409, 'A blocked driver cannot be transferred. Lift the block first.');
    }
    if (Number(worker.company_id) === toId) throw new AbasareError(400, 'The driver is already in that Bar.');
    const target = await Company.findByPk(toId, { attributes: ['id', 'company_name', 'company_category'], transaction });
    if (!target) throw new AbasareError(404, 'Target Bar not found.');
    if (target.company_category !== VIP_CARS) {
      throw new AbasareError(400, 'Abasare can only be transferred to another VIP Cars (Bar) company.');
    }
    const fromId = worker.company_id || null;
    await worker.update({ company_id: toId, driver_category: VIP_CARS }, { transaction });
    await DriverStatusLog.create({
      worker_id: worker.id,
      action: 'transfer',
      by_user_id: actor.userId,
      by_role: actor.role,
      reason,
      from_company_id: fromId,
      to_company_id: toId
    }, { transaction });
    return { worker, from_company_id: fromId, to: target };
  });
};

const serializeDriver = (w, now = new Date()) => {
  const plain = typeof w.get === 'function' ? w.get({ plain: true }) : w;
  const ext = plain.extended_profile && typeof plain.extended_profile === 'object' ? plain.extended_profile : {};
  const blocked = isBlocked(plain, now);
  return {
    id: plain.id,
    user_id: plain.user_id,
    name: (plain.user?.name || '').replace(/\s*\(Worker\)\s*/gi, '').trim() || 'Driver',
    phone: plain.user?.phone || null,
    email: plain.user?.email || null,
    national_id: plain.user?.national_id || null,
    profile_photo: plain.user?.profile_photo || null,
    district: plain.user?.district || null,
    driving_licence_number: plain.driving_licence_number || ext.driving_licence_number || null,
    driving_licence_expiry: ext.driving_licence_expiry || null,
    company: plain.company ? { id: plain.company.id, name: plain.company.company_name } : null,
    work_status: blocked ? 'blocked' : 'allowed',
    blocked_at: blocked ? plain.work_blocked_at : null,
    blocked_until: blocked ? plain.work_blocked_until : null,
    block_reason: blocked ? plain.work_block_reason : null,
    blocked_by_role: blocked ? plain.work_blocked_by_role : null,
    blocked_by_company_id: blocked ? plain.work_blocked_by_company_id : null,
    created_at: plain.created_at
  };
};

const escapeLike = (s) => String(s).replace(/[\\%_]/g, (c) => `\\${c}`);

// List Abasare drivers. scope.companyId limits to one Bar.
const listDrivers = async ({ search, status, companyId, page = 1, perPage = 20 } = {}, scope = {}) => {
  const now = new Date();
  const base = { driver_category: VIP_CARS };
  if (scope.companyId) base.company_id = scope.companyId;
  else if (companyId && Number.isFinite(parseInt(companyId, 10))) base.company_id = parseInt(companyId, 10);

  const term = String(search || '').trim();
  if (term) {
    const like = `%${escapeLike(term)}%`;
    const upper = term.toUpperCase().replace(/\s+/g, '');
    base[Op.and] = [{
      [Op.or]: [
        { '$user.name$': { [Op.iLike]: like } },
        { '$user.phone$': { [Op.iLike]: like } },
        { '$user.national_id$': { [Op.iLike]: like } },
        { driving_licence_number: { [Op.in]: [term.toUpperCase(), upper] } },
        { '$company.company_name$': { [Op.iLike]: like } }
      ]
    }];
  }

  const include = [
    { model: User, as: 'user', attributes: ['id', 'name', 'phone', 'email', 'national_id', 'profile_photo', 'district'], required: true },
    { model: Company, as: 'company', attributes: ['id', 'company_name'], required: false }
  ];

  // Status filter and search both use Op.or, so they are nested under Op.and
  const where = { ...base };
  if (status === 'blocked' || status === 'allowed') {
    where[Op.and] = [...(base[Op.and] || []), status === 'blocked' ? blockedWhere(now) : allowedWhere(now)];
  }

  const limit = Math.min(100, Math.max(1, parseInt(perPage, 10) || 20));
  const pageNum = Math.max(1, parseInt(page, 10) || 1);

  const { rows, count } = await Worker.findAndCountAll({
    where,
    include,
    order: [['created_at', 'DESC']],
    limit,
    offset: (pageNum - 1) * limit,
    distinct: true,
    subQuery: false
  });

  const countFor = async (extra) => Worker.count({
    where: { ...base, [Op.and]: [...(base[Op.and] || []), ...(extra ? [extra] : [])] },
    include,
    distinct: true,
    col: 'id'
  });
  const [all, allowed, blocked] = await Promise.all([
    countFor(null), countFor(allowedWhere(now)), countFor(blockedWhere(now))
  ]);

  return {
    drivers: rows.map((w) => serializeDriver(w, now)),
    counts: { all, allowed, blocked },
    pagination: { current_page: pageNum, per_page: limit, total: count, last_page: Math.max(1, Math.ceil(count / limit)) }
  };
};

const getDriverDetail = async (workerId, scope = {}) => {
  const worker = await Worker.findByPk(parseInt(workerId, 10), {
    include: [
      { model: User, as: 'user', attributes: ['id', 'name', 'phone', 'email', 'national_id', 'profile_photo', 'district'] },
      { model: Company, as: 'company', attributes: ['id', 'company_name'] }
    ]
  });
  if (!worker || worker.driver_category !== VIP_CARS) throw new AbasareError(404, 'Abasare driver not found.');
  if (scope.companyId && Number(worker.company_id) !== Number(scope.companyId)) {
    throw new AbasareError(403, 'This driver is not registered under your Bar.');
  }
  const logs = await DriverStatusLog.findAll({
    where: { worker_id: worker.id },
    include: [
      { model: User, as: 'actor', attributes: ['id', 'name'] },
      { model: Company, as: 'fromCompany', attributes: ['id', 'company_name'] },
      { model: Company, as: 'toCompany', attributes: ['id', 'company_name'] }
    ],
    order: [['created_at', 'DESC']],
    limit: 50
  });
  return { ...serializeDriver(worker), history: logs.map(serializeLog) };
};

const serializeLog = (l) => {
  const p = typeof l.get === 'function' ? l.get({ plain: true }) : l;
  return {
    id: p.id,
    action: p.action,
    by_role: p.by_role,
    by_name: p.actor?.name || null,
    reason: p.reason,
    blocked_until: p.blocked_until,
    from_company: p.fromCompany ? { id: p.fromCompany.id, name: p.fromCompany.company_name } : null,
    to_company: p.toCompany ? { id: p.toCompany.id, name: p.toCompany.company_name } : null,
    driver: p.worker ? { id: p.worker.id, name: (p.worker.user?.name || '').replace(/\s*\(Worker\)\s*/gi, '').trim() } : undefined,
    created_at: p.created_at
  };
};

const listVipCompanies = async () => {
  const rows = await Company.findAll({
    where: { company_category: VIP_CARS },
    attributes: ['id', 'company_name'],
    order: [['company_name', 'ASC']]
  });
  return rows.map((c) => ({ id: c.id, name: c.company_name }));
};

// Period window in Kigali time. today = per hour; week = Mon..today per day; month = 1st..today per day.
const periodWindow = (period) => {
  const p = ['today', 'week', 'month'].includes(period) ? period : 'today';
  const startSql = {
    today: `date_trunc('day', NOW() AT TIME ZONE '${KIGALI_TZ}')`,
    week: `date_trunc('week', NOW() AT TIME ZONE '${KIGALI_TZ}')`,
    month: `date_trunc('month', NOW() AT TIME ZONE '${KIGALI_TZ}')`
  }[p];
  return { period: p, startSql };
};

// Dashboard numbers for Police (all Abasare) or one Bar (scope.companyId).
const getStats = async (period, scope = {}) => {
  const { period: p, startSql } = periodWindow(period);
  const repl = { companyId: scope.companyId || null };
  const companyFilterW = scope.companyId ? 'AND w.company_id = :companyId' : '';
  const companyFilterL = scope.companyId
    ? 'AND (l.from_company_id = :companyId OR l.to_company_id = :companyId)'
    : '';

  const [[totals]] = await sequelize.query(`
    SELECT
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE w.work_blocked_at IS NOT NULL AND (w.work_blocked_until IS NULL OR w.work_blocked_until > NOW()))::int AS blocked,
      COUNT(*) FILTER (WHERE w.work_blocked_at IS NOT NULL AND (w.work_blocked_until IS NULL OR w.work_blocked_until > NOW()) AND w.work_blocked_by_role = 'police')::int AS blocked_by_police,
      COUNT(*) FILTER (WHERE w.work_blocked_at IS NOT NULL AND (w.work_blocked_until IS NULL OR w.work_blocked_until > NOW()) AND w.work_blocked_by_role = 'company')::int AS blocked_by_bar,
      COUNT(*) FILTER (WHERE (w.created_at AT TIME ZONE '${KIGALI_TZ}') >= ${startSql})::int AS registered_in_period
    FROM workers w
    JOIN users u ON u.id = w.user_id AND u.deleted_at IS NULL
    WHERE w.driver_category = '${VIP_CARS}' ${companyFilterW}
  `, { replacements: repl });

  const [[bars]] = await sequelize.query(
    `SELECT COUNT(*)::int AS n FROM companies WHERE company_category = '${VIP_CARS}'`
  );

  const bucketExpr = p === 'today'
    ? `EXTRACT(HOUR FROM (l.created_at AT TIME ZONE '${KIGALI_TZ}'))::int`
    : `to_char((l.created_at AT TIME ZONE '${KIGALI_TZ}')::date, 'YYYY-MM-DD')`;

  const [actionRows] = await sequelize.query(`
    SELECT ${bucketExpr} AS bucket, l.action, l.by_role, COUNT(*)::int AS n
    FROM driver_status_logs l
    JOIN workers w ON w.id = l.worker_id
    WHERE w.driver_category = '${VIP_CARS}' ${companyFilterL}
      AND (l.created_at AT TIME ZONE '${KIGALI_TZ}') >= ${startSql}
    GROUP BY 1, 2, 3
  `, { replacements: repl });

  const regBucket = p === 'today'
    ? `EXTRACT(HOUR FROM (w.created_at AT TIME ZONE '${KIGALI_TZ}'))::int`
    : `to_char((w.created_at AT TIME ZONE '${KIGALI_TZ}')::date, 'YYYY-MM-DD')`;
  const [regRows] = await sequelize.query(`
    SELECT ${regBucket} AS bucket, COUNT(*)::int AS n
    FROM workers w
    JOIN users u ON u.id = w.user_id AND u.deleted_at IS NULL
    WHERE w.driver_category = '${VIP_CARS}' ${companyFilterW}
      AND (w.created_at AT TIME ZONE '${KIGALI_TZ}') >= ${startSql}
    GROUP BY 1
  `, { replacements: repl });

  // Build the empty series in Kigali time, then fill it.
  const [[{ today }]] = await sequelize.query(
    `SELECT to_char((NOW() AT TIME ZONE '${KIGALI_TZ}')::date, 'YYYY-MM-DD') AS today`
  );
  const [[{ start }]] = await sequelize.query(`SELECT to_char((${startSql})::date, 'YYYY-MM-DD') AS start`);
  const series = [];
  const index = new Map();
  if (p === 'today') {
    for (let h = 0; h < 24; h += 1) {
      const row = { key: h, label: `${String(h).padStart(2, '0')}:00`, blocks: 0, unblocks: 0, transfers: 0, registered: 0 };
      series.push(row); index.set(String(h), row);
    }
  } else {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const d = new Date(`${start}T00:00:00Z`);
    const end = new Date(`${today}T00:00:00Z`);
    while (d <= end) {
      const key = d.toISOString().slice(0, 10);
      const label = p === 'week' ? dayNames[d.getUTCDay()] : String(d.getUTCDate());
      const row = { key, label, blocks: 0, unblocks: 0, transfers: 0, registered: 0 };
      series.push(row); index.set(key, row);
      d.setUTCDate(d.getUTCDate() + 1);
    }
  }

  const sums = { blocks: 0, unblocks: 0, transfers: 0, police_blocks: 0, bar_blocks: 0 };
  for (const r of actionRows) {
    const row = index.get(String(r.bucket));
    const n = Number(r.n) || 0;
    const field = r.action === 'block' ? 'blocks' : r.action === 'unblock' ? 'unblocks' : r.action === 'transfer' ? 'transfers' : null;
    if (!field) continue;
    if (row) row[field] += n;
    sums[field] += n;
    if (r.action === 'block' && r.by_role === 'police') sums.police_blocks += n;
    if (r.action === 'block' && r.by_role === 'company') sums.bar_blocks += n;
  }
  for (const r of regRows) {
    const row = index.get(String(r.bucket));
    if (row) row.registered += Number(r.n) || 0;
  }

  const recent = await DriverStatusLog.findAll({
    include: [
      {
        model: Worker, as: 'worker', attributes: ['id', 'company_id', 'driver_category'],
        where: { driver_category: VIP_CARS },
        include: [{ model: User, as: 'user', attributes: ['id', 'name'] }]
      },
      { model: User, as: 'actor', attributes: ['id', 'name'] },
      { model: Company, as: 'fromCompany', attributes: ['id', 'company_name'] },
      { model: Company, as: 'toCompany', attributes: ['id', 'company_name'] }
    ],
    where: scope.companyId
      ? { [Op.or]: [{ from_company_id: scope.companyId }, { to_company_id: scope.companyId }] }
      : {},
    order: [['created_at', 'DESC']],
    limit: 10
  });

  let barRows = [];
  if (!scope.companyId) {
    [barRows] = await sequelize.query(`
      SELECT c.id, c.company_name AS name,
        COUNT(w.id)::int AS drivers,
        COUNT(w.id) FILTER (WHERE w.work_blocked_at IS NOT NULL AND (w.work_blocked_until IS NULL OR w.work_blocked_until > NOW()))::int AS blocked
      FROM companies c
      LEFT JOIN workers w ON w.company_id = c.id AND w.driver_category = '${VIP_CARS}'
      WHERE c.company_category = '${VIP_CARS}'
      GROUP BY c.id, c.company_name
      ORDER BY drivers DESC, c.company_name ASC
      LIMIT 10
    `);
  }

  return {
    period: p,
    totals: {
      drivers: totals.total,
      allowed: totals.total - totals.blocked,
      blocked: totals.blocked,
      blocked_by_police: totals.blocked_by_police,
      blocked_by_bar: totals.blocked_by_bar,
      bars: bars.n,
      registered_in_period: totals.registered_in_period
    },
    period_totals: sums,
    series,
    recent_activity: recent.map(serializeLog),
    bars: barRows.map((b) => ({ ...b, allowed: b.drivers - b.blocked }))
  };
};

module.exports = {
  AbasareError,
  isBlocked,
  blockedWhere,
  allowedWhere,
  resolveBlockUntil,
  blockDriver,
  unblockDriver,
  transferDriver,
  listDrivers,
  getDriverDetail,
  listVipCompanies,
  serializeDriver,
  getStats
};
