const express = require('express');
const router = express.Router();
const policeController = require('../controllers/policeController');
const abasare = require('../controllers/abasareController');
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.use(protect, authorize('police', 'admin'));

// Abasare (VIP Cars drivers): police see all of them
router.get('/abasare/stats', abasare.stats);
router.get('/abasare/companies', abasare.vipCompanies);
router.get('/abasare', abasare.listDrivers);
router.get('/abasare/:id', abasare.getDriver);
router.post('/abasare/:id/block', abasare.policeBlock);
router.post('/abasare/:id/unblock', abasare.policeUnblock);
router.post('/abasare/:id/transfer', abasare.policeTransfer);

// Police station admin: manage the officers of their station
router.get('/officers', abasare.requireStationAdmin, abasare.listOfficers);
router.post('/officers', abasare.requireStationAdmin, abasare.prepareOfficerCreate, userController.createUser);
router.put('/officers/:id', abasare.requireStationAdmin, abasare.updateOfficer);
router.delete('/officers/:id', abasare.requireStationAdmin, abasare.deleteOfficer);

router.get('/dashboard', policeController.getPoliceDashboard);
router.get('/statistics', policeController.getPoliceStatistics);
router.get('/incidents', policeController.getPoliceIncidents);
router.get('/incidents/:id', policeController.getPoliceIncidentById);
router.get('/profile', policeController.getPoliceProfile);
router.get('/profile/details', policeController.getPoliceProfile);
router.post('/incidents/:id/assign', policeController.assignIncident);
router.post('/incidents/:id/update-status', policeController.updateIncidentStatus);
router.post('/incidents/:id/notes', policeController.addIncidentNotes);
router.get('/workers/:workerId/background', policeController.getWorkerBackground);
router.get('/reports', policeController.getPoliceReports);
router.get('/export', policeController.exportPoliceData);

module.exports = router;
