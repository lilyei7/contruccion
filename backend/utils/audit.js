const db = require('../db');

// Función auxiliar para crear auditoría
function createAuditLog(userId, action, resourceType, resourceId, resourceName, before, after) {
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT INTO audit_logs (user_id, action, resource_type, resource_id, resource_name, before_data, after_data)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        action,
        resourceType,
        resourceId,
        resourceName,
        before ? JSON.stringify(before) : null,
        after ? JSON.stringify(after) : null
      ],
      function(err) {
        if (err) reject(err);
        else resolve(this.lastID);
      }
    );
  });
}

// Función auxiliar para crear notificación
function createNotification(userId, type, title, message, relatedResource, relatedId) {
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT INTO notifications (user_id, type, title, message, related_resource, related_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, type, title, message, relatedResource, relatedId],
      function(err) {
        if (err) reject(err);
        else resolve(this.lastID);
      }
    );
  });
}

// Obtener todos los admins y PMs para notificaciones
function getAdminsAndPMs() {
  return new Promise((resolve, reject) => {
    db.all(
      "SELECT id FROM users WHERE role IN ('Admin', 'Project Manager')",
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows.map(r => r.id));
      }
    );
  });
}

module.exports = {
  createAuditLog,
  createNotification,
  getAdminsAndPMs
};
