// Abasare trips and police street reports (mobile app + web)
const express = require('express');
const router = express.Router();
const trip = require('../controllers/tripController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.use(protect);

// Driver (Umusare)
router.get('/driver/home', authorize('worker'), trip.driverHome);
router.post('/trips', authorize('worker'), trip.singlePhoto('plate_photo'), trip.startTrip);
router.post('/trips/:id/finish', authorize('worker'), trip.finishTrip);

// Trips: driver sees own; police, police admin and system admin see all
router.get('/trips', authorize('worker', 'company', 'police', 'admin'), trip.listTrips);
router.get('/trip-bars', authorize('police', 'admin'), trip.tripBars);

// Police quick street reports, visible to all police
router.post('/street-reports', authorize('police', 'admin'), trip.singlePhoto('photo'), trip.createStreetReport);
router.get('/street-reports', authorize('police', 'admin'), trip.listStreetReports);
router.get('/street-reports/:id', authorize('police', 'admin'), trip.getStreetReport);

module.exports = router;
