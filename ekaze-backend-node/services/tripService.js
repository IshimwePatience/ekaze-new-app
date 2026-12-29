// Abasare trips (driver mobile app) and police street reports.
const { Op } = require('sequelize');
const sequelize = require('../config/database');
const { Worker, User, Company, AbasareTrip, StreetReport, Police } = require('../models');
const { VIP_CARS } = require('../utils/fleetCategory');
const { isBlocked, AbasareError } = require('./abasareService');
const { sendSMS } = require('./smsService');

const KIGALI_TZ = 'Africa/Kigali';
const PERIOD_START = {
  today: `date_trunc('day', NOW() AT TIME ZONE '${KIGALI_TZ}')`,
  week: `date_trunc('week', NOW() AT TIME ZONE '${KIGALI_TZ}')`,
  month: `date_trunc('month', NOW() AT TIME ZONE '${KIGALI_TZ}')`
};
// "column is in this period (Kigali time)" as a Sequelize literal, or null for all time
const periodLiteral = (alias, col, period) => (PERIOD_START[period]
  ? sequelize.literal(`("${alias}"."${col}" AT TIME ZONE '${KIGALI_TZ}') >= ${PERIOD_START[period]}`)
  : null);

// RAB123A, "rab 123 a", "RAB-123A" -> RAB123A
const normalizePlate = (raw) => String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const isValidPlate = (p) => /^[A-Z0-9]{4,10}$/.test(p);

// 0788123456, 788123456, 250788123456, +250 788 123 456 -> +250788123456
const normalizeRwandaPhone = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '');
  let local = digits;
  if (local.startsWith('250')) local = local.slice(3);
  if (local.startsWith('0')) local = local.slice(1);
  return /^7[2389]\d{7}$/.test(local) ? `+250${local}` : null;
};

// Client phone, any country: "+33 6 12 34 56 78" / "0033..." -> +33612345678 (E.164, 8-15 digits);
// a number without a country code is read as a Rwanda number.
const normalizeClientPhone = (raw) => {
  const typed = String(raw || '').trim();
  let digits = typed.replace(/\D/g, '');
  if (!typed.startsWith('+') && !digits.startsWith('00')) return normalizeRwandaPhone(digits);
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('250')) return normalizeRwandaPhone(digits);
  return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
};

const toCoord = (v, max) => {
  const n = Number(v);
  return v !== undefined && v !== null && v !== '' && Number.isFinite(n) && Math.abs(n) <= max ? n : null;
};

const fileUrl = (file) => (file ? `/uploads/abasare/${file.filename}` : null);

const cleanName = (n) => String(n || '').replace(/\s*\(Worker\)\s*/gi, '').trim();

const loadDriverForUser = async (userId) => {
  const worker = await Worker.findOne({
    where: { user_id: userId },
    include: [
      { model: User, as: 'user', attributes: ['id', 'name', 'phone'] },
      { model: Company, as: 'company', attributes: ['id', 'company_name', 'company_category'] }
    ]
  });
  if (!worker) throw new AbasareError(404, 'Driver profile not found.');
  if (worker.driver_category !== VIP_CARS) {
    throw new AbasareError(403, 'Trips are only for Abasare (VIP Cars) drivers.');
  }
  return worker;
};

const serializeTrip = (t, { showOtp = false } = {}) => {
  const p = typeof t.get === 'function' ? t.get({ plain: true }) : t;
  const start = p.started_at ? new Date(p.started_at) : null;
  const end = p.finished_at ? new Date(p.finished_at) : null;
  return {
    id: p.id,
    status: p.status,
    plate_number: p.plate_number,
    plate_photo: p.plate_photo,
    client_phone: p.client_phone,
    ...(showOtp ? { client_otp: p.client_otp } : {}),
    started_at: p.started_at,
    finished_at: p.finished_at,
    duration_minutes: start ? Math.max(0, Math.round(((end || new Date()) - start) / 60000)) : null,
    start_location: p.start_lat != null ? { lat: Number(p.start_lat), lng: Number(p.start_lng) } : null,
    end_location: p.end_lat != null ? { lat: Number(p.end_lat), lng: Number(p.end_lng) } : null,
    driver: p.worker
      ? {
          id: p.worker.id,
          name: cleanName(p.worker.user?.name) || 'Driver',
          phone: p.worker.user?.phone || null,
          driving_licence_number: p.worker.driving_licence_number || null
        }
      : null,
    company: p.company ? { id: p.company.id, name: p.company.company_name } : null
  };
};

