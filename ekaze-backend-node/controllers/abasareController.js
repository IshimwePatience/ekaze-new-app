// Abasare (VIP Cars drivers) for Police, Police Station Admins and Bars (VIP companies).
const { Op } = require('sequelize');
const { User, Police, Company } = require('../models');
const svc = require('../services/abasareService');
const { tripCounts } = require('../services/tripService');
const { purgeUser } = require('../services/userPurgeService');
const { VIP_CARS } = require('../utils/fleetCategory');

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res, next);
  } catch (err) {
    if (err instanceof svc.AbasareError) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    return next(err);
  }
};

// ── Actors ────────────────────────────────────────────────────────────────
const policeActor = (req) => ({ userId: req.user.id, role: req.user.role === 'admin' ? 'admin' : 'police' });

// Bar = VIP Cars company. Loads req.barCompany or answers 403.
const requireBar = handle(async (req, res, next) => {
  const company = await Company.findOne({ where: { user_id: req.user.id }, attributes: ['id', 'company_name', 'company_category'] });
  if (!company) return res.status(403).json({ success: false, message: 'Only a Bar (VIP Cars company) can do this.' });
  if (company.company_category !== VIP_CARS) {
    return res.status(403).json({ success: false, message: 'Blocking and transfers are only for VIP Cars (Abasare) companies.' });
  }
  req.barCompany = company;
  return next();
});

const barActor = (req) => ({ userId: req.user.id, role: 'company', companyId: req.barCompany.id });

// Police station admin (or system admin). Loads req.stationAdmin (Police row).
const requireStationAdmin = handle(async (req, res, next) => {
  if (req.user.role === 'admin') return next();
  if (req.user.role !== 'police') return res.status(403).json({ success: false, message: 'Only a police station admin can do this.' });
  const profile = await Police.findOne({ where: { user_id: req.user.id } });
  if (!profile || !profile.is_station_admin) {
    return res.status(403).json({ success: false, message: 'Only a police admin can manage police officers.' });
  }
  req.stationAdmin = profile;
  return next();
});

// ── Police: Abasare drivers ───────────────────────────────────────────────
const listDrivers = handle(async (req, res) => {
  const data = await svc.listDrivers({
    search: req.query.search,
    status: req.query.status,
    companyId: req.query.company_id,
    page: req.query.page,
    perPage: req.query.per_page
  });
  res.json({ success: true, data });
});

const getDriver = handle(async (req, res) => {
  res.json({ success: true, data: await svc.getDriverDetail(req.params.id) });
});

const policeBlock = handle(async (req, res) => {
  const w = await svc.blockDriver(req.params.id, policeActor(req), req.body);
  res.json({ success: true, message: 'Driver blocked. They are now shown in Red.', data: svc.serializeDriver(w) });
});

const policeUnblock = handle(async (req, res) => {
  const w = await svc.unblockDriver(req.params.id, policeActor(req), req.body);
  res.json({ success: true, message: 'Block lifted. The driver is allowed to work (Green).', data: svc.serializeDriver(w) });
});

const policeTransfer = handle(async (req, res) => {
  const r = await svc.transferDriver(req.params.id, policeActor(req), req.body);
  res.json({ success: true, message: `Driver transferred to ${r.to.company_name}.` });
});

const vipCompanies = handle(async (req, res) => {
  res.json({ success: true, data: await svc.listVipCompanies() });
});

const stats = handle(async (req, res) => {
  const [data, tripData] = await Promise.all([svc.getStats(req.query.period), tripCounts(req.query.period)]);
  res.json({ success: true, data: { ...data, trips: tripData } });
});

// ── Bar (VIP company): own drivers ────────────────────────────────────────
const barStats = handle(async (req, res) => {
  res.json({ success: true, data: await svc.getStats(req.query.period, { companyId: req.barCompany.id }) });
});

const barDrivers = handle(async (req, res) => {
  const data = await svc.listDrivers({
    search: req.query.search,
    status: req.query.status,
    page: req.query.page,
    perPage: req.query.per_page
  }, { companyId: req.barCompany.id });
  res.json({ success: true, data });
});

const barBlock = handle(async (req, res) => {
  const w = await svc.blockDriver(req.params.id, barActor(req), req.body);
  res.json({ success: true, message: 'Driver blocked. They are now shown in Red.', data: svc.serializeDriver(w) });
});

const barUnblock = handle(async (req, res) => {
  const w = await svc.unblockDriver(req.params.id, barActor(req), req.body);
  res.json({ success: true, message: 'Block lifted. The driver is allowed to work (Green).', data: svc.serializeDriver(w) });
});

const barTransfer = handle(async (req, res) => {
  const r = await svc.transferDriver(req.params.id, barActor(req), req.body);
  res.json({ success: true, message: `Driver transferred to ${r.to.company_name}.` });
});

const barDriverHistory = handle(async (req, res) => {
  res.json({ success: true, data: await svc.getDriverDetail(req.params.id, { companyId: req.barCompany.id }) });
});

