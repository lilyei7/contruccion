const express = require('express');
const router = express.Router();
const { verifyToken } = require('./auth');
const db = require('../db');

// Resumen completo de un proyecto
router.get('/project/:projectId/summary', verifyToken, (req, res) => {
  const { projectId } = req.params;
  
  // Obtener datos del proyecto
  db.get('SELECT * FROM projects WHERE id = ?', [projectId], (err, project) => {
    if (err || !project) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }
    
    // Obtener totales de presupuesto
    db.get(
      `SELECT 
        COUNT(*) as budget_count,
        COALESCE(SUM(total), 0) as total_budget,
        COALESCE(SUM(iva), 0) as total_iva
       FROM budgets 
       WHERE project_id = ?`,
      [projectId],
      (err, budgetData) => {
        // Obtener totales de gastos
        db.get(
          `SELECT 
            COUNT(*) as expense_count,
            COALESCE(SUM(amount), 0) as total_expenses,
            COALESCE(SUM(CASE WHEN status = 'Pendiente' THEN amount ELSE 0 END), 0) as pending,
            COALESCE(SUM(CASE WHEN status = 'Autorizado' THEN amount ELSE 0 END), 0) as authorized,
            COALESCE(SUM(CASE WHEN status = 'Pagado' THEN amount ELSE 0 END), 0) as paid
           FROM expenses 
           WHERE project_id = ?`,
          [projectId],
          (err, expenseData) => {
            // Obtener cantidad de documentos
            db.get(
              'SELECT COUNT(*) as document_count FROM documents WHERE project_id = ?',
              [projectId],
              (err, docData) => {
                const totalBudget = budgetData?.total_budget || 0;
                const totalExpenses = expenseData?.total_expenses || 0;
                const remaining = totalBudget - totalExpenses;
                const percentSpent = totalBudget > 0 ? ((totalExpenses / totalBudget) * 100).toFixed(2) : 0;
                
                res.json({
                  project,
                  budget: {
                    count: budgetData?.budget_count || 0,
                    total: totalBudget,
                    iva: budgetData?.total_iva || 0
                  },
                  expenses: {
                    count: expenseData?.expense_count || 0,
                    total: totalExpenses,
                    pending: expenseData?.pending || 0,
                    authorized: expenseData?.authorized || 0,
                    paid: expenseData?.paid || 0
                  },
                  financial: {
                    budget: totalBudget,
                    spent: totalExpenses,
                    remaining,
                    percent_spent: parseFloat(percentSpent)
                  },
                  documents: {
                    count: docData?.document_count || 0
                  }
                });
              }
            );
          }
        );
      }
    );
  });
});

// Dashboard general - estadísticas globales
router.get('/dashboard', verifyToken, (req, res) => {
  // Total de proyectos activos
  db.get(
    "SELECT COUNT(*) as count FROM projects WHERE status = 'En progreso'",
    (err, activeProjects) => {
      // Total de gastos pendientes de pago
      db.get(
        `SELECT 
          COUNT(*) as count,
          COALESCE(SUM(amount), 0) as total
         FROM expenses 
         WHERE status IN ('Pendiente', 'Autorizado')`,
        (err, pendingPayments) => {
          // Gastos del mes actual
          db.get(
            `SELECT COALESCE(SUM(amount), 0) as total
             FROM expenses 
             WHERE strftime('%Y-%m', date) = strftime('%Y-%m', 'now')`,
            (err, monthlyExpenses) => {
              // Proyectos recientes
              db.all(
                `SELECT p.*,
                  (SELECT COALESCE(SUM(total), 0) FROM budgets WHERE project_id = p.id) as budget_total,
                  (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE project_id = p.id) as spent_total
                 FROM projects p 
                 ORDER BY p.created_at DESC 
                 LIMIT 5`,
                (err, recentProjects) => {
                  // Calcular progreso promedio
                  const avgProgress = recentProjects.length > 0
                    ? recentProjects.reduce((sum, p) => {
                        const progress = p.budget_total > 0 
                          ? (p.spent_total / p.budget_total) * 100 
                          : 0;
                        return sum + progress;
                      }, 0) / recentProjects.length
                    : 0;
                  
                  res.json({
                    stats: {
                      activeProjects: activeProjects?.count || 0,
                      pendingPayments: {
                        count: pendingPayments?.count || 0,
                        total: pendingPayments?.total || 0
                      },
                      monthlyExpenses: monthlyExpenses?.total || 0,
                      avgProgress: parseFloat(avgProgress.toFixed(2))
                    },
                    recentProjects: recentProjects.map(p => ({
                      ...p,
                      progress: p.budget_total > 0 
                        ? parseFloat(((p.spent_total / p.budget_total) * 100).toFixed(2))
                        : 0
                    }))
                  });
                }
              );
            }
          );
        }
      );
    }
  );
});

