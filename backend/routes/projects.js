const express = require('express');
const db = require('../db');
const { verifyToken } = require('./auth');

const router = express.Router();

// GET todos los proyectos
router.get('/', verifyToken, (req, res) => {
  db.all('SELECT * FROM projects ORDER BY created_at DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: 'Error en servidor' });
    res.json(rows);
  });
});

// GET un proyecto
router.get('/:id', verifyToken, (req, res) => {
  db.get('SELECT * FROM projects WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: 'Error en servidor' });
    if (!row) return res.status(404).json({ error: 'Proyecto no encontrado' });
    res.json(row);
  });
});

// CREATE proyecto
router.post('/', verifyToken, (req, res) => {
  const { name, location, budget_total, start_date, end_date } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'El nombre es requerido' });
  }

  db.run(
    'INSERT INTO projects (name, location, budget_total, start_date, end_date, company_id, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [name, location, budget_total, start_date, end_date, 1, req.user.id],
    function(err) {
      if (err) return res.status(500).json({ error: 'Error al crear proyecto' });
      res.status(201).json({ id: this.lastID, name, location, budget_total, start_date, end_date });
    }
  );
});

// UPDATE proyecto
router.put('/:id', verifyToken, (req, res) => {
  const { name, location, budget_total, start_date, end_date, status, progress } = req.body;

  db.run(
    'UPDATE projects SET name = ?, location = ?, budget_total = ?, start_date = ?, end_date = ?, status = ?, progress = ? WHERE id = ?',
    [name, location, budget_total, start_date, end_date, status, progress, req.params.id],
    (err) => {
      if (err) return res.status(500).json({ error: 'Error al actualizar' });
      res.json({ message: 'Proyecto actualizado' });
    }
  );
});

// DELETE proyecto
router.delete('/:id', verifyToken, (req, res) => {
  db.run('DELETE FROM projects WHERE id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: 'Error al eliminar' });
    res.json({ message: 'Proyecto eliminado' });
  });
});

module.exports = router;
