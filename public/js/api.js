/*
 * api.js - Funciones para comunicarse con el backend
 * Cada función llama a un endpoint de la API y devuelve los datos
 */

const API = {
  // ------------------------------
  // Autenticación
  // ------------------------------

  // Registrar un usuario nuevo
  registrar: async (datos) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });
    return { datos: await res.json(), ok: res.ok };
  },

  // Iniciar sesión
  login: async (email, password) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return { datos: await res.json(), ok: res.ok };
  },

  // Cerrar sesión
  logout: async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
  },

  // Obtener datos del usuario actual
  usuarioActual: async () => {
    const res = await fetch('/api/auth/me');
    if (!res.ok) return null;
    return await res.json();
  },

  // Verificar código de admin
  verificarAdmin: async (codigo) => {
    const res = await fetch('/api/auth/verificar-admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codigo })
    });
    return { datos: await res.json(), ok: res.ok };
  },

  // ------------------------------
  // Admin
  // ------------------------------

  // Obtener estadísticas del dashboard
  adminDashboard: async () => {
    const res = await fetch('/api/admin/dashboard');
    return await res.json();
  },

  // Listar todos los usuarios
  listarUsuarios: async () => {
    const res = await fetch('/api/admin/usuarios');
    return await res.json();
  },

  // Actualizar un usuario
  actualizarUsuario: async (id, datos) => {
    await fetch('/api/admin/usuarios/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });
  },

  // Eliminar un usuario
  eliminarUsuario: async (id) => {
    await fetch('/api/admin/usuarios/' + id, { method: 'DELETE' });
  },

  // Listar membresías
  listarMembresias: async () => {
    const res = await fetch('/api/admin/membresias');
    return await res.json();
  },

  // Crear membresía
  crearMembresia: async (datos) => {
    await fetch('/api/admin/membresias', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });
  },

  // Actualizar membresía
  actualizarMembresia: async (id, datos) => {
    await fetch('/api/admin/membresias/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });
  },

  // Eliminar membresía
  eliminarMembresia: async (id) => {
    await fetch('/api/admin/membresias/' + id, { method: 'DELETE' });
  },

  // ------------------------------
  // Cursos
  // ------------------------------

  // Listar cursos públicos
  listarCursos: async () => {
    const res = await fetch('/api/cursos');
    return await res.json();
  },

  // Obtener detalle de un curso
  detalleCurso: async (id) => {
    const res = await fetch('/api/cursos/' + id);
    if (!res.ok) return null;
    return await res.json();
  },

  // Obtener calendario de un curso
  calendarioCurso: async (id) => {
    const res = await fetch('/api/cursos/' + id + '/calendario');
    return await res.json();
  },

  // Crear curso
  crearCurso: async (datos) => {
    const res = await fetch('/api/cursos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });
    return await res.json();
  },

  // Actualizar curso
  actualizarCurso: async (id, datos) => {
    await fetch('/api/cursos/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });
  },

  // Eliminar curso
  eliminarCurso: async (id) => {
    await fetch('/api/cursos/' + id, { method: 'DELETE' });
  },

  // Listar cursos (admin ve todos incluso inactivos)
  listarCursosAdmin: async () => {
    const res = await fetch('/api/admin/cursos');
    return await res.json();
  },

  // ------------------------------
  // Usuario (estudiante)
  // ------------------------------

  // Mis cursos inscritos
  misCursos: async () => {
    const res = await fetch('/api/usuario/mis-cursos');
    return await res.json();
  },

  // Inscribirse a un curso
  inscribirse: async (cursoId) => {
    const res = await fetch('/api/usuario/inscribirse/' + cursoId, { method: 'POST' });
    return { datos: await res.json(), ok: res.ok };
  },

  // Ver progreso de una inscripción
  verProgreso: async (inscripcionId) => {
    const res = await fetch('/api/usuario/progreso/' + inscripcionId);
    return await res.json();
  },

  // Marcar clase como completada
  completarClase: async (inscripcionId, claseId) => {
    const res = await fetch('/api/usuario/progreso/' + inscripcionId + '/completar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ claseId })
    });
    return await res.json();
  },

  // Mi calendario personal
  miCalendario: async () => {
    const res = await fetch('/api/usuario/calendario');
    return await res.json();
  },

  // Mis pagos
  misPagos: async () => {
    const res = await fetch('/api/usuario/pagos');
    return await res.json();
  },

  // Mis certificados
  misCertificados: async () => {
    const res = await fetch('/api/certificados/mis-certificados');
    return await res.json();
  },

  // ------------------------------
  // Pagos
  // ------------------------------

  // Métodos de pago disponibles
  metodosPago: async () => {
    const res = await fetch('/api/pagos/metodos');
    return await res.json();
  },

  // Crear un pago
  crearPago: async (cursoId, metodo) => {
    const res = await fetch('/api/pagos/crear', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ curso_id: cursoId, metodo_pago: metodo })
    });
    return { datos: await res.json(), ok: res.ok };
  },

  // Estado de un pago
  estadoPago: async (pagoId) => {
    const res = await fetch('/api/pagos/' + pagoId + '/status');
    return await res.json();
  },

  // Aprobar pago (simulación)
  aprobarPago: async (pagoId) => {
    const res = await fetch('/api/pagos/' + pagoId + '/aprobar', { method: 'POST' });
    return await res.json();
  },

  // ------------------------------
  // Foro
  // ------------------------------

  // Hilos de un curso
  hilosForo: async (cursoId) => {
    const res = await fetch('/api/foro/curso/' + cursoId);
    return await res.json();
  },

  // Crear hilo
  crearHilo: async (cursoId, datos) => {
    const res = await fetch('/api/foro/curso/' + cursoId, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });
    return await res.json();
  },

  // Eliminar publicación
  eliminarHilo: async (id) => {
    await fetch('/api/foro/' + id, { method: 'DELETE' });
  },

  // ------------------------------
  // Certificados
  // ------------------------------

  // Verificar un certificado por código
  verificarCertificado: async (codigo) => {
    const res = await fetch('/api/certificados/verificar/' + codigo);
    return { datos: await res.json(), ok: res.ok };
  },

  // Generar certificado
  generarCertificado: async (inscripcionId) => {
    const res = await fetch('/api/certificados/generar/' + inscripcionId, { method: 'POST' });
    return await res.json();
  },

  // ==========================================
  // ALIAS / WRAPPERS
  // Nombres más descriptivos para usar desde
  // las páginas nuevas con tutorial y diseño
  // renovado.
  // ==========================================

  // Usuario actual (sesión)
  obtenerSesion: async () => {
    const res = await fetch('/api/auth/me');
    if (!res.ok) return null;
    return await res.json();
  },

  // Registro con parámetros simples
  registro: async (nombre, email, password) => {
    return await API.registrar({ nombre, email, password });
  },

  // Obtener un curso por ID (alias)
  obtenerCurso: async (id) => {
    return await API.detalleCurso(id);
  },

  // Obtener clases de un curso
  // Extrae las clases de todos los módulos del curso
  obtenerClases: async (cursoId) => {
    const curso = await API.detalleCurso(cursoId);
    if (!curso || !curso.modulos) return [];
    var clases = [];
    for (var i = 0; i < curso.modulos.length; i++) {
      var modulo = curso.modulos[i];
      if (modulo.clases) {
        for (var j = 0; j < modulo.clases.length; j++) {
          clases.push(modulo.clases[j]);
        }
      }
    }
    return clases;
  },

  // Dashboard admin (alias)
  obtenerDashboardAdmin: async () => {
    return await API.adminDashboard();
  },

  // Listar usuarios (alias)
  obtenerUsuarios: async () => {
    return await API.listarUsuarios();
  },

  // Actualizar rol de usuario
  actualizarRol: async (id, rol) => {
    const res = await fetch('/api/admin/usuarios/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rol })
    });
    return { ok: res.ok };
  },

  // Membresías (alias)
  obtenerMembresias: async () => {
    return await API.listarMembresias();
  },

  // Mensajes del foro (admin)
  obtenerMensajesForo: async () => {
    var mensajes = [];
    var cursos = await API.listarCursos();
    if (cursos && cursos.length > 0) {
      for (var i = 0; i < Math.min(cursos.length, 3); i++) {
        try {
          var hilos = await API.hilosForo(cursos[i].id);
          if (hilos && hilos.length > 0) {
            for (var j = 0; j < hilos.length; j++) {
              mensajes.push({
                id: hilos[j].id,
                usuario_nombre: hilos[j].usuario_nombre || 'Anónimo',
                curso_titulo: cursos[i].titulo,
                mensaje: hilos[j].mensaje || hilos[j].titulo || '',
                fecha: hilos[j].fecha_creacion
              });
            }
          }
        } catch(e) {}
      }
    }
    return mensajes;
  },

  // Eliminar mensaje del foro
  eliminarMensajeForo: async (id) => {
    const res = await fetch('/api/foro/' + id, { method: 'DELETE' });
    return { ok: res.ok };
  },

  // Transacciones (admin)
  obtenerTransacciones: async () => {
    const res = await fetch('/api/admin/dashboard');
    if (!res.ok) return [];
    const data = await res.json();
    return data.pagosRecientes || [];
  },

  // Mis cursos (alias)
  obtenerMisCursos: async () => {
    return await API.misCursos();
  },

  // Certificados (alias)
  obtenerCertificados: async () => {
    return await API.misCertificados();
  },

  // Mis pagos (alias)
  obtenerMisPagos: async () => {
    return await API.misPagos();
  },

  // Procesar pago (wrapper que devuelve {ok})
  procesarPago: async (datos) => {
    const res = await fetch('/api/pagos/crear', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        curso_id: datos.curso_id || datos.cursoId,
        metodo_pago: datos.metodo || datos.metodo_pago
      })
    });
    const data = await res.json();
    return { ok: res.ok, datos: data };
  },

  // Crear curso con respuesta formateada
  crearCurso: async (datos) => {
    const res = await fetch('/api/cursos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });
    const data = await res.json();
    return { ok: res.ok, datos: data };
  },

  // Actualizar curso con respuesta formateada
  actualizarCurso: async (id, datos) => {
    const res = await fetch('/api/cursos/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });
    return { ok: res.ok };
  },

  // Eliminar curso con respuesta formateada
  eliminarCurso: async (id) => {
    const res = await fetch('/api/cursos/' + id, { method: 'DELETE' });
    return { ok: res.ok };
  }
};
