const express = require('express');
const db = require('../db');
const { verifyToken } = require('./auth');

const router = express.Router();

// GET notificaciones del usuario actual
router.get('/', verifyToken, (req, res) => {
  const userId = req.user.id;
  const { unread_only } = req.query;

  let query = 'SELECT * FROM notifications WHERE user_id = ?';
  const params = [userId];

  if (unread_only === 'true') {
    query += ' AND read_at IS NULL';
  }

  query += ' ORDER BY created_at DESC LIMIT 50';

  db.all(query, params, (err, notifications) => {
    if (err) return res.status(500).json({ error: 'Error al obtener notificaciones' });
    res.json(notifications);
  });
});

// Marcar como leída
router.put('/:id/read', verifyToken, (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  db.run(
    'UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
    [id, userId],
    function(err) {
      if (err) return res.status(500).json({ error: 'Error al marcar como leída' });
      res.json({ success: true });
    }
  );
});

// Marcar todas como leídas
router.put('/read-all', verifyToken, (req, res) => {
  const userId = req.user.id;

  db.run(
    'UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE user_id = ? AND read_at IS NULL',
    [userId],
    function(err) {
      if (err) return res.status(500).json({ error: 'Error al marcar todas como leídas' });
      res.json({ success: true });
    }
  );
});

// Eliminar notificación
router.delete('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  db.run(
    'DELETE FROM notifications WHERE id = ? AND user_id = ?',
    [id, userId],
    function(err) {
      if (err) return res.status(500).json({ error: 'Error al eliminar' });
      res.json({ success: true });
    }
  );
});

// Obtener contador de no leídas
router.get('/unread-count', verifyToken, (req, res) => {
  const userId = req.user.id;

  db.get(
    'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND read_at IS NULL',
    [userId],
    (err, row) => {
      if (err) return res.status(500).json({ error: 'Error', count: 0 });
      res.json({ count: row?.count || 0 });
    }
  );
});

module.exports = router;
