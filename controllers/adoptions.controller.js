const pool = require('../config/db');

// GET /api/adoptions  (staff/manager only) — full list with names joined in
async function getAdoptions(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT a.id, a.adoption_date, a.created_at,
             p.id AS pet_id, p.name AS pet_name, p.breed AS pet_breed,
             ad.id AS adopter_id, ad.name AS adopter_name, ad.phone AS adopter_phone
      FROM adoptions a
      JOIN pets p ON p.id = a.pet_id
      JOIN adopters ad ON ad.id = a.adopter_id
      ORDER BY a.adoption_date DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch adoptions' });
  }
}

// GET /api/adoptions/mine  (logged-in adopter only — their own history)
async function getMyAdoptions(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT a.id, a.adoption_date, p.name AS pet_name, p.breed AS pet_breed
      FROM adoptions a
      JOIN pets p ON p.id = a.pet_id
      JOIN adopters ad ON ad.id = a.adopter_id
      WHERE ad.user_id = ?
      ORDER BY a.adoption_date DESC
    `, [req.user.id]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch your adoption history' });
  }
}

// POST /api/adoptions
// Body: { petId, adopterId, adoptionDate }
// Creates the adoption record AND flips the pet's status to Adopted,
// as one all-or-nothing transaction.
async function createAdoption(req, res) {
  const conn = await pool.getConnection();
  try {
    const { petId, adopterId, adoptionDate } = req.body;
    if (!petId || !adopterId || !adoptionDate) {
      conn.release();
      return res.status(400).json({ message: 'petId, adopterId and adoptionDate are required' });
    }

    await conn.beginTransaction();

    const [petRows] = await conn.query('SELECT * FROM pets WHERE id = ? FOR UPDATE', [petId]);
    if (!petRows[0]) {
      await conn.rollback(); conn.release();
      return res.status(404).json({ message: 'Pet not found' });
    }
    if (petRows[0].status === 'Adopted') {
      await conn.rollback(); conn.release();
      return res.status(409).json({ message: 'This pet has already been adopted' });
    }

    const [result] = await conn.query(
      `INSERT INTO adoptions (pet_id, adopter_id, adoption_date) VALUES (?, ?, ?)`,
      [petId, adopterId, adoptionDate]
    );
    await conn.query(`UPDATE pets SET status = 'Adopted' WHERE id = ?`, [petId]);

    await conn.commit();
    conn.release();

    res.status(201).json({ id: result.insertId, petId, adopterId, adoptionDate });
  } catch (err) {
    await conn.rollback();
    conn.release();
    console.error(err);
    res.status(500).json({ message: 'Failed to record adoption' });
  }
}

// DELETE /api/adoptions/:id  (staff/manager only)
// Reverses an adoption — deletes the record and sets the pet back to Available.
async function deleteAdoption(req, res) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query('SELECT * FROM adoptions WHERE id = ?', [req.params.id]);
    if (!rows[0]) {
      await conn.rollback(); conn.release();
      return res.status(404).json({ message: 'Adoption record not found' });
    }

    await conn.query('DELETE FROM adoptions WHERE id = ?', [req.params.id]);
    await conn.query(`UPDATE pets SET status = 'Available' WHERE id = ?`, [rows[0].pet_id]);

    await conn.commit();
    conn.release();
    res.json({ message: 'Adoption reversed, pet marked Available again' });
  } catch (err) {
    await conn.rollback();
    conn.release();
    console.error(err);
    res.status(500).json({ message: 'Failed to delete adoption' });
  }
}

module.exports = { getAdoptions, getMyAdoptions, createAdoption, deleteAdoption };
