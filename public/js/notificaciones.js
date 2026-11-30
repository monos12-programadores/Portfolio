/*
 * notificaciones.js - Muestra mensajes flotantes
 * Son esos cartelitos que aparecen abajo a la derecha.
 */

function mostrarNoti(mensaje, tipo) {
  // Si no existe el contenedor, lo creo
  let contenedor = document.querySelector('.notificaciones');
  if (!contenedor) {
    contenedor = document.createElement('div');
    contenedor.className = 'notificaciones';
    document.body.appendChild(contenedor);
  }

  const noti = document.createElement('div');
  noti.className = 'noti ' + (tipo || 'exito');
  const iconos = { exito: '✓', error: '✗', info: 'ℹ' };
  noti.innerHTML = '<span>' + (iconos[tipo] || '•') + '</span> ' + mensaje;
  contenedor.appendChild(noti);

  // A los 3 segundos la saco con animación
  setTimeout(() => {
    noti.style.opacity = '0';
    noti.style.transform = 'translateX(100%)';
    noti.style.transition = '0.3s ease';
    setTimeout(() => noti.remove(), 300);
  }, 3000);
}
