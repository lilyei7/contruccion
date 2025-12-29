const express = require('express');
const db = require('../db');
const { verifyToken } = require('./auth');

const router = express.Router();

// GET todos los contratistas
router.get('/', verifyToken, (req, res) => {
  db.all('SELECT * FROM contractors ORDER BY name ASC', (err, rows) => {
    if (err) return res.status(500).json({ error: 'Error en servidor' });
    res.json(rows || []);
  });
});

// GET un contratista
router.get('/:id', verifyToken, (req, res) => {
  db.get('SELECT * FROM contractors WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: 'Error en servidor' });
    if (!row) return res.status(404).json({ error: 'Contratista no encontrado' });
    res.json(row);
  });
});

// CREATE contratista
router.post('/', verifyToken, (req, res) => {
  const { name, email, phone, rfc, address, type } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'El nombre es requerido' });
  }

  db.run(
    'INSERT INTO contractors (company_id, name, email, phone, rfc, address, type) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [1, name, email, phone, rfc, address, type],
    function(err) {
      if (err) return res.status(500).json({ error: 'Error al crear contratista' });
      res.status(201).json({ id: this.lastID, name, email, phone, rfc, address, type });
    }
  );
});

// UPDATE contratista
router.put('/:id', verifyToken, (req, res) => {
  const { name, email, phone, rfc, address, type } = req.body;

  db.run(
    'UPDATE contractors SET name = ?, email = ?, phone = ?, rfc = ?, address = ?, type = ? WHERE id = ?',
    [name, email, phone, rfc, address, type, req.params.id],
    (err) => {
      if (err) return res.status(500).json({ error: 'Error al actualizar' });
      res.json({ message: 'Contratista actualizado' });
    }
  );
});

// DELETE contratista
router.delete('/:id', verifyToken, (req, res) => {
  db.run('DELETE FROM contractors WHERE id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: 'Error al eliminar' });
    res.json({ message: 'Contratista eliminado' });
  });
});

// GET contratistas asignados a un proyecto
router.get('/project/:projectId/assigned', verifyToken, (req, res) => {
  db.all(
    `SELECT c.*, pc.role, pc.amount FROM contractors c
     INNER JOIN project_contractors pc ON c.id = pc.contractor_id
     WHERE pc.project_id = ?`,
    [req.params.projectId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'Error en servidor' });
      res.json(rows || []);
    }
  );
});

module.exports = router;
