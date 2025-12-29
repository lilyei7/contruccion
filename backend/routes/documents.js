const express = require('express');
const router = express.Router();
const db = require('../db');
const path = require('path');
const fs = require('fs');
const { verifyToken } = require('./auth');

// Obtener documentos de un proyecto
router.get('/project/:projectId', verifyToken, (req, res) => {
  const { projectId } = req.params;

  const query = `
    SELECT d.*, u.username as uploader_name
    FROM documents d
    LEFT JOIN users u ON d.uploaded_by = u.id
    WHERE d.project_id = ?
    ORDER BY d.created_at DESC
  `;

  db.all(query, [projectId], (err, documents) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error al obtener documentos' });
    }
    res.json({ data: documents });
  });
});

// Crear documento (sin upload por ahora)
router.post('/', verifyToken, (req, res) => {
  const { project_id, name, type, file_url } = req.body;
  
  if (!project_id || !name) {
    return res.status(400).json({ error: 'project_id y name son requeridos' });
  }

  const query = `
    INSERT INTO documents (project_id, file_name, file_type, file_url, uploaded_by)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.run(query, [project_id, name, type || 'general', file_url || '', 1], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Error al guardar documento' });
    }

    res.status(201).json({
      data: {
        id: this.lastID,
        project_id,
        file_name: name,
        file_type: type,
        file_url: file_url || '',
        uploaded_by: 1,
        created_at: new Date()
      }
    });
  });
});

// Descargar documento
router.get('/download/:id', verifyToken, (req, res) => {
  const { id } = req.params;

  db.get('SELECT * FROM documents WHERE id = ?', [id], (err, doc) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error al obtener documento' });
    }

    if (!doc) {
      return res.status(404).json({ error: 'Documento no encontrado' });
    }

    const filePath = path.join(__dirname, '..', doc.file_path);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Archivo no encontrado en el servidor' });
    }

    res.download(filePath, doc.name);
  });
});

// Eliminar documento
router.delete('/:id', verifyToken, (req, res) => {
  const { id } = req.params;

  // Primero obtener la ruta del archivo
  db.get('SELECT file_path FROM documents WHERE id = ?', [id], (err, doc) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error al obtener documento' });
    }

    if (!doc) {
      return res.status(404).json({ error: 'Documento no encontrado' });
    }

    // Eliminar de la base de datos
    db.run('DELETE FROM documents WHERE id = ?', [id], function(err) {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Error al eliminar documento' });
      }

      // Eliminar archivo físico
      const filePath = path.join(__dirname, '..', doc.file_path);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (err) {
          console.error('Error al eliminar archivo:', err);
        }
      }

      res.json({ message: 'Documento eliminado exitosamente' });
    });
  });
});

module.exports = router;
