const express = require('express');
const router = express.Router();
const { getAdopters, createAdopter, updateAdopter, deleteAdopter } = require('../controllers/adopters.controller');
const { verifyToken, requireRole } = require('../middleware/auth');

// Public — the "adopt this pet" form registers a new adopter contact
router.post('/', createAdopter);

// Staff/manager only
router.get('/', verifyToken, requireRole('staff', 'manager'), getAdopters);
router.put('/:id', verifyToken, requireRole('staff', 'manager'), updateAdopter);
router.delete('/:id', verifyToken, requireRole('staff', 'manager'), deleteAdopter);

module.exports = router;
