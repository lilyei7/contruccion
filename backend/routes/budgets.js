const express = require('express');
const router = express.Router();
const { verifyToken } = require('./auth');
const db = require('../db');

// Obtener presupuestos de un proyecto
router.get('/project/:projectId', verifyToken, (req, res) => {
  const { projectId } = req.params;
  
  db.all(
    `SELECT b.*, 
      (SELECT COUNT(*) FROM budget_items WHERE budget_id = b.id) as items_count,
      (SELECT SUM(subtotal) FROM budget_items WHERE budget_id = b.id) as calculated_total
     FROM budgets b 
     WHERE b.project_id = ?
     ORDER BY b.created_at DESC`,
    [projectId],
    (err, budgets) => {
      if (err) {
        return res.status(500).json({ error: 'Error al obtener presupuestos' });
      }
      res.json(budgets || []);
    }
  );
});

// Obtener un presupuesto con sus partidas
router.get('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  
  // Obtener presupuesto
  db.get('SELECT * FROM budgets WHERE id = ?', [id], (err, budget) => {
    if (err) {
      return res.status(500).json({ error: 'Error al obtener presupuesto' });
    }
    if (!budget) {
      return res.status(404).json({ error: 'Presupuesto no encontrado' });
    }
    
    // Obtener partidas
    db.all(
      `SELECT * FROM budget_items 
       WHERE budget_id = ? 
       ORDER BY code ASC`,
      [id],
      (err, items) => {
        if (err) {
          return res.status(500).json({ error: 'Error al obtener partidas' });
        }
        
        res.json({
          ...budget,
          items: items || []
        });
      }
    );
  });
});

// Crear presupuesto con partidas
router.post('/', verifyToken, (req, res) => {
  const { project_id, type, items } = req.body;
  const created_by = req.user.id;
  
  if (!project_id || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Datos incompletos' });
  }
  
  // Calcular totales
  let subtotal = 0;
  items.forEach(item => {
    const itemSubtotal = (item.quantity || 0) * (item.unit_price || 0);
    subtotal += itemSubtotal;
  });
  
  const iva = subtotal * 0.16;
  const total = subtotal + iva;
  
  // Insertar presupuesto
  db.run(
    `INSERT INTO budgets (project_id, type, total, iva, created_by, created_at) 
     VALUES (?, ?, ?, ?, ?, datetime('now'))`,
    [project_id, type || 'normal', total, iva, created_by],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Error al crear presupuesto' });
      }
      
      const budgetId = this.lastID;
      
      // Insertar partidas
      const stmt = db.prepare(
        `INSERT INTO budget_items 
         (budget_id, code, name, description, quantity, unit, unit_price, subtotal, category) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      
      items.forEach(item => {
        const itemSubtotal = (item.quantity || 0) * (item.unit_price || 0);
        stmt.run(
          budgetId,
          item.code,
          item.name,
          item.description || '',
          item.quantity,
          item.unit,
          item.unit_price,
          itemSubtotal,
          item.category || 'general'
        );
      });
      
      stmt.finalize();
      
      res.status(201).json({
        id: budgetId,
        project_id,
        type: type || 'normal',
        total,
        iva,
        created_by,
        items_count: items.length
      });
    }
  );
});

// Actualizar presupuesto
router.put('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  const { type, approved_by } = req.body;
  
  db.run(
    `UPDATE budgets 
     SET type = COALESCE(?, type),
         approved_by = COALESCE(?, approved_by),
         updated_at = datetime('now')
     WHERE id = ?`,
    [type, approved_by, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Error al actualizar presupuesto' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Presupuesto no encontrado' });
      }
      res.json({ message: 'Presupuesto actualizado', id });
    }
  );
});

// Eliminar presupuesto
router.delete('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  
  // Primero eliminar partidas
  db.run('DELETE FROM budget_items WHERE budget_id = ?', [id], (err) => {
    if (err) {
      return res.status(500).json({ error: 'Error al eliminar partidas' });
    }
    
    // Luego eliminar presupuesto
    db.run('DELETE FROM budgets WHERE id = ?', [id], function(err) {
      if (err) {
        return res.status(500).json({ error: 'Error al eliminar presupuesto' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Presupuesto no encontrado' });
      }
      res.json({ message: 'Presupuesto eliminado' });
    });
  });
});

// Agregar partida a presupuesto existente
router.post('/:id/items', verifyToken, (req, res) => {
  const { id } = req.params;
  const { code, name, description, quantity, unit, unit_price, category } = req.body;
  
  if (!code || !name || !quantity || !unit || !unit_price) {
    return res.status(400).json({ error: 'Datos incompletos' });
  }
  
  const subtotal = quantity * unit_price;
  
  db.run(
    `INSERT INTO budget_items 
     (budget_id, code, name, description, quantity, unit, unit_price, subtotal, category) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, code, name, description || '', quantity, unit, unit_price, subtotal, category || 'general'],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Error al crear partida' });
      }
      
      // Recalcular total del presupuesto
      db.all(
        'SELECT SUM(subtotal) as total_sum FROM budget_items WHERE budget_id = ?',
        [id],
        (err, result) => {
          if (!err && result && result[0]) {
            const newSubtotal = result[0].total_sum || 0;
            const newIva = newSubtotal * 0.16;
            const newTotal = newSubtotal + newIva;
            
            db.run(
              'UPDATE budgets SET total = ?, iva = ?, updated_at = datetime("now") WHERE id = ?',
              [newTotal, newIva, id]
            );
          }
        }
      );
      
      res.status(201).json({
        id: this.lastID,
        budget_id: id,
        code,
        name,
        quantity,
        unit,
        unit_price,
        subtotal
      });
    }
  );
});

