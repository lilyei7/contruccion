const express = require('express');
const db = require('../db');
const { verifyToken } = require('./auth');

const router = express.Router();

// Helper function to generate PDF content
function generatePDFContent(projectName, projectAddress, budget) {
  const formatCurrency = (val) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2
    }).format(val);
  };

  const items = budget.items || [];
  const timestamp = new Date().toLocaleString('es-MX');

  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
        h1 { color: #1f2937; border-bottom: 3px solid #4f46e5; padding-bottom: 10px; }
        .header { background: #f3f4f6; padding: 15px; margin-bottom: 20px; border-radius: 5px; }
        .header p { margin: 5px 0; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th { background: #4f46e5; color: white; padding: 10px; text-align: left; }
        td { padding: 10px; border-bottom: 1px solid #e5e7eb; }
        tr:nth-child(even) { background: #f9fafb; }
        .total-row { background: #e0e7ff; font-weight: bold; }
        .amount { text-align: right; }
        .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #ccc; font-size: 11px; color: #666; }
      </style>
    </head>
    <body>
      <h1>PRESUPUESTO DEL PROYECTO</h1>
      
      <div class="header">
        <p><strong>Proyecto:</strong> ${projectName}</p>
        <p><strong>Dirección:</strong> ${projectAddress || 'N/A'}</p>
        <p><strong>Fecha de Generación:</strong> ${timestamp}</p>
      </div>

      <table>
        <thead>
          <tr>
            <th>Código</th>
            <th>Concepto</th>
            <th>Descripción</th>
            <th>Cantidad</th>
            <th>Unidad</th>
            <th class="amount">Precio Unitario</th>
            <th class="amount">Subtotal</th>
          </tr>
        </thead>
        <tbody>
  `;

  items.forEach(item => {
    html += `
      <tr>
        <td>${item.code || '-'}</td>
        <td><strong>${item.name}</strong></td>
        <td>${item.description || '-'}</td>
        <td style="text-align: center">${item.quantity || 0}</td>
        <td style="text-align: center">${item.unit || '-'}</td>
        <td class="amount">${formatCurrency(item.unit_price || 0)}</td>
        <td class="amount">${formatCurrency(item.subtotal || 0)}</td>
      </tr>
    `;
  });

  const subtotal = items.reduce((sum, item) => sum + (item.subtotal || 0), 0);
  const iva = subtotal * 0.16;
  const total = subtotal + iva;

  html += `
        </tbody>
        <tfoot>
          <tr class="total-row">
            <td colspan="6" style="text-align: right;">SUBTOTAL:</td>
            <td class="amount">${formatCurrency(subtotal)}</td>
          </tr>
          <tr class="total-row">
            <td colspan="6" style="text-align: right;">IVA (16%):</td>
            <td class="amount">${formatCurrency(iva)}</td>
          </tr>
          <tr class="total-row" style="font-size: 14px;">
            <td colspan="6" style="text-align: right;">TOTAL:</td>
            <td class="amount">${formatCurrency(total)}</td>
          </tr>
        </tfoot>
      </table>

      <div class="footer">
        <p>Este documento fue generado automáticamente por el sistema CONTROL.</p>
        <p>Contiene información confidencial sobre el presupuesto del proyecto.</p>
      </div>
    </body>
    </html>
  `;

  return html;
}

// Export budget as PDF
router.get('/budget/:budgetId', verifyToken, (req, res) => {
  const { budgetId } = req.params;

  // Get budget with project info
  const budget = db.prepare(`
    SELECT b.*, p.name as project_name, p.address as project_address
    FROM budgets b
    JOIN projects p ON b.project_id = p.id
    WHERE b.id = ?
  `).get(budgetId);

  if (!budget) {
    return res.status(404).json({ error: 'Presupuesto no encontrado' });
  }

  // Get budget items
  const items = db.prepare(`
    SELECT * FROM budget_items WHERE budget_id = ? ORDER BY code
  `).all(budgetId);

  const htmlContent = generatePDFContent(budget.project_name, budget.project_address, { items });

  // Set response headers for PDF download
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="presupuesto-${budgetId}.html"`);
  
  res.send(htmlContent);
});

// Export project summary as PDF
router.get('/project/:projectId', verifyToken, (req, res) => {
  const { projectId } = req.params;

  const project = db.prepare(`
    SELECT * FROM projects WHERE id = ?
  `).get(projectId);

  if (!project) {
    return res.status(404).json({ error: 'Proyecto no encontrado' });
  }

  // Get all budgets for project
  const budgets = db.prepare(`
    SELECT * FROM budgets WHERE project_id = ?
  `).all(projectId);

  // Get all expenses for project
  const expenses = db.prepare(`
    SELECT * FROM expenses WHERE project_id = ?
  `).all(projectId);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2
    }).format(val);
  };

  const totalBudget = budgets.reduce((sum, b) => sum + (b.total || 0), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const remaining = totalBudget - totalExpenses;
  const percentSpent = totalBudget > 0 ? (totalExpenses / totalBudget) * 100 : 0;

  const statusCounts = {
    Pendiente: expenses.filter(e => e.status === 'Pendiente').length,
    Autorizado: expenses.filter(e => e.status === 'Autorizado').length,
    Pagado: expenses.filter(e => e.status === 'Pagado').length
  };

  const timestamp = new Date().toLocaleString('es-MX');

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
        h1 { color: #1f2937; border-bottom: 3px solid #4f46e5; padding-bottom: 10px; }
        h2 { color: #374151; margin-top: 25px; margin-bottom: 15px; border-left: 4px solid #4f46e5; padding-left: 10px; }
        .header { background: #f3f4f6; padding: 15px; margin-bottom: 20px; border-radius: 5px; }
        .header p { margin: 8px 0; }
        .stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin: 20px 0; }
        .stat-box { background: #f9fafb; padding: 15px; border-left: 4px solid #4f46e5; border-radius: 3px; }
        .stat-label { font-size: 12px; color: #666; text-transform: uppercase; }
        .stat-value { font-size: 20px; font-weight: bold; color: #1f2937; margin-top: 5px; }
        table { width: 100%; border-collapse: collapse; margin: 15px 0; }
        th { background: #4f46e5; color: white; padding: 10px; text-align: left; font-size: 12px; }
        td { padding: 10px; border-bottom: 1px solid #e5e7eb; font-size: 12px; }
        tr:nth-child(even) { background: #f9fafb; }
        .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #ccc; font-size: 10px; color: #666; }
      </style>
    </head>
    <body>
      <h1>RESUMEN DEL PROYECTO</h1>
      
      <div class="header">
        <p><strong>Proyecto:</strong> ${project.name}</p>
        <p><strong>Dirección:</strong> ${project.address || 'N/A'}</p>
        <p><strong>Estado:</strong> ${project.status}</p>
        <p><strong>Período:</strong> ${project.start_date || 'N/A'} a ${project.end_date || 'N/A'}</p>
        <p><strong>Fecha de Generación:</strong> ${timestamp}</p>
      </div>

      <h2>ESTADO FINANCIERO</h2>
      <div class="stats">
        <div class="stat-box">
          <div class="stat-label">Presupuesto Total</div>
          <div class="stat-value">${formatCurrency(totalBudget)}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Gastos Totales</div>
          <div class="stat-value">${formatCurrency(totalExpenses)}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Restante</div>
          <div class="stat-value">${formatCurrency(remaining)}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">% Gastado</div>
          <div class="stat-value">${percentSpent.toFixed(1)}%</div>
        </div>
      </div>

      <h2>ESTADO DE GASTOS</h2>
      <table>
        <tr>
          <th>Estado</th>
          <th style="text-align: right;">Cantidad</th>
          <th style="text-align: right;">Monto Acumulado</th>
        </tr>
        <tr>
          <td>Pendientes</td>
          <td style="text-align: right;">${statusCounts.Pendiente}</td>
          <td style="text-align: right;">${formatCurrency(expenses.filter(e => e.status === 'Pendiente').reduce((s, e) => s + (e.amount || 0), 0))}</td>
        </tr>
        <tr>
          <td>Autorizados</td>
          <td style="text-align: right;">${statusCounts.Autorizado}</td>
          <td style="text-align: right;">${formatCurrency(expenses.filter(e => e.status === 'Autorizado').reduce((s, e) => s + (e.amount || 0), 0))}</td>
        </tr>
        <tr>
          <td>Pagados</td>
          <td style="text-align: right;">${statusCounts.Pagado}</td>
          <td style="text-align: right;">${formatCurrency(expenses.filter(e => e.status === 'Pagado').reduce((s, e) => s + (e.amount || 0), 0))}</td>
        </tr>
      </table>

      <h2>INFORMACIÓN ADICIONAL</h2>
      <table>
        <tr>
          <th>Concepto</th>
          <th style="text-align: right;">Valor</th>
        </tr>
        <tr>
          <td>Total de Presupuestos</td>
          <td style="text-align: right;">${budgets.length}</td>
        </tr>
        <tr>
          <td>Total de Gastos Registrados</td>
          <td style="text-align: right;">${expenses.length}</td>
        </tr>
      </table>

      <div class="footer">
        <p>Este documento fue generado automáticamente por el sistema CONTROL.</p>
        <p>Contiene información confidencial del proyecto.</p>
      </div>
    </body>
    </html>
  `;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="resumen-proyecto-${projectId}.html"`);
  
  res.send(html);
});

module.exports = router;
