// Abasare trips (driver app) and police street reports, for mobile and web.
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const crypto = require('crypto');
const trips = require('../services/tripService');
const { AbasareError } = require('../services/abasareService');

const UPLOAD_DIR = path.join(__dirname, '../uploads/abasare');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Photos only (plate / car), max 8 MB, random file names
const imageUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
      const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/heic': '.heic' }[file.mimetype] || '.jpg';
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    }
  }),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => (/^image\//.test(file.mimetype) ? cb(null, true) : cb(new AbasareError(400, 'Only photos are allowed.')))
});

const singlePhoto = (field) => (req, res, next) => imageUpload.single(field)(req, res, (err) => {
  if (!err) return next();
  if (err instanceof AbasareError) return res.status(err.status).json({ success: false, message: err.message });
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ success: false, message: 'The photo is too large (max 8 MB).' });
  return res.status(400).json({ success: false, message: err.message || 'Photo upload failed.' });
});

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    if (req.file) fs.promises.unlink(req.file.path).catch(() => {}); // keep no orphan photos
    if (err instanceof AbasareError) return res.status(err.status).json({ success: false, message: err.message });
    return next(err);
  }
};

const driverHome = handle(async (req, res) => {
  res.json({ success: true, data: await trips.driverHome(req.user.id) });
});

const startTrip = handle(async (req, res) => {
  const trip = await trips.startTrip(req.user.id, req.body, req.file);
  res.status(201).json({ success: true, message: 'Trip started. The trip code was sent to the client.', data: trip });
});

const finishTrip = handle(async (req, res) => {
  const trip = await trips.finishTrip(req.user.id, req.params.id, req.body);
  res.json({ success: true, message: 'Trip finished.', data: trip });
});

const listTrips = handle(async (req, res) => {
  res.json({ success: true, data: await trips.listTrips({ role: req.user.role, userId: req.user.id }, req.query) });
});

const tripBars = handle(async (req, res) => {
  res.json({ success: true, data: await trips.tripBars() });
});

const createStreetReport = handle(async (req, res) => {
  const report = await trips.createStreetReport(req.user.id, req.body, req.file);
  res.status(201).json({ success: true, message: 'Report sent. All police can see it.', data: report });
});

const listStreetReports = handle(async (req, res) => {
  res.json({ success: true, data: await trips.listStreetReports(req.query) });
});

const getStreetReport = handle(async (req, res) => {
  res.json({ success: true, data: await trips.getStreetReport(parseInt(req.params.id, 10) || 0) });
});

module.exports = {
  singlePhoto,
  driverHome,
  startTrip,
  finishTrip,
  listTrips,
  tripBars,
  createStreetReport,
  listStreetReports,
  getStreetReport
};
