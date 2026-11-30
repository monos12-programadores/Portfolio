/* ============================================
   TUTORIAL INTERACTIVO
   Se encarga de mostrar un paso a paso
   cuando alguien entra por primera vez a la
   página. Se puede saltear en cualquier momento.

   IMPORTANTE: el tutorial se muestra UNA SOLA VEZ.
   Apenas aparece, queda guardado como "visto" y no
   vuelve a molestar en ninguna otra página.
   ============================================ */

var Tutorial = {
  // Nombre con el que guardamos que el usuario ya vio el tutorial
  clave: 'tutorial-completado',

  // Los pasos del tutorial con icono, título y texto
  pasos: [
    {
      icono: '✏️',
      titulo: '¡Bienvenido a DibujoAcademia!',
      texto: 'Acá vas a encontrar cursos de dibujo paso a paso, hechos por artistas argentinos. Ya sea que arranques de cero o quieras mejorar tu técnica, este es tu lugar.'
    },
    {
      icono: '🎨',
      titulo: 'Explorá los cursos',
      texto: 'En la página de Cursos podés ver todo el catálogo. Filtralos por nivel, categoría o profesor. Cada curso tiene clases en video, ejercicios y material descargable.'
    },
    {
      icono: '📝',
      titulo: 'Inscribite y empezá',
      texto: 'Cuando encuentres un curso que te guste, inscribite al toque. Después lo vas a ver en "Mis Cursos" y podés avanzar a tu ritmo, desde cualquier dispositivo.'
    },
    {
      icono: '📜',
      titulo: 'Certificado al finalizar',
      texto: 'Completá todas las clases y ejercicios para obtener tu certificado. Lo podés descargar en PDF y compartirlo en LinkedIn o donde quieras.'
    }
  ],

  pasoActual: 0,

  // ¿El usuario ya vio el tutorial?
  // Revisamos el localStorage y, si el navegador lo bloquea,
  // usamos una cookie como respaldo.
  yaVio: function() {
    try {
      if (localStorage.getItem(this.clave)) {
        return true;
      }
    } catch (e) {
      // El navegador no permite localStorage: seguimos con la cookie
    }

    try {
      return document.cookie.indexOf(this.clave + '=1') !== -1;
    } catch (e) {
      return false;
    }
  },

  // Guarda que el tutorial ya fue visto (en localStorage y en cookie)
  marcarComoVisto: function() {
    try {
      localStorage.setItem(this.clave, 'true');
    } catch (e) {
      // Si no se puede usar localStorage, la cookie lo cubre
    }

    try {
      document.cookie = this.clave + '=1; max-age=31536000; path=/; SameSite=Lax';
    } catch (e) {
      // Si tampoco se pueden usar cookies, no hay más que hacer
    }
  },

  // Esta función arranca el tutorial, pero solo si es la primera vez
  iniciar: function() {
    var overlay = document.getElementById('tutorial-overlay');

    // Si la página no tiene tutorial, no hacemos nada
    if (!overlay) {
      return;
    }

    // Si el usuario ya lo vio, no lo molestamos nunca más
    if (this.yaVio()) {
      return;
    }

    // Lo marcamos como visto apenas se muestra. Así, aunque el usuario
    // cambie de página sin tocar "Saltar" o "Finalizar", no vuelve a aparecer.
    this.marcarComoVisto();

    this.mostrarPaso(0);
    overlay.classList.add('activo');
  },

  // Muestra un paso específico según el número
  mostrarPaso: function(indice) {
    var paso = this.pasos[indice];
    this.pasoActual = indice;

    // Actualizamos el contenido de la ventana
    document.getElementById('tutorial-icono').textContent = paso.icono;
    document.getElementById('tutorial-titulo').textContent = paso.titulo;
    document.getElementById('tutorial-texto').textContent = paso.texto;

    // Actualizamos los botones según si es el primero o el último paso
    var btnAnterior = document.getElementById('tutorial-anterior');
    var btnSiguiente = document.getElementById('tutorial-siguiente');

    btnAnterior.style.display = indice === 0 ? 'none' : 'inline-flex';
    btnSiguiente.textContent = indice === this.pasos.length - 1 ? '✓ Finalizar' : 'Siguiente →';

    // Actualizamos los puntitos indicadores
    var contenedorPasos = document.getElementById('tutorial-pasos');
    contenedorPasos.innerHTML = '';
    for (var i = 0; i < this.pasos.length; i++) {
      var punto = document.createElement('span');
      punto.className = 'tutorial-paso' + (i === indice ? ' activo' : '');
      contenedorPasos.appendChild(punto);
    }
  },

  // Va al siguiente paso o finaliza si es el último
  siguiente: function() {
    if (this.pasoActual < this.pasos.length - 1) {
      this.mostrarPaso(this.pasoActual + 1);
    } else {
      this.finalizar();
    }
  },

  // Va al paso anterior
  anterior: function() {
    if (this.pasoActual > 0) {
      this.mostrarPaso(this.pasoActual - 1);
    }
  },

  // Cierra el tutorial y asegura que quede guardado como visto
  finalizar: function() {
    document.getElementById('tutorial-overlay').classList.remove('activo');
    this.marcarComoVisto();
  },

  // Saltea el tutorial sin completarlo
  saltar: function() {
    this.finalizar();
  },

  // Vuelve a mostrar el tutorial a pedido (por ejemplo, desde el manual)
  reiniciar: function() {
    try {
      localStorage.removeItem(this.clave);
    } catch (e) {
      // Si no hay localStorage, borramos la cookie
    }

    document.cookie = this.clave + '=; max-age=0; path=/';

    this.mostrarPaso(0);
    document.getElementById('tutorial-overlay').classList.add('activo');
  }
};

// Cuando la página termina de cargar, arrancamos el tutorial
document.addEventListener('DOMContentLoaded', function() {
  Tutorial.iniciar();
});

// Si el navegador restaura la página desde la caché (por ejemplo, al
// tocar el botón "atrás"), nos aseguramos de que el tutorial no reaparezca.
window.addEventListener('pageshow', function(evento) {
  if (!evento.persisted || !Tutorial.yaVio()) {
    return;
  }

  var overlay = document.getElementById('tutorial-overlay');
  if (overlay) {
    overlay.classList.remove('activo');
  }
});
