const express = require('express');
const db = require('../db');
const { verifyToken } = require('./auth');

const router = express.Router();

// GET auditoría (Admin y PM pueden ver)
router.get('/', verifyToken, (req, res) => {
  // Verificar que sea admin
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'No autorizado' });
  }

  const { resource_type, resource_id, user_id, limit = 100, offset = 0 } = req.query;

  let query = 'SELECT al.*, u.username FROM audit_logs al LEFT JOIN users u ON al.user_id = u.id WHERE 1=1';
  const params = [];

  if (resource_type) {
    query += ' AND al.resource_type = ?';
    params.push(resource_type);
  }

  if (resource_id) {
    query += ' AND al.resource_id = ?';
    params.push(resource_id);
  }

  if (user_id) {
    query += ' AND al.user_id = ?';
    params.push(user_id);
  }

  query += ' ORDER BY al.created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  db.all(query, params, (err, logs) => {
    if (err) return res.status(500).json({ error: 'Error al obtener auditoría' });
    res.json(logs);
  });
});

// GET auditoría por recurso
router.get('/resource/:resourceType/:resourceId', verifyToken, (req, res) => {
  const { resourceType, resourceId } = req.params;

  db.all(
    'SELECT al.*, u.username FROM audit_logs al LEFT JOIN users u ON al.user_id = u.id WHERE al.resource_type = ? AND al.resource_id = ? ORDER BY al.created_at DESC',
    [resourceType, resourceId],
    (err, logs) => {
      if (err) return res.status(500).json({ error: 'Error' });
      res.json(logs);
    }
  );
});

module.exports = router;
