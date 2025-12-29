const express = require('express');
const db = require('../db');
const { verifyToken } = require('./auth');

const router = express.Router();

// GET todos los reportes de un proyecto
router.get('/project/:projectId', verifyToken, (req, res) => {
  db.all(
    'SELECT * FROM progress_reports WHERE project_id = ? ORDER BY week DESC',
    [req.params.projectId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'Error en servidor' });
      res.json(rows || []);
    }
  );
});

// GET un reporte
router.get('/:id', verifyToken, (req, res) => {
  db.get('SELECT * FROM progress_reports WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: 'Error en servidor' });
    if (!row) return res.status(404).json({ error: 'Reporte no encontrado' });
    res.json(row);
  });
});

// CREATE reporte
router.post('/', verifyToken, (req, res) => {
  const { project_id, week, planned_amount, real_amount, percent, notes } = req.body;

  if (!project_id) {
    return res.status(400).json({ error: 'El proyecto es requerido' });
  }

  db.run(
    `INSERT INTO progress_reports (project_id, week, planned_amount, real_amount, percent, notes, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [project_id, week, planned_amount, real_amount, percent, notes, req.user.id],
    function(err) {
      if (err) return res.status(500).json({ error: 'Error al crear reporte' });
      res.status(201).json({ id: this.lastID, project_id, week, planned_amount, real_amount, percent, notes });
    }
  );
});

// UPDATE reporte
router.put('/:id', verifyToken, (req, res) => {
  const { week, planned_amount, real_amount, percent, notes } = req.body;

  db.run(
    'UPDATE progress_reports SET week = ?, planned_amount = ?, real_amount = ?, percent = ?, notes = ? WHERE id = ?',
    [week, planned_amount, real_amount, percent, notes, req.params.id],
    (err) => {
      if (err) return res.status(500).json({ error: 'Error al actualizar' });
      res.json({ message: 'Reporte actualizado' });
    }
  );
});

// DELETE reporte
router.delete('/:id', verifyToken, (req, res) => {
  db.run('DELETE FROM progress_reports WHERE id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: 'Error al eliminar' });
    res.json({ message: 'Reporte eliminado' });
  });
});

module.exports = router;