// Reporte de gastos por proyecto y periodo
router.get('/expenses/by-period', verifyToken, (req, res) => {
  const { projectId, startDate, endDate } = req.query;
  
  let query = `
    SELECT 
      e.*,
      bi.name as budget_item_name,
      bi.code as budget_item_code
    FROM expenses e
    LEFT JOIN budget_items bi ON e.budget_item_id = bi.id
    WHERE 1=1
  `;
  const params = [];
  
  if (projectId) {
    query += ' AND e.project_id = ?';
    params.push(projectId);
  }
  
  if (startDate) {
    query += ' AND e.date >= ?';
    params.push(startDate);
  }
  
  if (endDate) {
    query += ' AND e.date <= ?';
    params.push(endDate);
  }
  
  query += ' ORDER BY e.date DESC';
  
  db.all(query, params, (err, expenses) => {
    if (err) {
      return res.status(500).json({ error: 'Error al obtener reporte' });
    }
    
    const total = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const byStatus = expenses.reduce((acc, e) => {
      acc[e.status] = (acc[e.status] || 0) + e.amount;
      return acc;
    }, {});
    
    res.json({
      expenses,
      summary: {
        total,
        count: expenses.length,
        byStatus
      }
    });
  });
});

// Reporte de presupuesto vs gastado por partida
router.get('/budget-vs-spent/:projectId', verifyToken, (req, res) => {
  const { projectId } = req.params;
  
  db.all(
    `SELECT 
      bi.id,
      bi.code,
      bi.name,
      bi.subtotal as budgeted,
      bi.unit,
      bi.quantity,
      COALESCE(SUM(e.amount), 0) as spent,
      bi.subtotal - COALESCE(SUM(e.amount), 0) as remaining,
      CASE 
        WHEN bi.subtotal > 0 THEN (COALESCE(SUM(e.amount), 0) / bi.subtotal) * 100
        ELSE 0 
      END as percent_spent
     FROM budget_items bi
     INNER JOIN budgets b ON bi.budget_id = b.id
     LEFT JOIN expenses e ON e.budget_item_id = bi.id AND e.status != 'Rechazado'
     WHERE b.project_id = ?
     GROUP BY bi.id
     ORDER BY bi.code`,
    [projectId],
    (err, items) => {
      if (err) {
        return res.status(500).json({ error: 'Error al generar reporte' });
      }
      
      const totalBudget = items.reduce((sum, i) => sum + (i.budgeted || 0), 0);
      const totalSpent = items.reduce((sum, i) => sum + (i.spent || 0), 0);
      const totalRemaining = totalBudget - totalSpent;
      
      res.json({
        items: items.map(i => ({
          ...i,
          percent_spent: parseFloat((i.percent_spent || 0).toFixed(2))
        })),
        summary: {
          totalBudget,
          totalSpent,
          totalRemaining,
          percentSpent: totalBudget > 0 ? parseFloat(((totalSpent / totalBudget) * 100).toFixed(2)) : 0
        }
      });
    }
  );
});

// Reporte presupuesto vs gastos por partida
router.get('/budget-vs-expenses/:projectId', verifyToken, (req, res) => {
  const { projectId } = req.params;

  db.all(
    `SELECT 
      bi.id,
      bi.code,
      bi.name,
      bi.subtotal as budgeted_amount,
      COALESCE(SUM(CASE WHEN e.status != 'Rechazado' THEN e.amount ELSE 0 END), 0) as spent_amount,
      bi.subtotal - COALESCE(SUM(CASE WHEN e.status != 'Rechazado' THEN e.amount ELSE 0 END), 0) as remaining,
      COUNT(DISTINCT e.id) as expense_count
    FROM budget_items bi
    LEFT JOIN expenses e ON e.budget_item_id = bi.id
    WHERE bi.budget_id IN (SELECT id FROM budgets WHERE project_id = ?)
    GROUP BY bi.id, bi.code, bi.name, bi.subtotal
    ORDER BY bi.code`,
    [projectId],
    (err, items) => {
      if (err) {
        return res.status(500).json({ error: 'Error al obtener reporte' });
      }

      // Calcular totales y varianzas
      const summary = items.reduce((acc, item) => {
        const variance = item.budgeted_amount - item.spent_amount;
        const variancePercent = item.budgeted_amount > 0 
          ? parseFloat(((variance / item.budgeted_amount) * 100).toFixed(2))
          : 0;

        return {
          total_budgeted: acc.total_budgeted + item.budgeted_amount,
          total_spent: acc.total_spent + item.spent_amount,
          total_remaining: acc.total_remaining + item.remaining,
          total_items: acc.total_items + 1
        };
      }, { total_budgeted: 0, total_spent: 0, total_remaining: 0, total_items: 0 });

      // Agregar porcentajes a cada item
      const itemsWithVariance = items.map(item => ({
        ...item,
        variance: item.budgeted_amount - item.spent_amount,
        variance_percent: item.budgeted_amount > 0 
          ? parseFloat(((item.remaining / item.budgeted_amount) * 100).toFixed(2))
          : 0
      }));

      res.json({
        items: itemsWithVariance,
        summary: {
          ...summary,
          percent_spent: summary.total_budgeted > 0 
            ? parseFloat(((summary.total_spent / summary.total_budgeted) * 100).toFixed(2))
            : 0
        }
      });
    }
  );
});

module.exports = router;
