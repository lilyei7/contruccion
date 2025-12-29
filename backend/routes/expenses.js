const express = require('express');
const router = express.Router();
const { verifyToken } = require('./auth');
const db = require('../db');
const { createAuditLog, createNotification, getAdminsAndPMs } = require('../utils/audit');

// Obtener gastos de un proyecto
router.get('/project/:projectId', verifyToken, (req, res) => {
  const { projectId } = req.params;
  const { status, budget_item_id } = req.query;
  
  let query = `
    SELECT e.*, 
      bi.name as budget_item_name,
      bi.code as budget_item_code,
      c.name as contractor_name
    FROM expenses e
    LEFT JOIN budget_items bi ON e.budget_item_id = bi.id
    LEFT JOIN contractors c ON e.contractor_id = c.id
    WHERE e.project_id = ?
  `;
  
  const params = [projectId];
  
  if (status) {
    query += ' AND e.status = ?';
    params.push(status);
  }
  
  if (budget_item_id) {
    query += ' AND e.budget_item_id = ?';
    params.push(budget_item_id);
  }
  
  query += ' ORDER BY e.date DESC, e.created_at DESC';
  
  db.all(query, params, (err, expenses) => {
    if (err) {
      return res.status(500).json({ error: 'Error al obtener gastos' });
    }
    res.json(expenses || []);
  });
});

// Obtener un gasto
router.get('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  
  db.get(
    `SELECT e.*, 
      bi.name as budget_item_name,
      bi.code as budget_item_code,
      bi.subtotal as budget_item_total,
      c.name as contractor_name
     FROM expenses e
     LEFT JOIN budget_items bi ON e.budget_item_id = bi.id
     LEFT JOIN contractors c ON e.contractor_id = c.id
     WHERE e.id = ?`,
    [id],
    (err, expense) => {
      if (err) {
        return res.status(500).json({ error: 'Error al obtener gasto' });
      }
      if (!expense) {
        return res.status(404).json({ error: 'Gasto no encontrado' });
      }
      res.json(expense);
    }
  );
});

// Crear gasto
router.post('/', verifyToken, (req, res) => {
  const { 
    project_id, 
    budget_item_id, 
    contractor_id, 
    amount, 
    date, 
    type, 
    description,
    attachments 
  } = req.body;
  
  if (!project_id || !amount || !date) {
    return res.status(400).json({ error: 'Datos incompletos (project_id, amount, date requeridos)' });
  }
  
  // Validar que no exceda el presupuesto de la partida
  if (budget_item_id) {
    db.get(
      `SELECT bi.subtotal,
        COALESCE(SUM(e.amount), 0) as total_spent
       FROM budget_items bi
       LEFT JOIN expenses e ON e.budget_item_id = bi.id AND e.status != 'Rechazado'
       WHERE bi.id = ?
       GROUP BY bi.id`,
      [budget_item_id],
      (err, budgetItem) => {
        if (err) {
          return res.status(500).json({ error: 'Error al validar presupuesto' });
        }
        
        if (budgetItem) {
          const remaining = budgetItem.subtotal - budgetItem.total_spent;
          if (amount > remaining) {
            return res.status(400).json({ 
              error: 'El gasto excede el presupuesto disponible de la partida',
              budget_available: remaining,
              amount_requested: amount
            });
          }
        }
        
        createExpense();
      }
    );
  } else {
    createExpense();
  }
  
  function createExpense() {
    db.run(
      `INSERT INTO expenses 
       (project_id, budget_item_id, contractor_id, amount, date, type, description, status, attachments, created_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
      [
        project_id,
        budget_item_id || null,
        contractor_id || null,
        amount,
        date,
        type || 'material',
        description || '',
        'Pendiente',
        attachments ? JSON.stringify(attachments) : '[]'
      ],
      async function(err) {
        if (err) {
          return res.status(500).json({ error: 'Error al crear gasto' });
        }

        const expenseId = this.lastID;

        // Crear auditoría y notificaciones
        try {
          await createAuditLog(
            req.user.id,
            'CREATE',
            'expense',
            expenseId,
            `Gasto de $${amount}`,
            null,
            { project_id, amount, type, date }
          );

          const adminsPMs = await getAdminsAndPMs();
          for (const userId of adminsPMs) {
            await createNotification(
              userId,
              'warning',
              'Nuevo gasto pendiente de aprobación',
              `Se registró un gasto de $${amount}`,
              'expense',
              expenseId
            );
          }
        } catch (e) {
          console.error('Error auditoría:', e);
        }
        
        res.status(201).json({
          id: expenseId,
          project_id,
          amount,
          status: 'Pendiente',
          date
        });
      }
    );
  }
});

// Actualizar gasto (cambiar estado o datos)
router.put('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  const { status, amount, date, type, description, contractor_id, reason } = req.body;
  
  // Si se cambia el status, registrar quién y cuándo
  const user_id = req.user.id;
  
  // Validar transiciones de estado
  if (status) {
    const validTransitions = {
      'Pendiente': ['Autorizado', 'Rechazado'],
      'Autorizado': ['Pagado', 'Rechazado'],
      'Pagado': [],
      'Rechazado': []
    };
    
    db.get('SELECT status FROM expenses WHERE id = ?', [id], (err, expense) => {
      if (err || !expense) {
        return res.status(404).json({ error: 'Gasto no encontrado' });
      }
      
      if (status !== expense.status) {
        const allowed = validTransitions[expense.status] || [];
        if (!allowed.includes(status)) {
          return res.status(400).json({ 
            error: `No se puede cambiar de ${expense.status} a ${status}`,
            allowed_statuses: allowed
          });
        }
      }
      
      updateExpense();
    });
  } else {
    updateExpense();
  }
  
  function updateExpense() {
    const fields = [];
    const values = [];
    
    if (amount !== undefined) {
      fields.push('amount = ?');
      values.push(amount);
    }
    if (date !== undefined) {
      fields.push('date = ?');
      values.push(date);
    }
    if (type !== undefined) {
      fields.push('type = ?');
      values.push(type);
    }
    if (description !== undefined) {
      fields.push('description = ?');
      values.push(description);
    }
    if (contractor_id !== undefined) {
      fields.push('contractor_id = ?');
      values.push(contractor_id);
    }
    if (status !== undefined) {
      fields.push('status = ?');
      values.push(status);
      
      if (status === 'Autorizado') {
        fields.push('authorized_by = ?');
        fields.push('authorized_at = datetime("now")');
        values.push(user_id);
      } else if (status === 'Pagado') {
        fields.push('paid_by = ?');
        fields.push('paid_at = datetime("now")');
        values.push(user_id);
      }
    }
    
    fields.push('updated_at = datetime("now")');
    
    if (fields.length === 1) { // Solo updated_at
      return res.status(400).json({ error: 'No hay campos para actualizar' });
    }
    
    values.push(id);
    
    db.run(
      `UPDATE expenses SET ${fields.join(', ')} WHERE id = ?`,
      values,
      async function(err) {
        if (err) {
          return res.status(500).json({ error: 'Error al actualizar gasto' });
        }
        if (this.changes === 0) {
          return res.status(404).json({ error: 'Gasto no encontrado' });
        }
        
        // Crear auditoría si cambió de estado
        if (status) {
          try {
            await createAuditLog(
              req.user.id,
              'UPDATE_STATUS',
              'expense',
              id,
              `Cambio a estado: ${status}`,
              { old_status: status },
              { new_status: status, reason }
            );

            // Notificar a admins si se paga
            if (status === 'Pagado') {
              const adminsPMs = await getAdminsAndPMs();
              for (const userId of adminsPMs) {
                await createNotification(
                  userId,
                  'info',
                  'Gasto pagado',
                  `El gasto #${id} ha sido marcado como pagado`,
                  'expense',
                  id
                );
              }
            }
          } catch (e) {
            console.error('Error auditoría:', e);
          }
        }
        
        res.json({ 
          message: 'Gasto actualizado', 
          id,
          status: status || 'sin cambios'
        });
      }
    );
  }
});

