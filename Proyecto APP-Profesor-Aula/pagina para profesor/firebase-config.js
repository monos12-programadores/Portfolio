/* =====================================================
   CONFIGURACIÓN DE FIREBASE (opcional)
   =====================================================
   Pasos para activar la nube:
   1) Entrá a https://console.firebase.google.com y creá un proyecto
      (elegí el plan gratuito "Spark").
   2) En "Descripción general del proyecto" → ícono </> (Web) →
      registrá la app con un nombre (ej: AulaOrganizador).
   3) Copiá los valores que te da y pegálos en las comillas de abajo.
   4) En el menú lateral: Build → Authentication → "Comenzar" →
      habilitá el proveedor "Correo electrónico/contraseña". Así el
      registro y el login funcionan igual en el celular y en la PC.
   5) En Build → Firestore Database → "Crear base de datos" (modo
      Producción, región cercana: southamerica-east1). En Reglas,
      permití lectura/escritura solo al usuario autenticado.
   6) ¡Listo! Al abrir la página el badge del encabezado mostrará
      "☁️ Nube" en vez de "💾 Local". Si dejás este archivo vacío,
      las cuentas y los datos se guardan solo en cada dispositivo.
   ===================================================== */
window.FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

window.FIREBASE_CONFIG.isConfigured = function () {
  return Boolean(this.apiKey && this.projectId);
};