const tripIncludes = [
  {
    model: Worker,
    as: 'worker',
    attributes: ['id', 'driving_licence_number', 'company_id'],
    include: [{ model: User, as: 'user', attributes: ['id', 'name', 'phone'], paranoid: false }]
  },
  { model: Company, as: 'company', attributes: ['id', 'company_name'] }
];

// Driver: home info (green/red status, active trip)
const driverHome = async (userId) => {
  const worker = await loadDriverForUser(userId);
  const active = await AbasareTrip.findOne({ where: { worker_id: worker.id, status: 'active' }, include: tripIncludes });
  const blocked = isBlocked(worker);
  const [[counts]] = await sequelize.query(`
    SELECT
      COUNT(*) FILTER (WHERE (started_at AT TIME ZONE '${KIGALI_TZ}') >= ${PERIOD_START.today})::int AS today,
      COUNT(*) FILTER (WHERE (started_at AT TIME ZONE '${KIGALI_TZ}') >= ${PERIOD_START.week})::int AS week,
      COUNT(*) FILTER (WHERE (started_at AT TIME ZONE '${KIGALI_TZ}') >= ${PERIOD_START.month})::int AS month,
      COUNT(*)::int AS total
    FROM abasare_trips WHERE worker_id = :wid
  `, { replacements: { wid: worker.id } });
  return {
    driver: {
      id: worker.id,
      name: cleanName(worker.user?.name),
      driving_licence_number: worker.driving_licence_number,
      company: worker.company ? { id: worker.company.id, name: worker.company.company_name } : null
    },
    work_status: blocked ? 'blocked' : 'allowed',
    blocked_until: blocked ? worker.work_blocked_until : null,
    block_reason: blocked ? worker.work_block_reason : null,
    blocked_by_role: blocked ? worker.work_blocked_by_role : null,
    active_trip: active ? serializeTrip(active, { showOtp: true }) : null,
    trip_counts: counts
  };
};

// Driver starts a trip: plate photo + plate number + client phone. A code is sent to the
// client by SMS and stored; the trip starts at once (no confirmation needed).
const startTrip = async (userId, body = {}, file = null) => {
  const worker = await loadDriverForUser(userId);
  if (isBlocked(worker)) {
    throw new AbasareError(403, 'You are blocked (Red) and cannot start trips until the block ends.');
  }
  if (!file) throw new AbasareError(400, 'Take a photo of the full plate number.');
  const plate = normalizePlate(body.plate_number);
  if (!isValidPlate(plate)) throw new AbasareError(400, 'Enter a valid plate number, e.g. RAB123A.');
  const clientPhone = normalizeClientPhone(body.client_phone);
  if (!clientPhone) throw new AbasareError(400, 'Enter the client\'s phone number, e.g. 0788123456, or with the country code for a foreign number, e.g. +33612345678.');
  if (worker.user?.phone && normalizeClientPhone(worker.user.phone) === clientPhone) {
    throw new AbasareError(400, 'The client phone number cannot be your own number.');
  }

  const existing = await AbasareTrip.findOne({ where: { worker_id: worker.id, status: 'active' } });
  if (existing) throw new AbasareError(409, 'You already have a trip in progress. Finish it first.');

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  let trip;
  try {
    trip = await AbasareTrip.create({
      worker_id: worker.id,
      company_id: worker.company_id || null,
      plate_number: plate,
      plate_photo: fileUrl(file),
      client_phone: clientPhone,
      client_otp: otp,
      status: 'active',
      started_at: new Date(),
      start_lat: toCoord(body.lat, 90),
      start_lng: toCoord(body.lng, 180)
    });
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') {
      throw new AbasareError(409, 'You already have a trip in progress. Finish it first.');
    }
    throw err;
  }

  const driverName = cleanName(worker.user?.name) || 'your driver';
  sendSMS(
    clientPhone,
    `Ekaze: Your trip with ${driverName} (car ${plate}) has started. Trip code: ${otp}. Keep this code for your safety.`
  ).catch((e) => console.warn('Trip SMS notice:', e.message));

  await trip.reload({ include: tripIncludes });
  return serializeTrip(trip, { showOtp: true });
};

