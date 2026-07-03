const express = require('express');
const router = express.Router();
const { getAdoptions, getMyAdoptions, createAdoption, deleteAdoption } = require('../controllers/adoptions.controller');
const { verifyToken, requireRole } = require('../middleware/auth');

// Public — completes the self-service "adopt this pet" flow
router.post('/', createAdoption);

// Logged-in adopter — their own history
router.get('/mine', verifyToken, requireRole('adopter'), getMyAdoptions);

// Staff/manager only
router.get('/', verifyToken, requireRole('staff', 'manager'), getAdoptions);
router.delete('/:id', verifyToken, requireRole('staff', 'manager'), deleteAdoption);

module.exports = router;
