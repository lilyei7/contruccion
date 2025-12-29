# CONTROL — Sistema de Gestión de Proyectos

## 🚀 Cómo Ejecutar la Aplicación

### Requisitos previos
- **Node.js** v16+ (descargarlo desde https://nodejs.org/)
- **Git** (opcional, pero recomendado)

---

## 📋 Opción 1: Ejecutar Frontend y Backend en Terminales Separadas (Recomendado)

### Terminal 1: Iniciar Backend

```bash
cd /home/gordon/Escritorio/consturccion/backend
npm start
```

El backend se iniciará en `http://localhost:3001`

**Salida esperada:**
```
╔════════════════════════════════════════╗
║  🚀 CONTROL Backend iniciado          ║
║  Escuchando en: http://localhost:3001     ║
║  Base de datos: SQLite                 ║
╚════════════════════════════════════════╝

📝 Usuario demo:
   Email: demo@control.com
   Contraseña: 123456
   Rol: Admin
```

---

### Terminal 2: Iniciar Frontend

```bash
cd /home/gordon/Escritorio/consturccion/frontend
npm run dev
```

El frontend se abrirá en `http://localhost:5173`

---

## 🔑 Credenciales de Prueba

```
Email: demo@control.com
Contraseña: 123456
```

---

## 📁 Estructura del Proyecto

```
consturccion/
├── backend/              # API REST con Express + SQLite
│   ├── server.js        # Servidor principal
│   ├── db.js            # Configuración de base de datos
│   ├── routes/          # Rutas de API
│   │   ├── auth.js      # Login, registro, JWT
│   │   └── projects.js  # CRUD de proyectos
│   └── database.db      # Base de datos SQLite (se crea automáticamente)
│
├── frontend/             # Aplicación React + Vite
│   ├── src/
│   │   ├── pages/       # Páginas principales
│   │   ├── components/  # Componentes reutilizables
│   │   ├── layouts/     # Layouts
│   │   ├── api/         # Clientes de API
│   │   └── App.tsx      # Punto de entrada
│   └── vite.config.ts   # Configuración de Vite
│
└── plan.txt             # Documento de especificaciones

```

---

## 🔗 Flujo de la Aplicación

1. **Usuario accede** a `http://localhost:5173`
2. **Se redirige al login** (automáticamente si no hay token)
3. **Ingresa credenciales**: demo@control.com / 123456
4. **Frontend envía POST** a `http://localhost:3001/api/auth/login`
5. **Backend valida** en SQLite y devuelve JWT
6. **Token se guarda** en localStorage
7. **Usuario accede** al dashboard con navegación completa

---

## 📚 Endpoints Disponibles

### Autenticación
```
POST   /api/auth/login           # Iniciar sesión
POST   /api/auth/register        # Crear cuenta
POST   /api/auth/refresh         # Renovar token
```

### Proyectos
```
GET    /api/projects             # Obtener todos los proyectos
POST   /api/projects             # Crear proyecto
GET    /api/projects/:id         # Obtener un proyecto
PUT    /api/projects/:id         # Actualizar proyecto
DELETE /api/projects/:id         # Eliminar proyecto
```

---

## 🐛 Solución de Problemas

### Error: "Cannot find module 'express'"
```bash
cd backend
npm install
```

### Error: "EADDRINUSE: address already in use :::3001"
El puerto 3001 ya está en uso. Cambia el puerto en `backend/.env`:
```
PORT=3002
```

### Error: "API connection refused"
Asegúrate de que:
1. El backend está corriendo en Terminal 1
2. El archivo `.env.local` del frontend tiene la URL correcta:
   ```
   VITE_API_URL=http://localhost:3001/api
   ```

### La base de datos está corrupta
Elimina `backend/database.db` y reinicia el backend. Se recreará automáticamente.

---

## 🎨 Características Implementadas

✅ Autenticación con JWT  
✅ Dashboard con KPIs  
✅ Gestión de Proyectos (CRUD)  
✅ Vista detallada de proyecto  
✅ Presupuestos y partidas  
✅ Registro de gastos  
✅ Navegación responsive  
✅ Diseño moderno con Tailwind CSS  

---

## 📝 Próximos Pasos (En construcción)

- [ ] Documentos / Adjuntos
- [ ] Contratistas
- [ ] Reportes avanzados
- [ ] Integración de pagos
- [ ] Notificaciones
- [ ] Exportación a PDF
- [ ] Aplicación móvil (PWA)

---

## 🛠️ Tecnologías Utilizadas

### Backend
- **Express.js** - Framework web
- **SQLite3** - Base de datos
- **JWT** - Autenticación
- **bcryptjs** - Hash de contraseñas
- **CORS** - Control de acceso

### Frontend
- **React 19** - UI Framework
- **TypeScript** - Tipado estático
- **Vite** - Build tool
- **React Router** - Navegación
- **React Query** - Data fetching
- **Tailwind CSS** - Estilos
- **Lucide Icons** - Iconografía

---

**Creado:** Diciembre 2024  
**Versión:** 1.0.0-alpha