const finishTrip = async (userId, tripId, body = {}) => {
  const worker = await loadDriverForUser(userId);
  const trip = await AbasareTrip.findOne({ where: { id: parseInt(tripId, 10) || 0, worker_id: worker.id } });
  if (!trip) throw new AbasareError(404, 'Trip not found.');
  if (trip.status !== 'active') throw new AbasareError(409, 'This trip is already finished.');
  await trip.update({
    status: 'finished',
    finished_at: new Date(),
    end_lat: toCoord(body.lat, 90),
    end_lng: toCoord(body.lng, 180)
  });
  await trip.reload({ include: tripIncludes });
  return serializeTrip(trip);
};

const escapeLike = (s) => String(s).replace(/[\\%_]/g, (c) => `\\${c}`);

// viewer: { role, userId }. Driver sees own trips only; a VIP Cars Bar sees its drivers' trips;
// police / admin see all and can filter by Bar and driver.
const listTrips = async (viewer, query = {}) => {
  const where = {};
  const and = [];
  if (viewer.role === 'worker') {
    const worker = await loadDriverForUser(viewer.userId);
    where.worker_id = worker.id;
  } else if (viewer.role === 'company') {
    const company = await Company.findOne({ where: { user_id: viewer.userId }, attributes: ['id', 'company_category'] });
    if (!company || company.company_category !== VIP_CARS) throw new AbasareError(403, 'Only VIP Cars Bars can view Abasare trips.');
    where.company_id = company.id; // trips made while the driver worked for this Bar
  } else if (!['police', 'admin'].includes(viewer.role)) {
    throw new AbasareError(403, 'You cannot view Abasare trips.');
  } else if (/^\d+$/.test(String(query.company_id || ''))) {
    where.company_id = query.company_id;
  }
  if (viewer.role !== 'worker' && /^\d+$/.test(String(query.driver_id || ''))) where.worker_id = query.driver_id;
  if (['active', 'finished'].includes(query.status)) where.status = query.status;
  const tripPeriod = periodLiteral('AbasareTrip', 'started_at', query.period);
  if (tripPeriod) and.push(tripPeriod);
  const term = String(query.search || '').trim();
  if (term) {
    const like = `%${escapeLike(term)}%`;
    and.push({
      [Op.or]: [
        { plate_number: { [Op.iLike]: `%${escapeLike(normalizePlate(term) || term)}%` } },
        { client_phone: { [Op.iLike]: like } },
        { '$worker.user.name$': { [Op.iLike]: like } },
        { '$worker.driving_licence_number$': { [Op.iLike]: like } }
      ]
    });
  }
  if (and.length) where[Op.and] = and;

  const limit = Math.min(100, Math.max(1, parseInt(query.per_page, 10) || 20));
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const { rows, count } = await AbasareTrip.findAndCountAll({
    where,
    include: tripIncludes,
    order: [['started_at', 'DESC']],
    limit,
    offset: (page - 1) * limit,
    distinct: true,
    subQuery: false
  });
  // Drivers see their own trip codes; police / admin see them to check a trip with the client
  return {
    trips: rows.map((t) => serializeTrip(t, { showOtp: viewer.role !== 'company' })),
    pagination: { current_page: page, per_page: limit, total: count, last_page: Math.max(1, Math.ceil(count / limit)) }
  };
};

// VIP Cars Bars, for the Bar filter on the trips table (police / admin).
const tripBars = async () => {
  const rows = await Company.findAll({
    where: { company_category: VIP_CARS },
    attributes: ['id', 'company_name'],
    order: [['company_name', 'ASC']]
  });
  return rows.map((c) => ({ id: c.id, name: c.company_name }));
};

// Police quick street report: plate typed and/or photo, optional note and location.
const createStreetReport = async (userId, body = {}, file = null) => {
  const plate = normalizePlate(body.plate_number);
  if (!file && !plate) throw new AbasareError(400, 'Type the plate number or take a photo of the car.');
  if (plate && !isValidPlate(plate)) throw new AbasareError(400, 'Enter a valid plate number, e.g. RAB123A.');
  const note = String(body.note || '').trim().slice(0, 2000) || null;
  const location = String(body.location || '').trim().slice(0, 255) || null;

  // Link to an Abasare driver: the driver currently on a trip with this plate
  let workerId = null;
  if (plate) {
    const activeTrip = await AbasareTrip.findOne({ where: { plate_number: plate, status: 'active' }, order: [['started_at', 'DESC']] });
    workerId = activeTrip ? activeTrip.worker_id : null;
  }

  const report = await StreetReport.create({
    by_user_id: userId,
    plate_number: plate || null,
    photo: fileUrl(file),
    note,
    location,
    lat: toCoord(body.lat, 90),
    lng: toCoord(body.lng, 180),
    worker_id: workerId
  });
  return getStreetReport(report.id);
};