const barTransferTargets = handle(async (req, res) => {
  const all = await svc.listVipCompanies();
  res.json({ success: true, data: all.filter((c) => Number(c.id) !== Number(req.barCompany.id)) });
});

// ── Station admin: police officers ────────────────────────────────────────
const officerJson = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  status: u.status,
  profile_photo: u.profile_photo,
  created_at: u.created_at,
  is_station_admin: Boolean(u.policeProfile?.is_station_admin)
});

// Police admins manage all police officers (names, phone, email only).
const stationWhere = () => ({});

const listOfficers = handle(async (req, res) => {
  const term = String(req.query.search || '').trim();
  const where = { role: 'police' };
  if (term) {
    const like = `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    where[Op.or] = [{ name: { [Op.iLike]: like } }, { phone: { [Op.iLike]: like } }, { email: { [Op.iLike]: like } }];
  }
  if (req.query.status && ['active', 'suspended', 'inactive', 'pending'].includes(req.query.status)) {
    where.status = req.query.status;
  }
  const users = await User.findAll({
    where,
    attributes: ['id', 'name', 'email', 'phone', 'status', 'profile_photo', 'created_at'],
    include: [{ model: Police, as: 'policeProfile', where: stationWhere(req), required: true }],
    order: [['created_at', 'DESC']]
  });
  res.json({ success: true, data: { officers: users.map(officerJson) } });
});

// New officer: names, phone, email only. Hands over to the shared user creation
// (same checks, auto temporary password by SMS/email, own password at first login).
const prepareOfficerCreate = (req, res, next) => {
  const { name, phone, email } = req.body || {};
  req.body = {
    name,
    phone,
    email,
    role: 'police',
    is_station_admin: false,
    must_change_password: true,
    status: 'active'
  };
  next();
};

const loadOwnOfficer = async (req) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isFinite(id)) throw new svc.AbasareError(400, 'Invalid officer id.');
  const user = await User.findOne({
    where: { id, role: 'police' },
    include: [{ model: Police, as: 'policeProfile', where: stationWhere(req), required: true }]
  });
  if (!user) throw new svc.AbasareError(404, 'Police officer not found.');
  return user;
};

const updateOfficer = handle(async (req, res) => {
  const user = await loadOwnOfficer(req);
  const isSelf = Number(user.id) === Number(req.user.id);
  if (req.stationAdmin && user.policeProfile.is_station_admin && !isSelf) {
    return res.status(403).json({ success: false, message: 'You cannot change another police admin.' });
  }
  const { name, phone, email, status } = req.body;
  const updates = {};
  if (name !== undefined) {
    if (!String(name).trim()) return res.status(400).json({ success: false, message: 'Name is required.' });
    updates.name = String(name).trim();
  }
  if (phone !== undefined && String(phone).trim() !== user.phone) {
    const p = String(phone).trim();
    if (!p) return res.status(400).json({ success: false, message: 'Phone number is required.' });
    if (await User.findOne({ where: { phone: p, id: { [Op.ne]: user.id } } })) {
      return res.status(409).json({ success: false, message: 'Phone number already registered.' });
    }
    updates.phone = p;
  }
  if (email !== undefined && (String(email).trim() || null) !== user.email) {
    const e = String(email).trim() || null;
    if (e && await User.findOne({ where: { email: e, id: { [Op.ne]: user.id } } })) {
      return res.status(409).json({ success: false, message: 'Email address already registered.' });
    }
    updates.email = e;
  }
  if (status !== undefined) {
    if (!['active', 'suspended'].includes(status)) return res.status(400).json({ success: false, message: 'Status must be active or suspended.' });
    if (isSelf && status !== 'active') return res.status(400).json({ success: false, message: 'You cannot suspend your own account.' });
    updates.status = status;
  }
  await user.update(updates);
  await user.reload({ include: [{ model: Police, as: 'policeProfile' }] });
  res.json({ success: true, message: 'Officer updated.', data: officerJson(user) });
});

const deleteOfficer = handle(async (req, res) => {
  const user = await loadOwnOfficer(req);
  if (Number(user.id) === Number(req.user.id)) {
    return res.status(400).json({ success: false, message: 'You cannot delete your own account.' });
  }
  if (req.stationAdmin && user.policeProfile.is_station_admin) {
    return res.status(403).json({ success: false, message: 'You cannot delete another police admin.' });
  }
  try {
    await purgeUser(user.id);
  } catch (err) {
    return res.status(409).json({ success: false, message: `Officer could not be deleted, nothing was changed: ${err.message}` });
  }
  res.json({ success: true, message: 'Officer deleted.' });
});

module.exports = {
  requireBar,
  requireStationAdmin,
  listDrivers,
  getDriver,
  policeBlock,
  policeUnblock,
  policeTransfer,
  vipCompanies,
  stats,
  barStats,
  barDrivers,
  barBlock,
  barUnblock,
  barTransfer,
  barDriverHistory,
  barTransferTargets,
  listOfficers,
  prepareOfficerCreate,
  updateOfficer,
  deleteOfficer
};
