const express = require('express');
const path = require('path');
require('dotenv').config();
const db = require('./db');
const { router: authRouter } = require('./routes/auth');
const projectsRouter = require('./routes/projects');
const budgetsRouter = require('./routes/budgets');
const expensesRouter = require('./routes/expenses');
const documentsRouter = require('./routes/documents');
const contractorsRouter = require('./routes/contractors');
const progressRouter = require('./routes/progress');
const usersRouter = require('./routes/users');
const reportsRouter = require('./routes/reports');
const exportRouter = require('./routes/export');
const notificationsRouter = require('./routes/notifications');
const auditRouter = require('./routes/audit');
const catalogRouter = require('./routes/catalog');

const app = express();
const PORT = process.env.PORT || 3001;

// CORS MANUAL - Sin dependencias
app.use((req, res, next) => {
  const origin = req.headers.origin || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');
  
  if (req.method === 'OPTIONS') {
    res.setHeader('Content-Length', '0');
    return res.status(204).end();
  }
  
  next();
});

app.use(express.json());

// Servir archivos estáticos desde /uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Backend funcionando correctamente' });
});

// Auth test endpoint (sin protección)
app.get('/api/auth/test', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  res.json({ 
    status: 'OK',
    hasToken: !!token,
    tokenPreview: token ? token.substring(0, 20) + '...' : 'sin token'
  });
});

// Routes
app.use('/api/auth', authRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/budgets', budgetsRouter);
app.use('/api/expenses', expensesRouter);
app.use('/api/documents', documentsRouter);
app.use('/api/contractors', contractorsRouter);
app.use('/api/progress', progressRouter);
app.use('/api/users', usersRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/export', exportRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/audit', auditRouter);
app.use('/api/catalog', catalogRouter);

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║  🚀 CONTROL Backend iniciado          ║
║  Escuchando en: http://localhost:${PORT}     ║
║  Base de datos: SQLite                 ║
╚════════════════════════════════════════╝

📝 Usuario demo:
   Email: demo@control.com
   Contraseña: 123456
   Rol: Admin

🔗 Endpoints disponibles:
   POST /api/auth/login
   POST /api/auth/register
   POST /api/auth/refresh
   GET  /api/projects
   POST /api/projects
   GET  /api/projects/:id
  `);
});
