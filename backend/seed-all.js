const db = require('./db');
const bcryptjs = require('bcryptjs');

// Limpiar y crear usuarios
try {
  db.run('DELETE FROM users', function(err) {
    if (err) console.error('Error limpiando usuarios:', err);
  });
  
  const hashedPassword = bcryptjs.hashSync('admin123', 10);
  
  db.run(`
    INSERT INTO users (username, email, password, role, name)
    VALUES (?, ?, ?, ?, ?)
  `, ['admin', 'admin@control.com', hashedPassword, 'Admin', 'Administrador'], function(err) {
    if (err) console.error('Error:', err);
  });
  
  db.run(`
    INSERT INTO users (username, email, password, role, name)
    VALUES (?, ?, ?, ?, ?)
  `, ['juan_pm', 'juan@control.com', hashedPassword, 'Project Manager', 'Juan Pérez'], function(err) {
    if (err) console.error('Error:', err);
  });
  
  db.run(`
    INSERT INTO users (username, email, password, role, name)
    VALUES (?, ?, ?, ?, ?)
  `, ['maria_sup', 'maria@control.com', hashedPassword, 'Supervisor', 'María García'], function(err) {
    if (err) console.error('Error:', err);
  });
  
  console.log('✅ Usuarios creados');
} catch (error) {
  console.error('Error creando usuarios:', error.message);
}

// Crear proyectos
setTimeout(() => {
  try {
    db.run('DELETE FROM projects', function(err) {
      if (err) console.error('Error limpiando proyectos:', err);
    });
    
    db.run(`
      INSERT INTO projects (name, status, budget_total, start_date, end_date, location, progress)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, ['Edificio Corporativo Centro', 'En Progreso', 5000000, '2024-01-15', '2025-12-31', 'Paseo de la Reforma 505', 45], function(err) {
      if (err) console.error('Error:', err);
    });
    
    db.run(`
      INSERT INTO projects (name, status, budget_total, start_date, end_date, location, progress)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, ['Casa Residencial Polanco', 'Planeación', 2500000, '2025-01-01', '2025-10-31', 'Homero 204', 0], function(err) {
      if (err) console.error('Error:', err);
    });
    
    db.run(`
      INSERT INTO projects (name, status, budget_total, start_date, end_date, location, progress)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, ['Centro Comercial Santa Fe', 'En Progreso', 8000000, '2023-06-01', '2025-06-30', 'Avenida Vasco de Quiroga', 78], function(err) {
      if (err) console.error('Error:', err);
    });
    
    console.log('✅ Proyectos creados');
  } catch (error) {
    console.error('Error creando proyectos:', error.message);
  }
}, 500);

// Crear presupuestos
setTimeout(() => {
  try {
    db.run('DELETE FROM budgets', function(err) {
      if (err) console.error('Error limpiando presupuestos:', err);
    });
    
    db.get('SELECT id FROM projects LIMIT 1', function(err, row) {
      if (err) {
        console.error('Error:', err);
        return;
      }
      if (row) {
        db.run(`
          INSERT INTO budgets (project_id, type, total, iva, created_by)
          VALUES (?, ?, ?, ?, ?)
        `, [row.id, 'normal', 2078140, 286640, 1], function(err) {
          if (err) console.error('Error:', err);
        });
      }
    });
    
    console.log('✅ Presupuestos creados');
  } catch (error) {
    console.error('Error creando presupuestos:', error.message);
  }
}, 1000);

// Crear partidas
setTimeout(() => {
  try {
    db.run('DELETE FROM budget_items', function(err) {
      if (err) console.error('Error limpiando partidas:', err);
    });
    
    db.get('SELECT id FROM budgets LIMIT 1', function(err, budget) {
      if (err) {
        console.error('Error:', err);
        return;
      }
      if (budget) {
        const items = [
          ['A-001', 'Preliminares', 'Trabajos previos', 1, 'lote', 50000, 50000, 0],
          ['B-001', 'Cimentación', 'Excavación y cimentación', 120, 'm3', 1500, 180000, 25],
          ['C-001', 'Estructura de Concreto', 'Losa y columnas', 250, 'm3', 3500, 875000, 30],
          ['D-001', 'Muros de Tabique', 'Levantamiento de muros', 350, 'm2', 450, 157500, 20],
          ['E-001', 'Instalación Hidráulica', 'Tuberías y conexiones', 1, 'lote', 85000, 85000, 15],
          ['E-002', 'Instalación Eléctrica', 'Cableado y tableros', 1, 'lote', 95000, 95000, 15],
          ['F-001', 'Acabados en Pisos', 'Pisos y azulejos', 280, 'm2', 550, 154000, 10],
          ['F-002', 'Acabados en Muros', 'Pintura y recubrimientos', 450, 'm2', 220, 99000, 10],
          ['G-001', 'Cancelería de Aluminio', 'Ventanas y puertas', 45, 'm2', 1800, 81000, 5],
          ['H-001', 'Limpieza Final', 'Limpieza post-obra', 1, 'lote', 15000, 15000, 0],
        ];
        
        items.forEach(item => {
          db.run(`
            INSERT INTO budget_items (budget_id, code, name, description, quantity, unit, unit_price, subtotal, progress)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [budget.id, ...item], function(err) {
            if (err) console.error('Error insertando partida:', err);
          });
        });
      }
    });
    
    console.log('✅ Partidas creadas');
  } catch (error) {
    console.error('Error creando partidas:', error.message);
  }
}, 1500);