// Actualizar partida
router.put('/items/:itemId', verifyToken, (req, res) => {
  const { itemId } = req.params;
  const { code, name, description, quantity, unit, unit_price, category } = req.body;
  
  // Primero obtener la partida para saber su budget_id
  db.get('SELECT budget_id FROM budget_items WHERE id = ?', [itemId], (err, item) => {
    if (err || !item) {
      return res.status(404).json({ error: 'Partida no encontrada' });
    }
    
    const budgetId = item.budget_id;
    const subtotal = quantity * unit_price;
    
    db.run(
      `UPDATE budget_items 
       SET code = COALESCE(?, code),
           name = COALESCE(?, name),
           description = COALESCE(?, description),
           quantity = COALESCE(?, quantity),
           unit = COALESCE(?, unit),
           unit_price = COALESCE(?, unit_price),
           subtotal = ?,
           category = COALESCE(?, category)
       WHERE id = ?`,
      [code, name, description, quantity, unit, unit_price, subtotal, category, itemId],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Error al actualizar partida' });
        }
        
        // Recalcular total del presupuesto
        db.all(
          'SELECT SUM(subtotal) as total_sum FROM budget_items WHERE budget_id = ?',
          [budgetId],
          (err, result) => {
            if (!err && result && result[0]) {
              const newSubtotal = result[0].total_sum || 0;
              const newIva = newSubtotal * 0.16;
              const newTotal = newSubtotal + newIva;
              
              db.run(
                'UPDATE budgets SET total = ?, iva = ?, updated_at = datetime("now") WHERE id = ?',
                [newTotal, newIva, budgetId]
              );
            }
          }
        );
        
        res.json({ message: 'Partida actualizada', id: itemId });
      }
    );
  });
});

// Eliminar partida
router.delete('/items/:itemId', verifyToken, (req, res) => {
  const { itemId } = req.params;
  
  // Primero obtener la partida para saber su budget_id
  db.get('SELECT budget_id FROM budget_items WHERE id = ?', [itemId], (err, item) => {
    if (err || !item) {
      return res.status(404).json({ error: 'Partida no encontrada' });
    }
    
    const budgetId = item.budget_id;
    
    db.run('DELETE FROM budget_items WHERE id = ?', [itemId], function(err) {
      if (err) {
        return res.status(500).json({ error: 'Error al eliminar partida' });
      }
      
      // Recalcular total del presupuesto
      db.all(
        'SELECT SUM(subtotal) as total_sum FROM budget_items WHERE budget_id = ?',
        [budgetId],
        (err, result) => {
          if (!err && result && result[0]) {
            const newSubtotal = result[0].total_sum || 0;
            const newIva = newSubtotal * 0.16;
            const newTotal = newSubtotal + newIva;
            
            db.run(
              'UPDATE budgets SET total = ?, iva = ?, updated_at = datetime("now") WHERE id = ?',
              [newTotal, newIva, budgetId]
            );
          }
        }
      );
      
      res.json({ message: 'Partida eliminada' });
    });
  });
});

// Obtener resumen de presupuesto con gastos
router.get('/:id/summary', verifyToken, (req, res) => {
  const { id } = req.params;
  
  db.get(
    `SELECT b.*,
      (SELECT COUNT(*) FROM budget_items WHERE budget_id = b.id) as items_count,
      (SELECT SUM(subtotal) FROM budget_items WHERE budget_id = b.id) as total_budget,
      (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE budget_id = b.id) as total_spent,
      (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE budget_id = b.id AND status = 'Pagado') as total_paid
     FROM budgets b 
     WHERE b.id = ?`,
    [id],
    (err, summary) => {
      if (err) {
        return res.status(500).json({ error: 'Error al obtener resumen' });
      }
      if (!summary) {
        return res.status(404).json({ error: 'Presupuesto no encontrado' });
      }
      
      const remaining = (summary.total_budget || 0) - (summary.total_spent || 0);
      const percent_spent = summary.total_budget > 0 
        ? ((summary.total_spent / summary.total_budget) * 100).toFixed(2)
        : 0;
      
      res.json({
        ...summary,
        remaining,
        percent_spent
      });
    }
  );
});

module.exports = router;
