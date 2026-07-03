const express = require('express');
const router = express.Router();
const { getPets, getPetById, createPet, updatePet, deletePet } = require('../controllers/pets.controller');
const { verifyToken, requireRole } = require('../middleware/auth');

// Public — anyone browsing the site can view pets
router.get('/', getPets);
router.get('/:id', getPetById);

// Staff/manager only
router.post('/', verifyToken, requireRole('staff', 'manager'), createPet);
router.put('/:id', verifyToken, requireRole('staff', 'manager'), updatePet);
router.delete('/:id', verifyToken, requireRole('staff', 'manager'), deletePet);

module.exports = router;
