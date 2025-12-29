const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcryptjs = require('bcryptjs');

const dbPath = path.join(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) console.error('Error al abrir BD:', err);
  else console.log('Conectado a SQLite en:', dbPath);
});

// Crear tabla de usuarios
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'Project Manager',
      company_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Crear tabla de proyectos
  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      location TEXT,
      status TEXT DEFAULT 'En Progreso',
      budget_total REAL,
      start_date DATE,
      end_date DATE,
      progress INTEGER DEFAULT 0,
      company_id INTEGER,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Crear tabla de presupuestos
  db.run(`
    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      total REAL,
      iva REAL,
      type TEXT DEFAULT 'normal',
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id)
    )
  `);

  // Crear tabla de items de presupuesto
  db.run(`
    CREATE TABLE IF NOT EXISTS budget_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      budget_id INTEGER NOT NULL,
      code TEXT,
      name TEXT NOT NULL,
      description TEXT,
      quantity REAL,
      unit TEXT,
      unit_price REAL,
      subtotal REAL,
      progress INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (budget_id) REFERENCES budgets(id)
    )
  `);

  // Crear tabla de gastos
  db.run(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      budget_item_id INTEGER,
      contractor_id INTEGER,
      amount REAL NOT NULL,
      date DATE,
      type TEXT,
      status TEXT DEFAULT 'Pendiente',
      description TEXT,
      attachments TEXT,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (budget_item_id) REFERENCES budget_items(id),
      FOREIGN KEY (contractor_id) REFERENCES contractors(id)
    )
  `);

  // Crear tabla de documentos
  db.run(`
    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      budget_item_id INTEGER,
      file_name TEXT NOT NULL,
      file_url TEXT NOT NULL,
      file_type TEXT,
      file_size INTEGER,
      description TEXT,
      uploaded_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (budget_item_id) REFERENCES budget_items(id)
    )
  `);

  // Crear tabla de contratistas
  db.run(`
    CREATE TABLE IF NOT EXISTS contractors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      rfc TEXT,
      address TEXT,
      type TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Crear tabla de asignación de contratistas a proyectos
  db.run(`
    CREATE TABLE IF NOT EXISTS project_contractors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      contractor_id INTEGER NOT NULL,
      role TEXT,
      amount REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (contractor_id) REFERENCES contractors(id)
    )
  `);

  // Crear tabla de reportes de avance
  db.run(`
    CREATE TABLE IF NOT EXISTS progress_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      week INTEGER,
      planned_amount REAL,
      real_amount REAL,
      percent INTEGER,
      notes TEXT,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id)
    )
  `);

  // Crear tabla de notificaciones
  db.run(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT DEFAULT 'info',
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      related_resource TEXT,
      related_id INTEGER,
      read_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Crear tabla de auditoría
  db.run(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      resource_type TEXT NOT NULL,
      resource_id INTEGER,
      resource_name TEXT,
      before_data TEXT,
      after_data TEXT,
      ip_address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Crear tabla de catálogo de insumos
  db.run(`
    CREATE TABLE IF NOT EXISTS catalog_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      category TEXT,
      unit TEXT DEFAULT 'pza',
      unit_price REAL,
      supplier TEXT,
      notes TEXT,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // Usuario demo con username
  const hashedPassword = bcryptjs.hashSync('123456', 10);
  
  db.run(
    `INSERT OR IGNORE INTO users (username, name, email, password, role, company_id) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    ['admin', 'Administrador', 'admin@control.com', hashedPassword, 'Admin', 1],
    function(err) {
      if (err) console.error('Error al insertar usuario:', err);
      else console.log('✓ Usuario demo creado: admin / 123456');
    }
  );

  // Crear proyectos demo
  const demoProjects = [
    ['Residencial Las Lomas', 'Av. Reforma 123, CDMX', 'En progreso', 2500000, '2024-01-15', '2025-06-30', 75],
    ['Torre Corporativa A', 'Santa Fe, CDMX', 'En progreso', 15000000, '2023-11-01', '2025-12-15', 45],
  ];

  demoProjects.forEach(project => {
    db.run(
      `INSERT OR IGNORE INTO projects (name, location, status, budget_total, start_date, end_date, progress, company_id, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...project, 1, 1]
    );
  });

  console.log('✓ Base de datos inicializada correctamente');
});

module.exports = db;