// Crear contratistas
setTimeout(() => {
  try {
    db.run('DELETE FROM contractors', function(err) {
      if (err) console.error('Error limpiando contratistas:', err);
    });
    
    db.run(`
      INSERT INTO contractors (name, email, phone, type)
      VALUES (?, ?, ?, ?)
    `, ['Concretos & Estructuras SA', 'info@concretos.com', '5551234567', 'Proveedor'], function(err) {
      if (err) console.error('Error:', err);
    });
    
    db.run(`
      INSERT INTO contractors (name, email, phone, type)
      VALUES (?, ?, ?, ?)
    `, ['Cuadrilla de Albañiles #1', 'cuadrilla1@obra.com', '5559876543', 'Contratista'], function(err) {
      if (err) console.error('Error:', err);
    });
    
    db.run(`
      INSERT INTO contractors (name, email, phone, type)
      VALUES (?, ?, ?, ?)
    `, ['Maquinaria Express', 'rentals@maq.com', '5558765432', 'Proveedor'], function(err) {
      if (err) console.error('Error:', err);
    });
    
    console.log('✅ Contratistas creados');
  } catch (error) {
    console.error('Error creando contratistas:', error.message);
  }
}, 2000);

// Crear gastos
setTimeout(() => {
  try {
    db.run('DELETE FROM expenses', function(err) {
      if (err) console.error('Error limpiando gastos:', err);
    });
    
    db.get(`SELECT b.id as bid, p.id as pid, bi.id as biid FROM budgets b, projects p, budget_items bi LIMIT 1`, function(err, row) {
      if (err) {
        console.error('Error:', err);
        return;
      }
      if (row) {
        db.run(`
          INSERT INTO expenses (project_id, budget_item_id, amount, date, type, status, description, created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [row.pid, row.biid, 25000, '2024-12-15', 'material', 'Pagado', 'Compra de concreto', 1], function(err) {
          if (err) console.error('Error:', err);
        });
        
        db.run(`
          INSERT INTO expenses (project_id, budget_item_id, amount, date, type, status, description, created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [row.pid, row.biid, 15000, '2024-12-18', 'mano_obra', 'Autorizado', 'Jornales', 1], function(err) {
          if (err) console.error('Error:', err);
        });
      }
    });
    
    console.log('✅ Gastos creados');
  } catch (error) {
    console.error('Error creando gastos:', error.message);
  }
}, 2500);

// Crear reportes
setTimeout(() => {
  try {
    db.run('DELETE FROM progress_reports', function(err) {
      if (err) console.error('Error limpiando reportes:', err);
    });
    
    db.get('SELECT id FROM projects LIMIT 1', function(err, row) {
      if (err) {
        console.error('Error:', err);
        return;
      }
      if (row) {
        db.run(`
          INSERT INTO progress_reports (project_id, week, planned_amount, real_amount, percent, notes)
          VALUES (?, ?, ?, ?, ?, ?)
        `, [row.id, 1, 500000, 480000, 85, 'Preliminares iniciado'], function(err) {
          if (err) console.error('Error:', err);
        });
      }
    });
    
    console.log('✅ Reportes creados');
  } catch (error) {
    console.error('Error creando reportes:', error.message);
  }
}, 3000);

setTimeout(() => {
  console.log('\n✅ Base de datos inicializada con datos de prueba');
  console.log('\n📝 Datos de login:');
  console.log('   Usuario: admin');
  console.log('   Contraseña: admin123\n');
}, 3500);
