const express = require('express');
const db = require('../db');
const { verifyToken } = require('./auth');

const router = express.Router();

// GET catálogo de insumos de la empresa
router.get('/', verifyToken, (req, res) => {
  const { search, category } = req.query;

  let query = 'SELECT * FROM catalog_items WHERE 1=1';
  const params = [];

  if (search) {
    query += ' AND (name LIKE ? OR code LIKE ? OR description LIKE ?)';
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }

  query += ' ORDER BY name ASC';

  db.all(query, params, (err, items) => {
    if (err) return res.status(500).json({ error: 'Error al obtener catálogo' });
    res.json(items);
  });
});

// GET categorías únicas
router.get('/categories', verifyToken, (req, res) => {
  db.all(
    'SELECT DISTINCT category FROM catalog_items WHERE category IS NOT NULL ORDER BY category',
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'Error' });
      res.json(rows.map(r => r.category));
    }
  );
});

// GET item específico
router.get('/:id', verifyToken, (req, res) => {
  db.get(
    'SELECT * FROM catalog_items WHERE id = ?',
    [req.params.id],
    (err, item) => {
      if (err) return res.status(500).json({ error: 'Error' });
      if (!item) return res.status(404).json({ error: 'No encontrado' });
      res.json(item);
    }
  );
});

// POST crear item en catálogo
router.post('/', verifyToken, (req, res) => {
  const { code, name, description, category, unit, unit_price, supplier, notes } = req.body;

  if (!code || !name) {
    return res.status(400).json({ error: 'Código y nombre requeridos' });
  }

  db.run(
    `INSERT INTO catalog_items (company_id, code, name, description, category, unit, unit_price, supplier, notes, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [1, code, name, description || null, category || null, unit || 'pza', unit_price || 0, supplier || null, notes || null, req.user.id],
    function(err) {
      if (err) return res.status(500).json({ error: 'Error al crear item' });
      res.status(201).json({ id: this.lastID, code, name, unit_price });
    }
  );
});

// PUT actualizar item
router.put('/:id', verifyToken, (req, res) => {
  const { name, description, category, unit, unit_price, supplier, notes } = req.body;

  db.run(
    `UPDATE catalog_items 
     SET name = ?, description = ?, category = ?, unit = ?, unit_price = ?, supplier = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [name, description, category, unit, unit_price, supplier, notes, req.params.id],
    function(err) {
      if (err) return res.status(500).json({ error: 'Error al actualizar' });
      res.json({ success: true });
    }
  );
});

// DELETE item
router.delete('/:id', verifyToken, (req, res) => {
  db.run(
    'DELETE FROM catalog_items WHERE id = ?',
    [req.params.id],
    function(err) {
      if (err) return res.status(500).json({ error: 'Error al eliminar' });
      res.json({ success: true });
    }
  );
});

module.exports = router;
