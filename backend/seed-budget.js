const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database.db');

console.log('🔧 Insertando presupuesto de ejemplo...');

// Primero verificar si existe el proyecto 1
db.get('SELECT id FROM projects WHERE id = 1', (err, project) => {
  if (!project) {
    console.log('❌ No se encontró el proyecto con ID 1');
    return;
  }

  // Insertar presupuesto
  db.run(
    `INSERT INTO budgets (project_id, type, total, iva, created_by, created_at) 
     VALUES (1, 'normal', 0, 0, 1, datetime('now'))`,
    function(err) {
      if (err) {
        console.error('Error al crear presupuesto:', err);
        return;
      }

      const budgetId = this.lastID;
      console.log(`✅ Presupuesto creado con ID: ${budgetId}`);

      // Insertar partidas de ejemplo
      const items = [
        {
          code: 'A-001',
          name: 'Preliminares',
          description: 'Trabajos preliminares y limpieza de terreno',
          quantity: 1,
          unit: 'lote',
          unit_price: 50000,
          category: 'preliminares'
        },
        {
          code: 'B-001',
          name: 'Cimentación',
          description: 'Excavación, plantilla y zapatas',
          quantity: 120,
          unit: 'm3',
          unit_price: 1500,
          category: 'cimentacion'
        },
        {
          code: 'C-001',
          name: 'Estructura de Concreto',
          description: 'Columnas, trabes y losa',
          quantity: 250,
          unit: 'm3',
          unit_price: 3500,
          category: 'estructura'
        },
        {
          code: 'D-001',
          name: 'Muros de Tabique',
          description: 'Muros divisorios de tabique rojo recocido',
          quantity: 350,
          unit: 'm2',
          unit_price: 450,
          category: 'albanileria'
        },
        {
          code: 'E-001',
          name: 'Instalación Hidráulica',
          description: 'Tubería, conexiones y muebles sanitarios',
          quantity: 1,
          unit: 'lote',
          unit_price: 85000,
          category: 'instalaciones'
        },
        {
          code: 'E-002',
          name: 'Instalación Eléctrica',
          description: 'Tablero, cableado, contactos y apagadores',
          quantity: 1,
          unit: 'lote',
          unit_price: 95000,
          category: 'instalaciones'
        },
        {
          code: 'F-001',
          name: 'Acabados en Pisos',
          description: 'Firme de concreto y loseta cerámica',
          quantity: 280,
          unit: 'm2',
          unit_price: 550,
          category: 'acabados'
        },
        {
          code: 'F-002',
          name: 'Acabados en Muros',
          description: 'Aplanado fino y pintura vinílica',
          quantity: 450,
          unit: 'm2',
          unit_price: 220,
          category: 'acabados'
        },
        {
          code: 'G-001',
          name: 'Cancelería de Aluminio',
          description: 'Ventanas y puertas de aluminio',
          quantity: 45,
          unit: 'm2',
          unit_price: 1800,
          category: 'herreria'
        },
        {
          code: 'H-001',
          name: 'Limpieza Final',
          description: 'Limpieza general y retiro de escombro',
          quantity: 1,
          unit: 'lote',
          unit_price: 15000,
          category: 'finales'
        }
      ];

      let totalSubtotal = 0;
      const stmt = db.prepare(
        `INSERT INTO budget_items 
         (budget_id, code, name, description, quantity, unit, unit_price, subtotal, category) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      items.forEach(item => {
        const subtotal = item.quantity * item.unit_price;
        totalSubtotal += subtotal;
        
        stmt.run(
          budgetId,
          item.code,
          item.name,
          item.description,
          item.quantity,
          item.unit,
          item.unit_price,
          subtotal,
          item.category
        );
      });

      stmt.finalize(() => {
        // Actualizar totales del presupuesto
        const iva = totalSubtotal * 0.16;
        const total = totalSubtotal + iva;

        db.run(
          'UPDATE budgets SET total = ?, iva = ? WHERE id = ?',
          [total, iva, budgetId],
          () => {
            console.log(`✅ ${items.length} partidas insertadas`);
            console.log(`💰 Subtotal: $${totalSubtotal.toLocaleString('es-MX')}`);
            console.log(`💰 IVA (16%): $${iva.toLocaleString('es-MX')}`);
            console.log(`💰 Total: $${total.toLocaleString('es-MX')}`);
            console.log('');
            console.log('✅ Presupuesto de ejemplo creado exitosamente');
            db.close();
          }
        );
      });
    }
  );
});
