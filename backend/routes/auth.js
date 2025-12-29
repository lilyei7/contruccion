const express = require('express');
const jwt = require('jsonwebtoken');
const bcryptjs = require('bcryptjs');
const db = require('../db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'tu_clave_secreta_super_segura_2024!';

// LOGIN con usuario
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Usuario y contraseña requeridos' });
  }

  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      console.error('Error en DB:', err);
      return res.status(500).json({ error: 'Error en servidor' });
    }

    if (!user) {
      console.log(`Usuario no encontrado: ${username}`);
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    console.log(`Usuario encontrado: ${user.username}, hash: ${user.password.substring(0, 20)}...`);
    const validPassword = bcryptjs.compareSync(password, user.password);
    console.log(`¿Password válida?: ${validPassword}`);
    
    if (!validPassword) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    const refreshToken = jwt.sign(
      { id: user.id },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  });
});

// REFRESH TOKEN
router.post('/refresh', (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token requerido' });
  }

  try {
    const decoded = jwt.verify(refreshToken, JWT_SECRET);
    const newToken = jwt.sign(
      { id: decoded.id },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    res.json({ token: newToken });
  } catch (error) {
    res.status(401).json({ error: 'Refresh token inválido' });
  }
});

// REGISTER
router.post('/register', (req, res) => {
  const { username, name, email, password, role } = req.body;

  if (!username || !name || !email || !password) {
    return res.status(400).json({ error: 'Campos requeridos' });
  }

  const hashedPassword = bcryptjs.hashSync(password, 10);

  db.run(
    'INSERT INTO users (username, name, email, password, role, company_id) VALUES (?, ?, ?, ?, ?, ?)',
    [username, name, email, hashedPassword, role || 'Project Manager', 1],
    function(err) {
      if (err) {
        return res.status(400).json({ error: 'El usuario o email ya existe' });
      }

      const token = jwt.sign(
        { id: this.lastID, username },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.status(201).json({
        token,
        user: { id: this.lastID, username, name, email, role: role || 'Project Manager' },
      });
    }
  );
});

// MIDDLEWARE: Verificar JWT
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido o expirado' });
    }
    req.user = decoded;
    next();
  });
};

module.exports = { router, verifyToken };
