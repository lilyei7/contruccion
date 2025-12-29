const express = require('express');
const db = require('../db');
const bcryptjs = require('bcryptjs');
const { verifyToken } = require('./auth');

const router = express.Router();

// GET usuarios con filtro por role
router.get('/', verifyToken, (req, res) => {
  const { role } = req.query;
  let query = 'SELECT id, username, name, email, role, created_at FROM users';
  const params = [];
  
  if (role) {
    query += ' WHERE role = ?';
    params.push(role);
  }
  
  query += ' ORDER BY name ASC';
  
  db.all(query, params, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Error en servidor' });
    res.json(rows || []);
  });
});

// GET un usuario
router.get('/:id', verifyToken, (req, res) => {
  db.get('SELECT id, username, name, email, role, created_at FROM users WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: 'Error en servidor' });
    if (!row) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(row);
  });
});

// UPDATE usuario (incluyendo rol y contraseña)
router.put('/:id', verifyToken, (req, res) => {
  const { name, email, role, password } = req.body;
  
  if (!name || !email || !role) {
    return res.status(400).json({ error: 'Campos requeridos (name, email, role)' });
  }

  let query = 'UPDATE users SET name = ?, email = ?, role = ?';
  let params = [name, email, role];
  
  if (password) {
    const hashedPassword = bcryptjs.hashSync(password, 10);
    query += ', password = ?';
    params.push(hashedPassword);
  }
  
  query += ' WHERE id = ?';
  params.push(req.params.id);

  db.run(query, params, (err) => {
    if (err) return res.status(500).json({ error: 'Error al actualizar' });
    res.json({ message: 'Usuario actualizado correctamente' });
  });
});

// DELETE usuario
router.delete('/:id', verifyToken, (req, res) => {
  if (req.user.id === parseInt(req.params.id)) {
    return res.status(400).json({ error: 'No puedes eliminar tu propia cuenta' });
  }

  db.run('DELETE FROM users WHERE id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: 'Error al eliminar' });
    res.json({ message: 'Usuario eliminado' });
  });
});

module.exports = router;
