const express = require('express');
const router = express.Router();
const { getDashboard, getAvailablePets, getAdoptedPets } = require('../controllers/reports.controller');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/dashboard', verifyToken, requireRole('staff', 'manager'), getDashboard);
router.get('/available-pets', verifyToken, requireRole('staff', 'manager'), getAvailablePets);
router.get('/adopted-pets', verifyToken, requireRole('staff', 'manager'), getAdoptedPets);

module.exports = router;
