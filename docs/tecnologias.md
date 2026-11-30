# Documentación de Tecnologías - ArteAcademia

## Stack Tecnológico

### Backend
| Tecnología | Versión | Uso |
|------------|---------|-----|
| Node.js | 18+ | Runtime de JavaScript |
| Express.js | 4.18 | Framework web |
| better-sqlite3 | 9.4 | Base de datos SQLite |
| bcryptjs | 2.4 | Hash de contraseñas |
| express-session | 1.17 | Sesiones HTTP |
| multer | 1.4 | Subida de archivos |
| uuid | 9.0 | Generación de IDs únicos |

### Frontend
| Tecnología | Uso |
|------------|-----|
| HTML5 | Estructura de páginas |
| CSS3 | Estilos y diseño responsive |
| JavaScript vanilla | Interactividad y llamadas API |

### Base de Datos
- **SQLite** con better-sqlite3 (sincrónico)
- Archivo: `server/data/database.sqlite`
- 10 tablas principales

---

## Arquitectura del Sistema

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│   Frontend   │────▶│   Backend    │────▶│   SQLite DB  │
│  HTML/CSS/JS │     │  Express API │     │              │
└─────────────┘     └──────────────┘     └──────────────┘
     Static            REST API            Data Storage
     Files             Routes              Models
```

### Estructura de Carpetas
```
proyecto/
├── server/          # Backend
│   ├── config/      # Configuración DB
│   ├── controllers/ # Lógica de negocio
│   ├── middlewares/  # Auth, uploads
│   ├── models/      # Acceso a datos
│   ├── routes/      # Rutas API
│   └── uploads/     # Archivos subidos
├── public/          # Frontend
│   ├── css/         # Estilos
│   ├── js/          # Scripts
│   ├── pages/       # HTML pages
│   │   ├── admin/   # Panel admin
│   │   ├── usuario/ # Panel usuario
│   │   └── pagos/   # Pasarela pagos
│   └── assets/      # Imágenes, fonts
├── docs/            # Documentación
└── package.json
```

---

## API Endpoints

### Auth
- `POST /api/auth/register` - Registro
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Usuario actual

### Admin
- `GET /api/admin/dashboard` - Estadísticas
- `GET /api/admin/usuarios` - Listar usuarios
- `PUT /api/admin/usuarios/:id` - Editar usuario
- `DELETE /api/admin/usuarios/:id` - Eliminar usuario
- `GET /api/admin/membresias` - Listar membresías
- CRUD de membresías

### Cursos
- `GET /api/cursos` - Catálogo público
- `GET /api/cursos/:id` - Detalle con módulos/clases
- CRUD de cursos, módulos y clases
- `GET /api/cursos/:id/calendario` - Calendario

### Usuario
- `GET /api/usuario/mis-cursos` - Cursos inscritos
- `POST /api/usuario/inscribirse/:id` - Inscribirse
- `GET /api/usuario/progreso/:id` - Ver progreso
- `POST /api/usuario/progreso/:id/completar` - Marcar clase
- `GET /api/usuario/calendario` - Calendario personal
- `GET /api/usuario/pagos` - Historial pagos

### Pagos
- `GET /api/pagos/metodos` - Métodos disponibles
- `POST /api/pagos/crear` - Crear pago
- `POST /api/pagos/:id/aprobar` - Simular aprobación

### Foro
- `GET /api/foro/curso/:id` - Hilos del curso
- `POST /api/foro/curso/:id` - Crear hilo
- `POST /api/foro/:id/responder` - Responder

### Certificados
- `GET /api/certificados/mis-certificados` - Mis certificados
- `POST /api/certificados/generar/:id` - Generar
- `GET /api/certificados/verificar/:codigo` - Verificar

---

## Seguridad

- Contraseñas hasheadas con bcrypt (10 rounds)
- Sesiones HTTP con cookies
- Middleware de autenticación en rutas protegidas
- Control de roles (admin, profesor, estudiante)
- Validación de archivos subidos (tipos permitidos, tamaño máximo 50MB)

---

## Base de Datos - Schema

### Tabla usuarios
- id, nombre, email (unique), password (hash), rol, membresia, avatar, fecha_registro

### Tabla cursos
- id, titulo, descripcion, imagen, precio, profesor_id (FK), categoria, activo, fecha_creacion

### Tabla modulos
- id, curso_id (FK), titulo, orden

### Tabla clases
- id, modulo_id (FK), titulo, contenido_tipo, contenido_url, duracion, orden, fecha_disponible, hora_inicio, hora_fin, es_en_vivo, enlace_transmision, estado

### Tabla inscripciones
- id, usuario_id (FK), curso_id (FK), fecha_inscripcion, completado

### Tabla progreso
- id, inscripcion_id (FK), clase_id (FK), completada, fecha_completada, nota_evaluacion

### Tabla pagos
- id, usuario_id (FK), curso_id (FK), monto, metodo_pago, estado, fecha, referencia_externa

### Tabla membresias
- id, nombre (unique), precio, duracion_dias, descripcion

### Tabla foro
- id, curso_id (FK), usuario_id (FK), titulo, mensaje, fecha, respuesta_de

### Tabla certificados
- id, inscripcion_id (FK), fecha_emision, codigo_verificacion