const express = require('express');
const router = express.Router();
const { getAdopters, getMyAdopter, createAdopter, updateAdopter, deleteAdopter } = require('../controllers/adopters.controller');
const { verifyToken, requireRole } = require('../middleware/auth');

// Public — the "adopt this pet" form registers a new adopter contact
router.post('/', createAdopter);

// Logged-in user — their own adopter profile (get or auto-create)
router.get('/me', verifyToken, getMyAdopter);

// Staff/manager only
router.get('/', verifyToken, requireRole('staff', 'manager'), getAdopters);
router.put('/:id', verifyToken, requireRole('staff', 'manager'), updateAdopter);
router.delete('/:id', verifyToken, requireRole('staff', 'manager'), deleteAdopter);

module.exports = router;