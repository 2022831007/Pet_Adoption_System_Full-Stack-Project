const express = require('express');
const router = express.Router();
const {
  getVaccinations, createVaccination, updateVaccination, deleteVaccination,
} = require('../controllers/vaccinations.controller');
const { verifyToken, requireRole } = require('../middleware/auth');

// Public — vaccination badges shown on pet cards
router.get('/', getVaccinations);

// Staff/manager only
router.post('/', verifyToken, requireRole('staff', 'manager'), createVaccination);
router.put('/:id', verifyToken, requireRole('staff', 'manager'), updateVaccination);
router.delete('/:id', verifyToken, requireRole('staff', 'manager'), deleteVaccination);

module.exports = router;