const reportIncludes = [
  {
    model: User,
    as: 'reporter',
    attributes: ['id', 'name', 'phone'],
    paranoid: false,
    include: [{ model: Police, as: 'policeProfile', attributes: ['badge_number', 'rank', 'station_name'] }]
  },
  {
    model: Worker,
    as: 'worker',
    attributes: ['id', 'driving_licence_number', 'company_id', 'work_blocked_at', 'work_blocked_until'],
    include: [
      { model: User, as: 'user', attributes: ['id', 'name', 'phone'], paranoid: false },
      { model: Company, as: 'company', attributes: ['id', 'company_name'] }
    ]
  }
];

const serializeReport = (r) => {
  const p = typeof r.get === 'function' ? r.get({ plain: true }) : r;
  return {
    id: p.id,
    plate_number: p.plate_number,
    photo: p.photo,
    note: p.note,
    location: p.location,
    coordinates: p.lat != null ? { lat: Number(p.lat), lng: Number(p.lng) } : null,
    reported_by: p.reporter ? { id: p.reporter.id, name: p.reporter.name } : null,
    driver: p.worker
      ? {
          id: p.worker.id,
          name: cleanName(p.worker.user?.name),
          phone: p.worker.user?.phone || null,
          company: p.worker.company ? { id: p.worker.company.id, name: p.worker.company.company_name } : null,
          work_status: isBlocked(p.worker) ? 'blocked' : 'allowed'
        }
      : null,
    created_at: p.created_at
  };
};

const getStreetReport = async (id) => {
  const r = await StreetReport.findByPk(id, { include: reportIncludes });
  if (!r) throw new AbasareError(404, 'Report not found.');
  return serializeReport(r);
};

const listStreetReports = async (query = {}) => {
  const where = {};
  const and = [];
  const reportPeriod = periodLiteral('StreetReport', 'created_at', query.period);
  if (reportPeriod) and.push(reportPeriod);
  const term = String(query.search || '').trim();
  if (term) {
    const like = `%${escapeLike(term)}%`;
    and.push({
      [Op.or]: [
        { plate_number: { [Op.iLike]: `%${escapeLike(normalizePlate(term) || term)}%` } },
        { note: { [Op.iLike]: like } },
        { location: { [Op.iLike]: like } },
        { '$reporter.name$': { [Op.iLike]: like } }
      ]
    });
  }
  if (and.length) where[Op.and] = and;
  const limit = Math.min(100, Math.max(1, parseInt(query.per_page, 10) || 20));
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const { rows, count } = await StreetReport.findAndCountAll({
    where,
    include: reportIncludes,
    order: [['created_at', 'DESC']],
    limit,
    offset: (page - 1) * limit,
    distinct: true,
    subQuery: false
  });
  return {
    reports: rows.map(serializeReport),
    pagination: { current_page: page, per_page: limit, total: count, last_page: Math.max(1, Math.ceil(count / limit)) }
  };
};

// Counts for dashboards
const tripCounts = async (period) => {
  const start = PERIOD_START[period] || PERIOD_START.today;
  const [[row]] = await sequelize.query(`
    SELECT
      (SELECT COUNT(*)::int FROM abasare_trips WHERE status = 'active') AS active_trips,
      (SELECT COUNT(*)::int FROM abasare_trips WHERE (started_at AT TIME ZONE '${KIGALI_TZ}') >= ${start}) AS trips_in_period,
      (SELECT COUNT(*)::int FROM street_reports WHERE (created_at AT TIME ZONE '${KIGALI_TZ}') >= ${start}) AS reports_in_period
  `);
  return row;
};

module.exports = {
  tripBars,
  normalizePlate,
  normalizeRwandaPhone,
  normalizeClientPhone,
  driverHome,
  startTrip,
  finishTrip,
  listTrips,
  createStreetReport,
  listStreetReports,
  getStreetReport,
  tripCounts
};
