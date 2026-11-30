/*
 * auth.js - Manejo de autenticación
 * Verifica si el usuario está logueado, y lo redirige si no.
 * También se encarga del login de admin con código secreto.
 */

/*
 * Verifica que el usuario tenga sesión activa.
 * Si no, lo manda al login. Si está ok, devuelve los datos del usuario.
 */
async function verificarSesion() {
  const user = await API.usuarioActual();
  if (!user) {
    window.location.href = '/pages/login.html';
    return null;
  }
  return user;
}

/*
 * Verifica sesión y además controla que sea admin.
 * Si no es admin, lo manda al panel de estudiante.
 */
async function verificarAdmin() {
  const user = await verificarSesion();
  if (!user) return null;
  if (user.rol !== 'admin') {
    window.location.href = '/pages/usuario/dashboard.html';
    return null;
  }
  return user;
}

/*
 * Muestra el nombre del usuario en el sidebar
 */
function mostrarUsuarioSidebar(user) {
  const nombreEl = document.getElementById('user-nombre');
  const rolEl = document.getElementById('user-rol');
  if (nombreEl) nombreEl.textContent = user.nombre;
  if (rolEl) {
    const roles = { admin: 'Administrador', profesor: 'Profesor', estudiante: 'Estudiante' };
    rolEl.textContent = roles[user.rol] || user.rol;
  }
}

/*
 * Cierra la sesión y redirige al login
 */
async function cerrarSesion() {
  await API.logout();
  window.location.href = '/pages/login.html';
}