// Eliminar gasto
router.delete('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  
  db.run('DELETE FROM expenses WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Error al eliminar gasto' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Gasto no encontrado' });
    }
    res.json({ message: 'Gasto eliminado' });
  });
});

// Aprobar gasto (cambio rápido a Autorizado)
router.post('/:id/approve', verifyToken, (req, res) => {
  const { id } = req.params;
  const user_id = req.user.id;
  
  db.run(
    `UPDATE expenses 
     SET status = 'Autorizado',
         authorized_by = ?,
         authorized_at = datetime('now'),
         updated_at = datetime('now')
     WHERE id = ? AND status = 'Pendiente'`,
    [user_id, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Error al aprobar gasto' });
      }
      if (this.changes === 0) {
        return res.status(400).json({ error: 'Gasto no encontrado o ya no está pendiente' });
      }
      res.json({ message: 'Gasto autorizado', id, status: 'Autorizado' });
    }
  );
});

// Marcar como pagado
router.post('/:id/pay', verifyToken, (req, res) => {
  const { id } = req.params;
  const user_id = req.user.id;
  
  db.run(
    `UPDATE expenses 
     SET status = 'Pagado',
         paid_by = ?,
         paid_at = datetime('now'),
         updated_at = datetime('now')
     WHERE id = ? AND status = 'Autorizado'`,
    [user_id, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Error al marcar como pagado' });
      }
      if (this.changes === 0) {
        return res.status(400).json({ error: 'Gasto no encontrado o no está autorizado' });
      }
      res.json({ message: 'Gasto marcado como pagado', id, status: 'Pagado' });
    }
  );
});

// Obtener resumen de gastos por proyecto
router.get('/project/:projectId/summary', verifyToken, (req, res) => {
  const { projectId } = req.params;
  
  db.get(
    `SELECT 
      COUNT(*) as total_expenses,
      COALESCE(SUM(CASE WHEN status = 'Pendiente' THEN 1 ELSE 0 END), 0) as pending_count,
      COALESCE(SUM(CASE WHEN status = 'Autorizado' THEN 1 ELSE 0 END), 0) as authorized_count,
      COALESCE(SUM(CASE WHEN status = 'Pagado' THEN 1 ELSE 0 END), 0) as paid_count,
      COALESCE(SUM(amount), 0) as total_amount,
      COALESCE(SUM(CASE WHEN status = 'Pendiente' THEN amount ELSE 0 END), 0) as pending_amount,
      COALESCE(SUM(CASE WHEN status = 'Autorizado' THEN amount ELSE 0 END), 0) as authorized_amount,
      COALESCE(SUM(CASE WHEN status = 'Pagado' THEN amount ELSE 0 END), 0) as paid_amount
     FROM expenses 
     WHERE project_id = ?`,
    [projectId],
    (err, summary) => {
      if (err) {
        return res.status(500).json({ error: 'Error al obtener resumen' });
      }
      res.json(summary || {});
    }
  );
});

module.exports = router;
