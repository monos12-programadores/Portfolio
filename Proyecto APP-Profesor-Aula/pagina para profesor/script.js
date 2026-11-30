/* =====================================================
   4UT0-M4T1Z3R v2 — Planificador docente automatizado
   Flujo: Login → Colegio → Curso → Materia (con horario)
   Datos: Firestore (si Firebase está configurado) o local
   ===================================================== */
'use strict';

/* ============ Utilidades ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const pad = n => String(n).padStart(2, '0');
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const SEMA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const escapeHtml = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const parseISO = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtD = iso => { const p = iso.split('-'); return `${p[2]}/${p[1]}/${p[0]}`; };
const fmtLargo = d => `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const daysUntil = iso => Math.round((parseISO(iso) - startOfToday()) / 86400000);
const plusDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const nextId = arr => arr.reduce((m, x) => Math.max(m, x.id), 0) + 1;
const todayDia = () => DIAS[new Date().getDay()];

const LS_DATA = 'aulaorganizador_v2_data';          // legado (sin usuario)
const LS_CTX = 'aulaorganizador_v2_ctx';            // legado (sin usuario)
const LS_USERS = 'aulaorganizador_v2_users';
const LS_SESSION = 'aulaorganizador_v2_session';
const APP_PAGES = ['inicio', 'calendario', 'horario', 'temas', 'anotaciones', 'eventos', 'alumnos', 'lista', 'libro'];

const dataKey = id => `aulaorganizador_v2_data_${id}`;
const ctxKey = id => `aulaorganizador_v2_ctx_${id}`;

/* ============ Estado ============ */
let state = {
  data: null, ctx: null, user: null,
  route: { screen: 'login', step: 1, page: 'inicio' },
  nav: [{ screen: 'login', step: 1, page: 'inicio' }], navIndex: 0,
  curCol: null, curCur: null,
  temaFilter: 'todos', temaSearch: '', anotFilter: 'todas', alumSearch: '',
  calYear: new Date().getFullYear(), calMonth: new Date().getMonth(), selectedISO: todayISO()
};
let saveTimer = null, cloud = null, auth = null, cloudOk = false;

/* ============ Datos de ejemplo (se siembran solo la primera vez) ============ */
function seedData() {
  const M1 = 'Proyecto de Implementación de Sitios Web Dinámicos';
  const M2 = 'Evaluación de Proyectos';
  const M3 = 'Proyecto Desarrollador de Software para Plataformas Móviles';
  return {
    colegios: {
      'Técnica 5': {
        '7°2': {
          Lunes: { materia: M1, hora: '08:00', aula: 'Taller Informática' },
          Jueves: { materia: M2, hora: '10:00', aula: 'Aula 12' },
          Viernes: { materia: M3, hora: '08:00', aula: 'Taller Informática' }
        },
        '5°2': {
          Martes: { materia: 'Análisis y Diseño de Sistemas', hora: '09:00', aula: 'Aula 5' },
          Viernes: { materia: 'Programación', hora: '13:30', aula: 'Laboratorio 1' }
        },
        '4°2': {
          Lunes: { materia: 'Programación', hora: '13:30', aula: 'Laboratorio 1' },
          Miércoles: { materia: 'Matemática Aplicada', hora: '09:00', aula: 'Aula 7' }
        }
      },
      'Técnica 7': {
        '7°2': {
          Lunes: { materia: 'Programación en Python', hora: '08:00', aula: 'Laboratorio 2' },
          Miércoles: { materia: 'Programación en Python', hora: '10:00', aula: 'Laboratorio 2' },
          Viernes: { materia: 'Evaluación de Proyectos', hora: '14:00', aula: 'Aula 9' }
        },
        '4°2': {
          Martes: { materia: 'Redes y Comunicaciones', hora: '09:00', aula: 'Laboratorio 2' }
        }
      },
      'Normal 3': {
        '5°2': {
          Jueves: { materia: 'Didáctica de las Ciencias', hora: '08:00', aula: 'Aula 3' }
        }
      }
    },
    temas: [
      { id: 1, col: 'Técnica 5', cur: '7°2', mat: M1, titulo: 'HTML: estructura de una página web', inicio: plusDays(-20), fin: plusDays(-6), estado: 'completado' },
      { id: 2, col: 'Técnica 5', cur: '7°2', mat: M1, titulo: 'Maquetado con CSS: flexbox y grid', inicio: plusDays(-6), fin: plusDays(6), estado: 'en-curso' },
      { id: 3, col: 'Técnica 5', cur: '7°2', mat: M2, titulo: 'Criterios de evaluación y rúbrica', inicio: plusDays(7), fin: plusDays(20), estado: 'pendiente' }
    ],
    anotaciones: [
      { id: 1, col: 'Técnica 5', cur: '7°2', mat: M1, titulo: 'Reunión de padres', tipo: 'recordatorio', fecha: plusDays(3), contenido: 'Confirmar sala y preparar informe de avance.' },
      { id: 2, col: 'Técnica 5', cur: '7°2', mat: M1, titulo: 'Computadoras del taller', tipo: 'material', fecha: todayISO(), contenido: 'Revisar que las 12 máquinas tengan el entorno de desarrollo instalado.' }
    ],
    eventos: [
      { id: 1, col: 'Técnica 5', cur: '7°2', mat: '', titulo: 'Entrega de boletines', fecha: plusDays(12), hora: '', tipo: 'entrega', nota: 'Imprimir listas antes.' },
      { id: 2, col: 'Técnica 5', cur: '7°2', mat: M1, titulo: 'Reunión de docentes del área', fecha: plusDays(4), hora: '13:00', tipo: 'reunion', nota: '' },
      { id: 3, col: 'Técnica 5', cur: '7°2', mat: M2, titulo: 'Evaluación integradora', fecha: plusDays(21), hora: '10:00', tipo: 'evaluacion', nota: 'Incluye defensa oral.' }
    ],
    alumnos: [
      { id: 1, col: 'Técnica 5', cur: '7°2', mat: M1, nombre: 'García, Luciana', nota: 'Participativa y prolija.', calificaciones: [{ id: 1, materia: M1, trimestre: '1er', valor: 8 }, { id: 2, materia: M1, trimestre: '1er', valor: 9 }], asistencia: { p: 10, a: 1 } },
      { id: 2, col: 'Técnica 5', cur: '7°2', mat: M1, nombre: 'Romero, Matías', nota: 'Necesita apoyo en lectura.', calificaciones: [{ id: 3, materia: M1, trimestre: '1er', valor: 3 }], asistencia: { p: 8, a: 4 } },
      { id: 3, col: 'Técnica 5', cur: '7°2', mat: M1, nombre: 'Pérez, Tomás', nota: 'Falta seguido.', calificaciones: [{ id: 4, materia: M1, trimestre: '1er', valor: 5 }], asistencia: { p: 9, a: 1 } },
      { id: 4, col: 'Técnica 5', cur: '7°2', mat: M1, nombre: 'Álvarez, Morena', nota: '', calificaciones: [{ id: 5, materia: M1, trimestre: '1er', valor: 7 }, { id: 6, materia: M1, trimestre: '1er', valor: 8 }], asistencia: { p: 12, a: 0 } }
    ]
  };
}

/* ============ Persistencia (Firebase o local) ============ */
function initCloud() {
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg.isConfigured() || !window.firebase) return null;
  try {
    firebase.initializeApp({ apiKey: cfg.apiKey, authDomain: cfg.authDomain, projectId: cfg.projectId, storageBucket: cfg.storageBucket, messagingSenderId: cfg.messagingSenderId, appId: cfg.appId });
    return firebase.firestore();
  } catch (e) { console.warn('Firebase init falló:', e); return null; }
}

function initAuthProvider() {
  if (!window.FIREBASE_CONFIG.isConfigured() || !window.firebase || !firebase.auth) return null;
  try { return firebase.auth(); } catch (e) { console.warn('Firebase Auth no disponible:', e); return null; }
}

/* ============ Cuentas: Firebase (si está configurado) o locales ============ */
const getUsers = () => { try { return JSON.parse(localStorage.getItem(LS_USERS)) || []; } catch (e) { return []; } };
const saveUsers = users => localStorage.setItem(LS_USERS, JSON.stringify(users));
const randomSalt = () => {
  if (window.crypto && crypto.getRandomValues) {
    const a = new Uint8Array(16); crypto.getRandomValues(a);
    return Array.from(a).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
};
async function hashPass(pass, salt) {
  const data = new TextEncoder().encode(`${salt}|${pass}`);
  if (window.crypto && crypto.subtle) {
    try {
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) { /* si falla, se usa el hash simple */ }
  }
  let h = 2166136261;
  for (const b of data) { h ^= b; h = Math.imul(h, 16777619); }
  return 'simple_' + (h >>> 0).toString(16);
}
const fbUser = u => ({ id: u.uid, email: u.email || '', nombre: u.displayName || (u.email || 'Profesor').split('@')[0], provider: 'firebase' });

async function migrateLegacy(userId) {
  try {
    const oldData = localStorage.getItem(LS_DATA);
    if (oldData && !localStorage.getItem(dataKey(userId))) localStorage.setItem(dataKey(userId), oldData);
    const oldCtx = localStorage.getItem(LS_CTX);
    if (oldCtx && !localStorage.getItem(ctxKey(userId))) localStorage.setItem(ctxKey(userId), oldCtx);
  } catch (e) { }
  if (cloud) {
    try {
      const dest = cloud.collection('aulaorganizador').doc('usuario_' + userId);
      const d = await dest.get();
      if (!d.exists) {
        const legacy = await cloud.collection('aulaorganizador').doc('datos').get();
        if (legacy.exists) await dest.set(legacy.data());
      }
    } catch (e) { console.warn('Migración en nube omitida:', e); }
  }
}

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

async function loadAll() {
  let data = null;
  const k = state.user ? dataKey(state.user.id) : null;
  const doc = state.user && cloud ? cloud.collection('aulaorganizador').doc('usuario_' + state.user.id) : null;
  if (doc) {
    try {
      const snap = await withTimeout(doc.get(), 5000);
      if (snap.exists && snap.data() && snap.data().data) { data = snap.data().data; cloudOk = true; }
    } catch (e) { console.warn('Lectura nube falló:', e); }
  }
  if (!data && k) {
    try { data = JSON.parse(localStorage.getItem(k)); } catch (e) { data = null; }
  }
  if (!data) data = seedData();
  state.data = data;
  saveAll();
  updateSyncUI();
}

function saveAll() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    if (!state.data || !state.user) return;
    try { localStorage.setItem(dataKey(state.user.id), JSON.stringify(state.data)); } catch (e) { }
    if (cloud) {
      try {
        await cloud.collection('aulaorganizador').doc('usuario_' + state.user.id).set({ data: state.data, updatedAt: new Date().toISOString() });
        if (!cloudOk) { cloudOk = true; updateSyncUI(); }
      } catch (e) { console.warn('Guardado en nube falló:', e); }
    }
  }, 300);
}

function loadCtx() {
  if (!state.user) return null;
  try { return JSON.parse(localStorage.getItem(ctxKey(state.user.id))); } catch (e) { return null; }
}

function updateSyncUI() {
  const cfg = window.FIREBASE_CONFIG.isConfigured();
  const badge = $('#sync-badge');
  const hint = $('#login-sync-hint');
  if (cfg && cloudOk) { badge.textContent = 'Nube activa'; badge.className = 'sync-badge cloud'; }
  else { badge.textContent = 'Modo local'; badge.className = 'sync-badge local'; }
  if (hint) hint.textContent = cfg ? 'Sincronización en la nube activa' : 'Modo local — activá Firebase (firebase-config.js) para la nube';
}

/* ============ Acceso a datos por contexto ============ */
const ctxTemas = () => state.data.temas.filter(t => t.col === state.ctx.col && t.cur === state.ctx.cur && t.mat === state.ctx.mat);
const ctxAnots = () => state.data.anotaciones.filter(a => a.col === state.ctx.col && a.cur === state.ctx.cur && a.mat === state.ctx.mat);
const ctxEventos = () => state.data.eventos.filter(e => e.col === state.ctx.col && e.cur === state.ctx.cur && (e.mat === '' || e.mat === state.ctx.mat));
const ctxAlumnos = () => state.data.alumnos.filter(a => a.col === state.ctx.col && a.cur === state.ctx.cur && a.mat === state.ctx.mat);
const horarioDe = (col, cur) => (state.data.colegios[col] || {})[cur] || {};
const clasesDe = (col, cur, mat) => {
  const h = horarioDe(col, cur), out = [];
  SEMA.forEach(d => { const e = h[d]; if (e && e.materia === mat) out.push({ dia: d, hora: e.hora || '', aula: e.aula || '' }); });
  return out;
};
const materiasDe = (col, cur) => {
  const h = horarioDe(col, cur), map = {}, order = [];
  SEMA.forEach(d => { const e = h[d]; if (e && e.materia && !(e.materia in map)) { map[e.materia] = []; order.push(e.materia); } if (e && e.materia) map[e.materia].push({ dia: d, hora: e.hora || '', aula: e.aula || '' }); });
  return order.map(m => ({ materia: m, clases: map[m] }));
};

/* ============ Toasts / Modales ============ */
function toast(msg, tipo = 'ok') {
  const el = document.createElement('div');
  el.className = `toast toast-${tipo}`;
  el.textContent = msg;
  $('#toast-container').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.3s'; setTimeout(() => el.remove(), 300); }, 3200);
}

function openModal(title, bodyHTML, onOpen) {
  $('#modal-title').textContent = title;
  $('#modal-body').innerHTML = bodyHTML;
  $('#modal-overlay').classList.remove('hidden');
  if (onOpen) onOpen();
}
function closeModal() { $('#modal-overlay').classList.add('hidden'); }
$('#modal-close').addEventListener('click', closeModal);

function confirmModal(msg, onYes) {
  openModal('Confirmar', `<p class="empty-msg" style="font-size:15px;">${msg}</p><div class="modal-actions"><button class="btn-ghost" id="m-no">Cancelar</button><button class="btn-primary" id="m-yes">Sí, continuar</button></div>`, () => {
    $('#m-no').addEventListener('click', closeModal);
    $('#m-yes').addEventListener('click', () => { closeModal(); onYes(); });
  });
}

/* ============ Navegación interna (botón "atrás" del celular y de la PC) ============ */
const pushHist = s => { try { history.pushState(s, ''); } catch (e) { } };
const replaceHist = s => { try { history.replaceState(s, ''); } catch (e) { } };

const normRoute = r => {
  r = r || {};
  const screen = ['login', 'register', 'ctx', 'app'].includes(r.screen) ? r.screen : 'login';
  return {
    screen,
    step: [1, 2, 3].includes(r.step) ? r.step : 1,
    page: APP_PAGES.includes(r.page) ? r.page : 'inicio'
  };
};
const sameRoute = (a, b) => a.screen === b.screen && a.step === b.step && a.page === b.page;

function renderRoute(r) {
  state.route = r;
  $('#login-screen').classList.toggle('hidden', r.screen !== 'login' && r.screen !== 'register');
  $('#register-form').classList.toggle('hidden', r.screen !== 'register');
  $('#login-form').classList.toggle('hidden', r.screen === 'register');
  $('#ctx-screen').classList.toggle('hidden', r.screen !== 'ctx');
  $('#app-screen').classList.toggle('hidden', r.screen !== 'app');

  if (r.screen === 'ctx') {
    if (state.ctx) {
      if (!state.curCol) state.curCol = state.ctx.col;
      if (!state.curCur) state.curCur = state.ctx.cur;
    }
    setStep(r.step);
    if (r.step === 1) renderColegios();
    else if (r.step === 2) renderCursos();
    else renderMaterias();
    $('#ctx-back-label').textContent = r.step === 1 ? 'Ingresar' : 'Volver';
  }

  if (r.screen === 'app') {
    if (!state.ctx) { showCtx(1); return; }
    $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + r.page));
    $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.page === r.page));
    $('#ctx-chip-text').textContent = `${state.ctx.col} · ${state.ctx.cur} · ${state.ctx.mat}`;
    $('#horario-sub').textContent = `${state.ctx.col} · ${state.ctx.cur} · ${state.ctx.mat}`;
    renderAll();
    if (window.renderExtraPage) window.renderExtraPage(r.page);
    setGreeting();
  }
}

function navigate(patch, replace = false) {
  const next = normRoute({ ...state.route, ...patch });
  if (sameRoute(next, state.route)) return;
  if (replace) {
    state.nav[state.navIndex] = next;
    replaceHist({ navIndex: state.navIndex });
  } else {
    state.nav = state.nav.slice(0, state.navIndex + 1);
    state.nav.push(next);
    state.navIndex = state.nav.length - 1;
    pushHist({ navIndex: state.navIndex });
  }
  renderRoute(next);
}

function seedNav(route) {
  const r = normRoute(route);
  const stack = [normRoute({ screen: 'login' })];
  if (r.screen === 'ctx') for (let i = 1; i <= r.step; i++) stack.push({ screen: 'ctx', step: i, page: 'inicio' });
  if (r.screen === 'app') {
    for (let i = 1; i <= 3; i++) stack.push({ screen: 'ctx', step: i, page: 'inicio' });
    stack.push(r);
  }
  state.nav = stack;
  state.navIndex = stack.length - 1;
  replaceHist({ navIndex: 0 });
  for (let i = 1; i < stack.length; i++) pushHist({ navIndex: i });
  renderRoute(r);
}

function resetNav(route) {
  state.nav = [normRoute(route)];
  state.navIndex = 0;
  replaceHist({ navIndex: 0 });
  pushHist({ navIndex: 0, guard: true }); // el "atrás" en el ingreso no sale de la app
  renderRoute(state.nav[0]);
}

const isModalOpen = () => !$('#modal-overlay').classList.contains('hidden');

function backAction(fromPop = false) {
  if (isModalOpen()) {
    closeModal();
    if (fromPop) pushHist({ navIndex: state.navIndex }); // el "atrás" cerró el modal: se conserva la posición
    return;
  }
  if (fromPop) {
    const idx = history.state && history.state.navIndex;
    if (typeof idx === 'number' && idx >= 0 && idx < state.nav.length) {
      state.navIndex = idx;
      renderRoute(state.nav[idx]);
      if (idx === 0) pushHist({ navIndex: 0, guard: true }); // se queda en el ingreso
    } else {
      replaceHist({ navIndex: state.navIndex });
      pushHist({ navIndex: state.navIndex, guard: true });
    }
    return;
  }
  if (state.navIndex > 0) history.back();
  else toast('Ya estás en el inicio', 'warn');
}

window.addEventListener('popstate', () => backAction(true));
$('#app-back').addEventListener('click', () => backAction(false));
$('#ctx-back').addEventListener('click', () => backAction(false));

/* ============ Login / Registro / Logout ============ */
function clearAuthErrors() { $('#login-error').textContent = ''; $('#register-error').textContent = ''; }
function authError(err) {
  const code = err && err.code;
  const msg = code === 'auth/invalid-email' ? 'El correo no es válido.'
    : code === 'auth/weak-password' ? 'La contraseña debe tener al menos 6 caracteres.'
    : code === 'auth/email-already-in-use' ? 'Ya existe una cuenta con ese correo.'
    : code === 'auth/wrong-password' || code === 'auth/invalid-credential' ? 'Correo o contraseña incorrectos.'
    : code === 'auth/user-not-found' ? 'No hay una cuenta con ese correo.'
    : (err && err.message) || 'No se pudo completar la operación.';
  $('#login-error').textContent = msg;
  $('#register-error').textContent = msg;
}
function busy(b) {
  ['#login-submit', '#register-submit', '#demo-login'].forEach(s => { const el = $(s); if (el) el.disabled = b; });
}
function updateDemoVisibility() {
  $('#demo-login').classList.toggle('hidden', Boolean(auth) || getUsers().length > 0);
}

async function loginLocal(email, pass) {
  const users = getUsers();
  const found = users.find(u => String(u.email).toLowerCase() === email.trim().toLowerCase());
  if (!found) {
    if (!users.length && email.trim().toLowerCase() === 'profe' && pass === '1234') return createDemoUser();
    throw new Error('Correo o contraseña incorrectos.');
  }
  if (await hashPass(pass, found.salt) !== found.hash) throw new Error('Correo o contraseña incorrectos.');
  return found;
}
async function createDemoUser() {
  const users = getUsers();
  const salt = randomSalt();
  const u = { id: 'u_profe', email: 'profe', nombre: 'Profesor', salt, hash: await hashPass('1234', salt), demo: true };
  const ix = users.findIndex(x => x.id === u.id || String(x.email).toLowerCase() === 'profe');
  if (ix >= 0) users[ix] = u; else users.push(u);
  saveUsers(users);
  await migrateLegacy(u.id);
  return u;
}
async function registerLocal(email, pass, nombre) {
  const users = getUsers();
  if (users.some(u => String(u.email).toLowerCase() === email.trim().toLowerCase())) throw new Error('Ya existe una cuenta con ese correo.');
  const salt = randomSalt();
  const u = { id: 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), email: email.trim(), nombre: nombre || email.split('@')[0], salt, hash: await hashPass(pass, salt) };
  users.push(u);
  saveUsers(users);
  await migrateLegacy(u.id);
  return u;
}

function updateUserUI() {
  const nombre = state.user ? (state.user.nombre || state.user.email || 'Profesor') : 'Profesor';
  $('#user-name').textContent = 'Prof. ' + nombre;
  $('#user-avatar').textContent = nombre.trim().charAt(0).toUpperCase();
}

async function onAuthenticated(user) {
  if (!auth) localStorage.setItem(LS_SESSION, JSON.stringify({ id: user.id, email: user.email, nombre: user.nombre }));
  state.user = user;
  updateUserUI();
  await loadAll();
  state.ctx = loadCtx();
  if (state.ctx && !ctxValido(state.ctx)) clearCtx();
  const route = state.ctx ? { screen: 'app', page: 'inicio' } : { screen: 'ctx', step: 1 };
  seedNav(route);
  updateDemoVisibility();
  clearAuthErrors();
}

async function doLogin(email, pass) {
  clearAuthErrors(); busy(true);
  try {
    const user = auth
      ? fbUser((await auth.signInWithEmailAndPassword(email.trim(), pass)).user)
      : await loginLocal(email, pass);
    await onAuthenticated(user);
  } catch (err) { authError(err); }
  finally { busy(false); }
}
async function doRegister(email, pass, nombre) {
  clearAuthErrors(); busy(true);
  try {
    if (pass.length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres.');
    if ($('#reg-pass2').value !== pass) throw new Error('Las contraseñas no coinciden.');
    let user;
    if (auth) {
      const cred = await auth.createUserWithEmailAndPassword(email.trim(), pass);
      if (nombre) { try { await cred.user.updateProfile({ displayName: nombre }); } catch (e) { } }
      user = fbUser(cred.user);
      await migrateLegacy(user.id);
    } else {
      user = await registerLocal(email, pass, nombre);
    }
    await onAuthenticated(user);
  } catch (err) { authError(err); }
  finally { busy(false); }
}

$('#login-form').addEventListener('submit', e => { e.preventDefault(); doLogin($('#login-user').value, $('#login-pass').value); });
$('#register-form').addEventListener('submit', e => { e.preventDefault(); doRegister($('#reg-user').value, $('#reg-pass').value, $('#reg-name').value.trim()); });
$('#show-register').addEventListener('click', () => { clearAuthErrors(); navigate({ screen: 'register' }); });
$('#show-login').addEventListener('click', () => { clearAuthErrors(); navigate({ screen: 'login' }); });
$('#demo-login').addEventListener('click', async () => {
  clearAuthErrors(); busy(true);
  try { await onAuthenticated(await createDemoUser()); } catch (err) { authError(err); }
  finally { busy(false); }
});

async function logout() {
  closeModal();
  if (auth) { try { await auth.signOut(); } catch (e) { } }
  if (state.user) clearCtx();
  localStorage.removeItem(LS_SESSION);
  state.user = null; state.data = null; state.ctx = null;
  state.curCol = null; state.curCur = null;
  updateUserUI();
  resetNav({ screen: 'login' });
  updateDemoVisibility();
  $('#login-user').value = ''; $('#login-pass').value = '';
  $('#reg-name').value = ''; $('#reg-user').value = ''; $('#reg-pass').value = ''; $('#reg-pass2').value = '';
  clearAuthErrors();
}
$('#btn-logout').addEventListener('click', logout);
$('#ctx-logout').addEventListener('click', logout);

/* ============ Flujo de contexto: colegio → curso → materia ============ */
function saveCtx() {
  if (!state.user) return;
  if (state.ctx) localStorage.setItem(ctxKey(state.user.id), JSON.stringify(state.ctx));
  else localStorage.removeItem(ctxKey(state.user.id));
}
function ctxValido(c) {
  if (!c || !state.data.colegios[c.col] || !state.data.colegios[c.col][c.cur]) return false;
  return materiasDe(c.col, c.cur).some(m => m.materia === c.mat);
}

function setStep(n) {
  [1, 2, 3].forEach(i => { $('#ctx-panel-' + i).classList.toggle('hidden', i !== n); $('#ctx-step-' + i).classList.toggle('active', i === n); $('#ctx-step-' + i).classList.toggle('done', i < n); });
}

function showCtx(step = 1) {
  if (state.ctx) {
    if (!state.curCol) state.curCol = state.ctx.col;
    if (!state.curCur) state.curCur = state.ctx.cur;
  }
  navigate({ screen: 'ctx', step });
}

$('#ctx-chip').addEventListener('click', () => showCtx(3));

function renderColegios() {
  const cols = Object.keys(state.data.colegios).sort();
  $('#ctx-colegios-list').innerHTML = cols.length ? cols.map(c => {
    const cursos = Object.keys(state.data.colegios[c]);
    const esc = c.replace(/'/g, "\\'");
    return `<div class="ctx-card" onclick="pickColegio('${esc}')">
      <div class="ctx-top">
        <div class="ctx-card-title">${escapeHtml(c)}</div>
        <div class="card-actions">
          <button class="action-btn edit" title="Editar nombre" onclick="event.stopPropagation();editColegio('${esc}')">✏️</button>
          <button class="action-btn delete" title="Eliminar colegio" onclick="event.stopPropagation();delColegio('${esc}')">🗑️</button>
        </div>
      </div>
      <div class="ctx-card-sub">${cursos.length} curso(s) cargado(s)</div>
    </div>`;
  }).join('') : '<p class="empty-msg">Todavía no hay colegios. Agregá el primero arriba.</p>';
}
window.pickColegio = function (col) {
  state.curCol = col;
  $('#ctx-col-title').textContent = col;
  navigate({ screen: 'ctx', step: 2 });
};
$('#ctx-back-2').addEventListener('click', () => navigate({ screen: 'ctx', step: 1 }));
$('#ctx-back-3').addEventListener('click', () => navigate({ screen: 'ctx', step: 2 }));

function addColegio() {
  const n = $('#ctx-add-col').value.trim();
  if (!n) { toast('Escribí el nombre del colegio', 'warn'); return; }
  if (!state.data.colegios[n]) { state.data.colegios[n] = {}; saveAll(); toast('Colegio agregado'); }
  $('#ctx-add-col').value = '';
  renderColegios();
}
$('#ctx-add-col-btn').addEventListener('click', addColegio);
$('#ctx-add-col').addEventListener('keydown', e => { if (e.key === 'Enter') addColegio(); });

function addCurso() {
  const n = $('#ctx-add-cur').value.trim();
  if (!n) { toast('Escribí el curso', 'warn'); return; }
  if (!state.data.colegios[state.curCol][n]) { state.data.colegios[state.curCol][n] = {}; saveAll(); toast('Curso agregado'); }
  $('#ctx-add-cur').value = '';
  renderCursos();
}
$('#ctx-add-cur-btn').addEventListener('click', addCurso);
$('#ctx-add-cur').addEventListener('keydown', e => { if (e.key === 'Enter') addCurso(); });

function renderCursos() {
  const cur = state.curCol;
  const cursos = Object.keys(state.data.colegios[cur] || {}).sort();
  $('#ctx-cursos-list').innerHTML = cursos.length ? cursos.map(c => {
    const mats = materiasDe(cur, c);
    const esc = c.replace(/'/g, "\\'");
    return `<div class="ctx-card" onclick="pickCurso('${esc}')">
      <div class="ctx-top">
        <div class="ctx-card-title">${escapeHtml(c)}</div>
        <div class="card-actions">
          <button class="action-btn edit" title="Editar nombre" onclick="event.stopPropagation();editCurso('${esc}')">✏️</button>
          <button class="action-btn clone" title="Editar horario" onclick="event.stopPropagation();scheduleModal('${esc}')">🕒</button>
          <button class="action-btn delete" title="Eliminar curso" onclick="event.stopPropagation();delCurso('${esc}')">🗑️</button>
        </div>
      </div>
      <div class="ctx-card-sub">${mats.length ? mats.length + ' materia(s) en el horario' : 'Sin horario cargado todavía'}</div>
    </div>`;
  }).join('') : '<p class="empty-msg">Ese colegio no tiene cursos. Agregá el primero arriba.</p>';
}
window.pickCurso = function (c) {
  state.curCur = c;
  $('#ctx-cur-title').textContent = `${state.curCol} · ${c}`;
  navigate({ screen: 'ctx', step: 3 });
};

function renderMaterias() {
  const mats = materiasDe(state.curCol, state.curCur);
  if (!mats.length) {
    $('#ctx-materias-list').innerHTML = '<p class="empty-msg">Todavía no cargaste materias para este curso. Cargá tu primera clase con el botón "Agregar clase al horario".</p>';
    return;
  }
  const tD = todayDia();
  $('#ctx-materias-list').innerHTML = mats.map(m => {
    const esc = m.materia.replace(/'/g, "\\'");
    return `
    <div class="ctx-card" onclick="pickMateria('${esc}')">
      <div class="ctx-top">
        <div class="ctx-card-title">${escapeHtml(m.materia)}${m.clases.some(c => c.dia === tD) ? '<span class="hoy-badge">Hoy</span>' : ''}</div>
        <div class="card-actions">
          <button class="action-btn edit" title="Renombrar materia" onclick="event.stopPropagation();editMateria('${esc}')">✏️</button>
          <button class="action-btn delete" title="Eliminar materia" onclick="event.stopPropagation();delMateria('${esc}')">🗑️</button>
        </div>
      </div>
      <div class="ctx-card-sub">${m.clases.length} clase(s) por semana</div>
      <div class="chip-row">${m.clases.map(c => `<span class="chip">${c.dia.slice(0, 3)} · ${c.hora || '—'}</span>`).join('')}</div>
    </div>`;
  }).join('');
}
window.pickMateria = function (mat) {
  state.ctx = { col: state.curCol, cur: state.curCur, mat };
  saveCtx();
  state.selectedISO = todayISO();
  enterApp();
  toast(`Materia seleccionada: ${mat}`);
};

function enterApp() {
  if (state.route.screen === 'app' && state.route.page === 'inicio') renderRoute(state.route);
  else navigate({ screen: 'app', page: 'inicio' });
}

/* ============ Navegación ============ */
$$('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => navigate({ screen: 'app', page: btn.dataset.page }));
});

function renderAll() {
  renderInicio(); renderCalendario(); renderHorario();
  renderTemas(); renderAnotaciones(); renderEventos(); renderAlumnos();
}

/* ============ Saludo y reloj ============ */
function setGreeting() {
  const h = new Date().getHours();
  $('#greeting-text').textContent = `${h >= 19 || h < 6 ? 'Buenas noches' : h >= 12 ? 'Buenas tardes' : 'Buenos días'}`;
  updateClock();
}
function updateClock() {
  const d = new Date();
  $('#header-date').textContent = `${fmtLargo(d)} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
setInterval(updateClock, 30000);

/* ============ Automatización: banner "Hoy tenés clase" ============ */
function buildHoyHTML(materiaSolo) {
  const h = horarioDe(state.ctx.col, state.ctx.cur);
  const celda = h[todayDia()];
  if (!celda || !celda.materia) return `<div><b>Hoy no tenés clase</b><div class="item-date">Podés usar el tiempo para preparar material.</div></div>`;
  if (materiaSolo) {
    return celda.materia === state.ctx.mat
      ? `<div><b>Hoy tenés: ${escapeHtml(celda.materia)}</b><div class="item-date">${todayDia()} · ${celda.hora || '—'} · ${escapeHtml(celda.aula || '')}</div></div>`
      : `<div><b>Hoy no tenés ${escapeHtml(state.ctx.mat)}</b><div class="item-date">Pero sí: ${escapeHtml(celda.materia)} (${celda.hora || '—'})</div></div>`;
  }
  return `<div><b>Hoy ${todayDia()} tenés clase:</b><div><span class="chip">${escapeHtml(celda.materia)}</span><span class="chip">${celda.hora || '—'}</span><span class="chip">${escapeHtml(celda.aula || '')}</span></div></div>`;
}

/* ============ INICIO ============ */
function promedio(a) {
  const cs = a.calificaciones.filter(c => c.materia === state.ctx.mat);
  if (!cs.length) return null;
  return parseFloat((cs.reduce((ac, c) => ac + c.valor, 0) / cs.length).toFixed(1));
}
function pctAsist(a) {
  const { p = 0, a: a2 = 0 } = a.asistencia || {};
  const t = p + a2;
  return t ? Math.round(p / t * 100) : null;
}

function renderInicio() {
  if (!state.ctx) return;
  $('#stat-temas').textContent = ctxTemas().length;
  const futuros = ctxEventos().filter(e => daysUntil(e.fecha) >= 0);
  $('#stat-eventos').textContent = futuros.length;
  const als = ctxAlumnos();
  $('#stat-alumnos').textContent = als.length;
  const asists = als.map(pctAsist).filter(x => x !== null);
  $('#stat-asist').textContent = asists.length ? Math.round(asists.reduce((a, b) => a + b, 0) / asists.length) + '%' : '—';

  $('#hoy-banner').innerHTML = buildHoyHTML(true);

  $('#home-eventos-list').innerHTML = futuros.sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 4).map(e => `
    <div class="item-row"><span class="dot sky"></span><div class="item-main">
      <div class="item-title">${escapeHtml(e.titulo)} <span class="pill pill-amber">${labelDias(e.fecha)}</span></div>
      <div class="item-date">${fmtD(e.fecha)}${e.hora ? ' · ' + escapeHtml(e.hora) : ''}</div>
    </div></div>`).join('') || '<p class="empty-msg">No hay eventos próximos.</p>';

  const alertas = als.map(a => ({ a, prom: promedio(a), att: pctAsist(a) }))
    .filter(x => (x.prom !== null && x.prom < 6) || (x.att !== null && x.att < 75));
  $('#home-alertas-list').innerHTML = alertas.length ? alertas.map(x => `
    <div class="item-row"><span class="dot red"></span><div class="item-main">
      <div class="item-title text-red">${escapeHtml(x.a.nombre)}</div>
      <div class="item-date">${x.prom !== null && x.prom < 6 ? `Promedio <b>${x.prom.toFixed(1)}</b> (requiere apoyo)` : ''}${x.att !== null && x.att < 75 ? `${x.prom < 6 ? ' · ' : ''}Asistencia al <b>${x.att}%</b>` : ''}</div>
    </div></div>`).join('') : '<p class="empty-msg" style="color:#15803d;">Sin alertas: ningún alumno en riesgo.</p>';

  $('#home-temas-list').innerHTML = ctxTemas().filter(t => deriveTema(t) === 'en-curso').map(t => `
    <div class="item-row"><span class="dot teal"></span><div class="item-main">
      <div class="item-title">${escapeHtml(t.titulo)}</div>
      <div class="progress-track"><div class="progress-fill" style="width:${calcProgress(t)}%"></div></div>
    </div></div>`).join('') || '<p class="empty-msg">No hay temas en curso.</p>';
}

function labelDias(iso) {
  const n = daysUntil(iso);
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  if (n > 0) return `En ${n} días`;
  return `Hace ${-n} días`;
}

/* ============ CALENDARIO ============ */
$('#cal-prev').addEventListener('click', () => { state.calMonth--; if (state.calMonth < 0) { state.calMonth = 11; state.calYear--; } renderCalendario(); });
$('#cal-next').addEventListener('click', () => { state.calMonth++; if (state.calMonth > 11) { state.calMonth = 0; state.calYear++; } renderCalendario(); });

function itemCounts(fechaISO) {
  const evs = ctxEventos().filter(e => e.fecha === fechaISO).length;
  const tms = ctxTemas().filter(t => fechaISO >= t.inicio && fechaISO <= t.fin);
  return { evs, tms, venc: tms.filter(t => deriveTema(t) === 'vencido').length, temas: tms };
}

function renderCalendario() {
  if (!state.ctx) return;
  const y = state.calYear, m = state.calMonth;
  $('#calendar-month-label').textContent = `${MESES[m]} ${y}`;
  const first = new Date(y, m, 1);
  const cells = [];
  const offset = first.getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const tISO = todayISO();
  for (let i = 0; i < offset; i++) {
    const d = new Date(y, m, -offset + i + 1);
    cells.push({ iso: isoOf(d), day: d.getDate(), other: true });
  }
  for (let i = 1; i <= daysInMonth; i++) {
    const d = new Date(y, m, i);
    cells.push({ iso: isoOf(d), day: i, other: false });
  }
  while (cells.length % 7) {
    const d = new Date(y, m, cells.length - offset + 1);
    cells.push({ iso: isoOf(d), day: d.getDate(), other: true });
  }
  $('#calendar-grid').innerHTML = cells.map(c => {
    const { evs, tms, venc } = itemCounts(c.iso);
    const dots = [];
    if (evs) dots.push('<span class="cal-dot sky"></span>');
    if (venc) dots.push('<span class="cal-dot red"></span>');
    if (tms.length) dots.push('<span class="cal-dot teal"></span>');
    const cls = ['cal-day', c.other ? 'other' : 'clickable', c.iso === tISO ? 'today' : '', c.iso === state.selectedISO ? 'selected' : ''].join(' ');
    return `<button class="${cls}" ${c.other ? '' : `data-iso="${c.iso}"`}>${c.day}${dots.length ? `<span class="cal-dots">${dots.join('')}</span>` : ''}</button>`;
  }).join('');
  $$('#calendar-grid .cal-day.clickable').forEach(b => b.addEventListener('click', () => {
    state.selectedISO = b.dataset.iso;
    renderCalendario();
  }));
  renderDayPanel();
}

function isoOf(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }

function renderDayPanel() {
  if (!state.selectedISO) return;
  const d = parseISO(state.selectedISO);
  $('#side-panel-title').textContent = `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
  const { temas } = itemCounts(state.selectedISO);
  const evsList = ctxEventos().filter(e => e.fecha === state.selectedISO);
  const h = horarioDe(state.ctx.col, state.ctx.cur);
  const celda = h[DIAS[d.getDay()]];
  let html = '';
  if (celda && celda.materia) html += `<div class="item-row"><span class="dot teal"></span><div class="item-main"><div class="item-title smalltext">Clase de <b>${escapeHtml(celda.materia)}</b></div><div class="item-date">${celda.hora || '—'} · ${escapeHtml(celda.aula || '')}</div></div></div>`;
  evsList.forEach(e => html += `<div class="item-row"><span class="dot sky"></span><div class="item-main"><div class="item-title smalltext">${escapeHtml(e.titulo)}</div><div class="item-date">${e.hora ? escapeHtml(e.hora) : 'Todo el día'}${e.mat ? ' · ' + escapeHtml(e.mat.slice(0, 26)) : ''}</div></div></div>`);
  temas.forEach(t => html += `<div class="item-row"><span class="dot ${deriveTema(t) === 'vencido' ? 'red' : 'teal'}"></span><div class="item-main"><div class="item-title smalltext">${escapeHtml(t.titulo)}</div><div class="progress-track"><div class="progress-fill" style="width:${calcProgress(t)}%"></div></div></div></div>`);
  $('#side-panel-content').innerHTML = html || '<p class="muted-center" style="margin-top:28px;">Día sin actividades registradas.</p>';
}

/* ============ HORARIO ============ */
function renderHorario() {
  if (!state.ctx) return;
  const h = horarioDe(state.ctx.col, state.ctx.cur);
  const tD = todayDia();
  $('#hoy-banner-horario').innerHTML = buildHoyHTML(false);
  $('#week-body').innerHTML = SEMA.map(d => {
    const e = h[d] || null;
    return `<tr class="${d === tD ? 'today' : ''}" onclick="abrirClase('${d}')">
      <td class="wk-dia">${d}${d === tD ? ' · hoy' : ''}</td>
      <td>${e ? `<span class="wk-titulo">${escapeHtml(e.materia)}</span>` : '<span class="wk-empty">— Sin clase —</span>'}</td>
      <td>${e ? escapeHtml(e.hora || '—') : ''}</td>
      <td>${e ? escapeHtml(e.aula || '—') : ''}</td>
      <td class="wk-edit">${e ? 'Editar' : 'Cargar'}</td>
    </tr>`;
  }).join('');
}
window.abrirClase = dia => openClaseModal(dia);

$('#btn-add-clase').addEventListener('click', () => openClaseModal(''));
$('#ctx-add-clase').addEventListener('click', () => openClaseModal(''));

function openClaseModal(dia, useCol, useCur, refetch) {
  const col = useCol || state.curCol || (state.ctx ? state.ctx.col : null);
  const curC = useCur || state.curCur || (state.ctx ? state.ctx.cur : null);
  if (!col || !curC) return;
  const h = horarioDe(col, curC);
  const cur = dia && h[dia] ? h[dia] : { materia: '', hora: '08:00', aula: '' };
  const opts = SEMA.map(d => `<option value="${d}" ${d === (dia || todayDia()) ? 'selected' : ''}>${d}</option>`).join('');
  openModal('Cargar clase en el horario', `
    <label>Día</label><select id="m-dia">${opts}</select>
    <label>Materia</label><input type="text" id="m-mat" placeholder="Ej: Programación" value="${escapeHtml(cur.materia)}">
    <label>Hora</label><input type="text" id="m-hora" placeholder="08:00" value="${escapeHtml(cur.hora)}">
    <label>Aula / Taller</label><input type="text" id="m-aula" placeholder="Aula 12" value="${escapeHtml(cur.aula)}">
    <p class="modal-hint">Dejá "Materia" vacío para eliminar la clase de ese día.</p>
    <button class="btn-primary" id="m-submit" style="margin-top:20px;">Guardar clase</button>`, () => {
    $('#m-submit').addEventListener('click', () => {
      const d = $('#m-dia').value;
      const mat = $('#m-mat').value.trim();
      const hh = horarioDe(col, curC);
      if (!hh[d]) hh[d] = {};
      if (mat) { hh[d].materia = mat; hh[d].hora = $('#m-hora').value.trim() || '08:00'; hh[d].aula = $('#m-aula').value.trim(); }
      else { hh[d].materia = ''; delete hh[d].materia; if (!Object.keys(hh[d]).length) delete hh[d]; }
      closeModal();
      saveAll();
      toast(mat ? 'Clase guardada' : 'Clase eliminada', mat ? 'ok' : 'warn');
      if (refetch) { scheduleModal(curC, col); return; }
      renderHorario();
      if (state.curCol && state.curCur) { renderMaterias(); renderCursos(); }
      if (!state.ctx) return;
      ensureCtxValido();
      renderInicio(); renderCalendario();
    });
  });
}

window.openClaseModal = openClaseModal;

/* ============ Gestión: colegios, cursos y materias ============ */
function repaintCtx() {
  renderColegios();
  if (state.curCol) renderCursos();
  if (state.curCol && state.curCur) renderMaterias();
}

window.editColegio = col => {
  openModal('Editar colegio', `
    <label>Nombre del colegio</label>
    <input type="text" id="m-nombre" value="${escapeHtml(col)}">
    <button class="btn-primary" id="m-submit" style="margin-top:20px;">Guardar</button>`, () => {
    $('#m-submit').addEventListener('click', () => {
      const nuevo = $('#m-nombre').value.trim();
      if (!nuevo) { toast('Escribí el nuevo nombre', 'warn'); return; }
      if (nuevo === col) { closeModal(); return; }
      if (state.data.colegios[nuevo]) { toast('Ya existe un colegio con ese nombre', 'warn'); return; }
      state.data.colegios[nuevo] = state.data.colegios[col];
      delete state.data.colegios[col];
      state.data.temas.forEach(x => { if (x.col === col) x.col = nuevo; });
      state.data.anotaciones.forEach(x => { if (x.col === col) x.col = nuevo; });
      state.data.eventos.forEach(x => { if (x.col === col) x.col = nuevo; });
      state.data.alumnos.forEach(x => { if (x.col === col) x.col = nuevo; });
      if (state.ctx && state.ctx.col === col) { state.ctx.col = nuevo; saveCtx(); }
      closeModal(); saveAll(); toast('Colegio renombrado'); repaintCtx();
    });
  });
};
window.delColegio = col => {
  confirmModal(`Se eliminará el colegio "${col}" con todos sus cursos, horarios, temas, anotaciones, eventos y alumnos. Esta acción no se puede deshacer. ¿Continuar?`, () => {
    delete state.data.colegios[col];
    state.data.temas = state.data.temas.filter(x => x.col !== col);
    state.data.anotaciones = state.data.anotaciones.filter(x => x.col !== col);
    state.data.eventos = state.data.eventos.filter(x => x.col !== col);
    state.data.alumnos = state.data.alumnos.filter(x => x.col !== col);
    if (state.ctx && state.ctx.col === col) clearCtx();
    saveAll(); toast('Colegio eliminado', 'warn'); repaintCtx();
  });
};

window.editCurso = c => {
  const col = state.curCol;
  openModal('Editar curso', `
    <label>Nombre del curso</label>
    <input type="text" id="m-nombre" value="${escapeHtml(c)}">
    <button class="btn-primary" id="m-submit" style="margin-top:20px;">Guardar</button>`, () => {
    $('#m-submit').addEventListener('click', () => {
      const nuevo = $('#m-nombre').value.trim();
      if (!nuevo) { toast('Escribí el nuevo nombre', 'warn'); return; }
      if (nuevo === c) { closeModal(); return; }
      if (state.data.colegios[col][nuevo]) { toast('Ya existe un curso con ese nombre', 'warn'); return; }
      state.data.colegios[col][nuevo] = state.data.colegios[col][c];
      delete state.data.colegios[col][c];
      state.data.temas.forEach(x => { if (x.col === col && x.cur === c) x.cur = nuevo; });
      state.data.anotaciones.forEach(x => { if (x.col === col && x.cur === c) x.cur = nuevo; });
      state.data.eventos.forEach(x => { if (x.col === col && x.cur === c) x.cur = nuevo; });
      state.data.alumnos.forEach(x => { if (x.col === col && x.cur === c) x.cur = nuevo; });
      if (state.ctx && state.ctx.col === col && state.ctx.cur === c) { state.ctx.cur = nuevo; saveCtx(); }
      closeModal(); saveAll(); toast('Curso renombrado'); repaintCtx();
    });
  });
};
window.delCurso = c => {
  const col = state.curCol;
  confirmModal(`Se eliminará el curso "${c}" con su horario y todos los temas, anotaciones, eventos y alumnos asociados. ¿Continuar?`, () => {
    delete state.data.colegios[col][c];
    state.data.temas = state.data.temas.filter(x => !(x.col === col && x.cur === c));
    state.data.anotaciones = state.data.anotaciones.filter(x => !(x.col === col && x.cur === c));
    state.data.eventos = state.data.eventos.filter(x => !(x.col === col && x.cur === c));
    state.data.alumnos = state.data.alumnos.filter(x => !(x.col === col && x.cur === c));
    if (state.ctx && state.ctx.col === col && state.ctx.cur === c) clearCtx();
    saveAll(); toast('Curso eliminado', 'warn'); repaintCtx();
  });
};

window.editMateria = mat => {
  const col = state.curCol, cur = state.curCur;
  openModal('Renombrar materia', `
    <label>Nombre de la materia</label>
    <input type="text" id="m-nombre" value="${escapeHtml(mat)}">
    <p class="modal-hint">El cambio se aplica a todas las clases del horario de ${escapeHtml(cur)} y a los datos relacionados.</p>
    <button class="btn-primary" id="m-submit" style="margin-top:20px;">Guardar</button>`, () => {
    $('#m-submit').addEventListener('click', () => {
      const nuevo = $('#m-nombre').value.trim();
      if (!nuevo) { toast('Escribí el nuevo nombre', 'warn'); return; }
      if (nuevo === mat) { closeModal(); return; }
      if (materiasDe(col, cur).some(m => m.materia === nuevo)) { toast('Ya existe una materia con ese nombre', 'warn'); return; }
      SEMA.forEach(d => { const e = horarioDe(col, cur)[d]; if (e && e.materia === mat) e.materia = nuevo; });
      state.data.temas.forEach(x => { if (x.col === col && x.cur === cur && x.mat === mat) x.mat = nuevo; });
      state.data.anotaciones.forEach(x => { if (x.col === col && x.cur === cur && x.mat === mat) x.mat = nuevo; });
      state.data.eventos.forEach(x => { if (x.col === col && x.cur === cur && x.mat === mat) x.mat = nuevo; });
      state.data.alumnos.forEach(x => { if (x.col === col && x.cur === cur && x.mat === mat) x.mat = nuevo; });
      state.data.alumnos.forEach(a => a.calificaciones.forEach(g => { if (g.materia === mat) g.materia = nuevo; }));
      if (state.ctx && state.ctx.col === col && state.ctx.cur === cur && state.ctx.mat === mat) { state.ctx.mat = nuevo; saveCtx(); }
      closeModal(); saveAll(); toast('Materia renombrada'); repaintCtx();
    });
  });
};
window.delMateria = mat => {
  const col = state.curCol, cur = state.curCur;
  confirmModal(`Se eliminará la materia "${mat}" del horario de ${cur}, con todos sus temas, anotaciones, eventos y alumnos asociados. ¿Continuar?`, () => {
    SEMA.forEach(d => { const e = horarioDe(col, cur)[d]; if (e && e.materia === mat) delete horarioDe(col, cur)[d]; });
    state.data.temas = state.data.temas.filter(x => !(x.col === col && x.cur === cur && x.mat === mat));
    state.data.anotaciones = state.data.anotaciones.filter(x => !(x.col === col && x.cur === cur && x.mat === mat));
    state.data.eventos = state.data.eventos.filter(x => !(x.col === col && x.cur === cur && x.mat === mat));
    state.data.alumnos = state.data.alumnos.filter(x => !(x.col === col && x.cur === cur && x.mat === mat));
    if (state.ctx && state.ctx.col === col && state.ctx.cur === cur && state.ctx.mat === mat) clearCtx();
    saveAll(); toast('Materia eliminada', 'warn'); repaintCtx();
  });
};

window.scheduleModal = (c, col) => {
  col = col || state.curCol;
  if (!c || !col) return;
  const cur = c;
  const h = horarioDe(col, cur);
  const esc = s => s.replace(/'/g, "\\'");
  const rows = SEMA.map(d => {
    const e = h[d];
    return `<tr><td class="wk-dia">${d}</td>
      <td>${e ? `<span class="wk-titulo">${escapeHtml(e.materia)}</span>` : '<span class="wk-empty">— Sin clase —</span>'}</td>
      <td>${e ? escapeHtml(e.hora || '—') : ''}</td>
      <td>${e ? escapeHtml(e.aula || '—') : ''}</td>
      <td class="wk-edit">${e
        ? `<button class="btn-ghost small" onclick="openClaseModal('${d}','${esc(col)}','${esc(cur)}','schedule')">Editar</button>`
        : `<button class="btn-ghost small" onclick="openClaseModal('${d}','${esc(col)}','${esc(cur)}','schedule')">Cargar</button>`}</td>
    </tr>`;
  }).join('');
  openModal(`Horario · ${col} · ${cur}`, `
    <table class="week-table">
      <thead><tr><th>Día</th><th>Materia</th><th>Hora</th><th>Aula</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="modal-hint">Editá cada clase por separado. Guardar un día con "Materia" vacía elimina esa clase.</p>`, null);
};

function ensureCtxValido() {
  if (!state.ctx || ctxValido(state.ctx)) return;
  toast('La materia actual ya no está en el horario. Elegí de nuevo.', 'warn');
  clearCtx();
  showCtx();
}
function clearCtx() { state.ctx = null; saveCtx(); }

/* ============ TEMAS (estado automático por fechas) ============ */
function deriveTema(t) {
  if (t.estado === 'completado') return 'completado';
  const hoy = todayISO();
  if (hoy > t.fin) return t.estado === 'en-curso' ? 'completado' : 'vencido';
  if (hoy >= t.inicio) return 'en-curso';
  return 'pendiente';
}
function calcProgress(t) {
  if (deriveTema(t) === 'completado' || deriveTema(t) === 'vencido') return 100;
  const s = parseISO(t.inicio), e = parseISO(t.fin);
  const h = startOfToday();
  if (h <= s) return 0;
  if (h >= e) return 95;
  return Math.round((h - s) / (e - s) * 100);
}

const TEMA_PILL = { pendiente: 'pill-sky', 'en-curso': 'pill-amber', completado: 'pill-green', vencido: 'pill-red' };
const TEMA_LABEL = { pendiente: 'Pendiente', 'en-curso': 'En curso', completado: 'Completado', vencido: 'Vencido' };
const TEMA_DOT = { pendiente: 'sky', 'en-curso': 'amber', completado: 'green', vencido: 'red' };

function renderTemas() {
  if (!state.ctx) return;
  const q = $('#temas-search').value.toLowerCase();
  const list = ctxTemas()
    .filter(t => state.temaFilter === 'todos' || deriveTema(t) === state.temaFilter)
    .filter(t => t.titulo.toLowerCase().includes(q))
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
  $('#temas-list').innerHTML = list.map(t => {
    const est = deriveTema(t);
    return `<div class="item-card"><div class="item-row">
      <span class="dot ${TEMA_DOT[est]}"></span>
      <div class="item-main">
        <div class="item-title">${escapeHtml(t.titulo)} <span class="pill ${TEMA_PILL[est]}">${TEMA_LABEL[est]}</span></div>
        <div class="item-date">${fmtD(t.inicio)} → ${fmtD(t.fin)}</div>
        <div class="progress-track"><div class="progress-fill" style="width:${calcProgress(t)}%"></div></div>
      </div>
      <div class="card-actions">
        ${est !== 'completado' ? `<button class="action-btn ok" title="Marcar completado" onclick="marcarTema(${t.id})">✓</button>` : ''}
        <button class="action-btn clone" title="Duplicar" onclick="cloneTema(${t.id})">📋</button>
        <button class="action-btn edit" title="Editar" onclick="editTema(${t.id})">✏️</button>
        <button class="action-btn delete" title="Eliminar" onclick="delTema(${t.id})">🗑️</button>
      </div>
    </div></div>`;
  }).join('') || '<p class="empty-msg">Sin resultados para este filtro.</p>';
}

window.marcarTema = id => { const t = state.data.temas.find(x => x.id === id); if (t) { t.estado = 'completado'; saveAll(); renderTemas(); renderInicio(); renderCalendario(); toast('Tema completado'); } };
window.cloneTema = id => {
  const t = state.data.temas.find(x => x.id === id);
  if (!t) return;
  state.data.temas.push({ ...t, id: nextId(state.data.temas), titulo: t.titulo + ' (copia)', estado: 'pendiente' });
  saveAll(); renderTemas(); renderInicio(); toast('Tema duplicado');
};
window.delTema = id => confirmModal('¿Eliminar este tema?', () => {
  state.data.temas = state.data.temas.filter(t => t.id !== id);
  saveAll(); renderTemas(); renderInicio(); renderCalendario(); toast('Tema eliminado', 'warn');
});
window.editTema = id => temaModal(id);
$('#btn-nuevo-tema').addEventListener('click', () => temaModal(null));

function temaModal(id) {
  const t = id ? state.data.temas.find(x => x.id === id) : null;
  const val = (k, d) => t ? t[k] : d;
  openModal(t ? 'Editar Tema' : 'Nuevo Tema', `
    <label>Título del tema</label><input type="text" id="m-titulo" value="${escapeHtml(val('titulo', ''))}" placeholder="Ej: Función lineal">
    <label>Materia (fija para este contexto)</label><input type="text" id="m-mat" value="${escapeHtml(state.ctx.mat)}" disabled>
    <label>Fecha de inicio</label><input type="date" id="m-inicio" value="${val('inicio', todayISO())}">
    <label>Fecha de fin</label><input type="date" id="m-fin" value="${val('fin', plusDays(14))}">
    <p class="modal-hint">El estado (pendiente, en curso, completado o vencido) se calcula automáticamente según estas fechas.</p>
    <button class="btn-primary" id="m-submit" style="margin-top:20px;">Guardar</button>`, () => {
    $('#m-submit').addEventListener('click', () => {
      const dat = { titulo: $('#m-titulo').value.trim(), inicio: $('#m-inicio').value, fin: $('#m-fin').value };
      if (!dat.titulo || !dat.inicio || !dat.fin) { toast('Completá todos los campos', 'warn'); return; }
      if (t) Object.assign(t, dat);
      else state.data.temas.push({ id: nextId(state.data.temas), col: state.ctx.col, cur: state.ctx.cur, mat: state.ctx.mat, estado: 'pendiente', ...dat });
      closeModal(); saveAll(); renderTemas(); renderInicio(); renderCalendario(); toast('Tema guardado');
    });
  });
}

/* ============ ANOTACIONES ============ */
const ANOT_TIPOS = ['general', 'recordatorio', 'alumno', 'material'];

function renderAnotaciones() {
  if (!state.ctx) return;
  const list = ctxAnots().filter(a => state.anotFilter === 'todas' || a.tipo === state.anotFilter).sort((a, b) => b.fecha.localeCompare(a.fecha));
  $('#anotaciones-list').innerHTML = list.map(a => `
    <div class="item-card"><div class="item-row">
      <span class="dot sky"></span>
      <div class="item-main">
        <div class="item-title">${escapeHtml(a.titulo)} <span class="pill pill-sky">${a.tipo}</span></div>
        <div class="item-date">${fmtD(a.fecha)}</div>
        ${a.contenido ? `<div class="item-note">${escapeHtml(a.contenido)}</div>` : ''}
      </div>
      <div class="card-actions">
        <button class="action-btn edit" title="Editar" onclick="editAnot(${a.id})">✏️</button>
        <button class="action-btn delete" title="Eliminar" onclick="delAnot(${a.id})">🗑️</button>
      </div>
    </div></div>`).join('') || '<p class="empty-msg">Sin anotaciones en este filtro.</p>';
}
window.editAnot = id => anotModal(id);
window.delAnot = id => confirmModal('¿Eliminar esta anotación?', () => {
  state.data.anotaciones = state.data.anotaciones.filter(x => x.id !== id);
  saveAll(); renderAnotaciones(); toast('Anotación eliminada', 'warn');
});
$('#btn-nueva-anotacion').addEventListener('click', () => anotModal(null));

function anotModal(id) {
  const a = id ? state.data.anotaciones.find(x => x.id === id) : null;
  const val = (k, d) => a ? a[k] : d;
  const tipos = ANOT_TIPOS.map(t => `<option value="${t}" ${val('tipo', 'general') === t ? 'selected' : ''}>${t[0].toUpperCase() + t.slice(1)}</option>`).join('');
  openModal(a ? 'Editar anotación' : 'Nueva anotación', `
    <label>Título</label><input type="text" id="m-titulo" value="${escapeHtml(val('titulo', ''))}" placeholder="Título corto">
    <label>Tipo</label><select id="m-tipo">${tipos}</select>
    <label>Fecha</label><input type="date" id="m-fecha" value="${val('fecha', todayISO())}">
    <label>Contenido</label><textarea id="m-contenido" placeholder="Detalle...">${escapeHtml(val('contenido', ''))}</textarea>
    <button class="btn-primary" id="m-submit" style="margin-top:20px;">Guardar</button>`, () => {
    $('#m-submit').addEventListener('click', () => {
      const dat = { titulo: $('#m-titulo').value.trim(), tipo: $('#m-tipo').value, fecha: $('#m-fecha').value, contenido: $('#m-contenido').value.trim() };
      if (!dat.titulo || !dat.fecha) { toast('Completá título y fecha', 'warn'); return; }
      if (a) Object.assign(a, dat);
      else state.data.anotaciones.push({ id: nextId(state.data.anotaciones), col: state.ctx.col, cur: state.ctx.cur, mat: state.ctx.mat, ...dat });
      closeModal(); saveAll(); renderAnotaciones(); toast('Anotación guardada');
    });
  });
}

/* ============ EVENTOS ============ */
const EV_TIPOS = ['entrega', 'reunion', 'evaluacion', 'acto', 'otro'];

function renderEventos() {
  if (!state.ctx) return;
  const all = ctxEventos().sort((a, b) => a.fecha.localeCompare(b.fecha));
  const prox = all.filter(e => daysUntil(e.fecha) >= 0);
  const pas = all.filter(e => daysUntil(e.fecha) < 0).reverse();
  const card = e => `<div class="item-card"><div class="item-row">
    <span class="dot ${daysUntil(e.fecha) >= 0 ? 'sky' : 'green'}"></span>
    <div class="item-main">
      <div class="item-title">${escapeHtml(e.titulo)} <span class="pill ${daysUntil(e.fecha) >= 0 ? 'pill-amber' : 'pill-gray'}">${labelDias(e.fecha)}</span> ${e.mat ? '' : '<span class="pill pill-teal">Todo el curso</span>'}</div>
      <div class="item-date">${fmtD(e.fecha)}${e.hora ? ' · ' + escapeHtml(e.hora) : ''} · ${e.tipo}</div>
      ${e.nota ? `<div class="item-note">${escapeHtml(e.nota)}</div>` : ''}
    </div>
    <div class="card-actions">
      <button class="action-btn edit" title="Editar" onclick="editEvento(${e.id})">✏️</button>
      <button class="action-btn delete" title="Eliminar" onclick="delEvento(${e.id})">🗑️</button>
    </div>
  </div></div>`;
  $('#eventos-proximos-list').innerHTML = prox.map(card).join('') || '<p class="empty-msg">No hay eventos próximos.</p>';
  $('#eventos-pasados-list').innerHTML = pas.map(card).join('') || '<p class="empty-msg">Nada para mostrar.</p>';
}
window.editEvento = id => eventoModal(id);
window.delEvento = id => confirmModal('¿Eliminar este evento?', () => {
  state.data.eventos = state.data.eventos.filter(e => e.id !== id);
  saveAll(); renderEventos(); renderInicio(); renderCalendario(); toast('Evento eliminado', 'warn');
});
$('#btn-nuevo-evento').addEventListener('click', () => eventoModal(null));

function eventoModal(id) {
  const e = id ? state.data.eventos.find(x => x.id === id) : null;
  const val = (k, d) => e ? e[k] : d;
  const tipos = EV_TIPOS.map(t => `<option value="${t}" ${val('tipo', 'otro') === t ? 'selected' : ''}>${t[0].toUpperCase() + t.slice(1)}</option>`).join('');
  openModal(e ? 'Editar evento' : 'Nuevo evento', `
    <label>Título</label><input type="text" id="m-titulo" value="${escapeHtml(val('titulo', ''))}" placeholder="Ej: Acto de la bandera">
    <label>Fecha</label><input type="date" id="m-fecha" value="${val('fecha', plusDays(7))}">
    <label>Hora (opcional)</label><input type="text" id="m-hora" value="${escapeHtml(val('hora', ''))}" placeholder="14:00">
    <label>Tipo</label><select id="m-tipo">${tipos}</select>
    <label>Nota (opcional)</label><input type="text" id="m-nota" value="${escapeHtml(val('nota', ''))}">
    <p class="modal-hint">El conteo de días (En X días / Hoy) se calcula automáticamente.</p>
    <button class="btn-primary" id="m-submit" style="margin-top:20px;">Guardar</button>`, () => {
    $('#m-submit').addEventListener('click', () => {
      const dat = { titulo: $('#m-titulo').value.trim(), fecha: $('#m-fecha').value, hora: $('#m-hora').value.trim(), tipo: $('#m-tipo').value, nota: $('#m-nota').value.trim() };
      if (!dat.titulo || !dat.fecha) { toast('Completá título y fecha', 'warn'); return; }
      if (e) Object.assign(e, dat);
      else state.data.eventos.push({ id: nextId(state.data.eventos), col: state.ctx.col, cur: state.ctx.cur, mat: state.ctx.mat, ...dat });
      closeModal(); saveAll(); renderEventos(); renderInicio(); renderCalendario(); toast('Evento guardado');
    });
  });
}

/* ============ ALUMNOS ============ */
function semaforo(p) {
  if (p === null) return null;
  if (p >= 7) return 'prom-verde';
  if (p >= 6) return 'prom-amarillo';
  return 'prom-rojo';
}

function renderAlumnos() {
  if (!state.ctx) return;
  const q = $('#alumnos-search').value.toLowerCase();
  const list = ctxAlumnos().filter(a => a.nombre.toLowerCase().includes(q));
  $('#alumnos-list').innerHTML = list.map(a => {
    const prom = promedio(a);
    const att = pctAsist(a) !== null ? pctAsist(a) : 100;
    const sem = semaforo(prom);
    const attCls = att >= 75 ? 'ok' : att >= 60 ? 'warn' : 'bad';
    return `<div class="alumno-card">
      <div class="alumno-top">
        <div class="alumno-name-row">${escapeHtml(a.nombre)} <span class="pill pill-teal">${escapeHtml(state.ctx.cur)}</span>${sem ? `<span class="pill ${sem}">Prom: ${prom.toFixed(1)}</span>` : '<span class="pill pill-gray">Sin notas</span>'}</div>
        <div class="card-actions">
          <button class="action-btn note" onclick="openNotaModal(${a.id})">+ Nota</button>
          <button class="action-btn edit" title="Editar" onclick="editAlumno(${a.id})">✏️</button>
          <button class="action-btn delete" title="Eliminar" onclick="delAlumno(${a.id})">🗑️</button>
        </div>
      </div>
      ${a.nota ? `<div class="item-note">${escapeHtml(a.nota)}</div>` : ''}
      <div class="grades-row">${a.calificaciones.map(g => `<span class="grade-pill">${escapeHtml(g.materia) === state.ctx.mat ? state.ctx.mat.slice(0, 18) : escapeHtml(g.materia).slice(0, 18)} <b>${g.valor}</b><button class="grade-del" title="Quitar nota" onclick="delGrade(${a.id},${g.id})">✕</button></span>`).join('')}</div>
      <div class="att-row">
        <span class="smalltext">Asistencia</span>
        <div class="att-bar"><div class="att-fill ${attCls}" style="width:${att}%"></div></div>
        <span class="att-pct ${attCls === 'ok' ? 'text-green' : 'text-amber'}">${att}%</span>
        <button class="action-btn att" onclick="markAtt(${a.id},'p')">✓ Presente</button>
        <button class="action-btn att" onclick="markAtt(${a.id},'a')">✗ Ausente</button>
      </div>
    </div>`;
  }).join('') || '<p class="empty-msg">Sin alumnos que coincidan.</p>';
}

window.markAtt = (id, tipo) => {
  const a = state.data.alumnos.find(x => x.id === id);
  if (!a) return;
  a.asistencia = a.asistencia || { p: 0, a: 0 };
  a.asistencia[tipo === 'p' ? 'p' : 'a']++;
  saveAll(); renderAlumnos(); renderInicio(); toast(tipo === 'p' ? 'Presente marcado' : 'Falta registrada');
};
window.delGrade = (aid, gid) => {
  const a = state.data.alumnos.find(x => x.id === aid);
  a.calificaciones = a.calificaciones.filter(g => g.id !== gid);
  saveAll(); renderAlumnos(); renderInicio(); toast('Nota quitada', 'warn');
};
window.openNotaModal = id => {
  const a = state.data.alumnos.find(x => x.id === id);
  openModal(`Nota · ${a.nombre}`, `
    <label>Materia</label><input type="text" id="m-mat" value="${escapeHtml(state.ctx.mat)}" disabled>
    <label>Nota (1 a 10)</label><input type="number" id="m-val" min="1" max="10" step="0.5" value="7">
    <button class="btn-primary" id="m-submit" style="margin-top:20px;">Guardar nota</button>`, () => {
    $('#m-submit').addEventListener('click', () => {
      const v = parseFloat($('#m-val').value);
      if (isNaN(v) || v < 1 || v > 10) { toast('Nota inválida', 'warn'); return; }
      a.calificaciones.push({ id: nextId(a.calificaciones), materia: state.ctx.mat, trimestre: '1er', valor: v });
      closeModal(); saveAll(); renderAlumnos(); renderInicio(); toast('Nota guardada');
    });
  });
};
window.editAlumno = id => alumnoModal(id);
window.delAlumno = id => confirmModal('¿Eliminar este alumno?', () => {
  state.data.alumnos = state.data.alumnos.filter(x => x.id !== id);
  saveAll(); renderAlumnos(); renderInicio(); toast('Alumno eliminado', 'warn');
});
$('#btn-agregar-alumno').addEventListener('click', () => alumnoModal(null));

function alumnoModal(id) {
  const a = id ? state.data.alumnos.find(x => x.id === id) : null;
  const val = (k, d) => a ? a[k] : d;
  openModal(a ? 'Editar alumno' : 'Nuevo alumno', `
    <label>Nombre y apellido</label><input type="text" id="m-nombre" value="${escapeHtml(val('nombre', ''))}" placeholder="Ej: Fernández, Sofía">
    <label>Curso</label><input type="text" id="m-cur" value="${escapeHtml(state.ctx.cur)}" disabled>
    <label>Observaciones (opcional)</label><input type="text" id="m-nota" value="${escapeHtml(val('nota', ''))}" placeholder="Fortalecer lectura...">
    <button class="btn-primary" id="m-submit" style="margin-top:20px;">Guardar</button>`, () => {
    $('#m-submit').addEventListener('click', () => {
      const nombre = $('#m-nombre').value.trim();
      if (!nombre) { toast('Ingresá el nombre', 'warn'); return; }
      if (a) { a.nombre = nombre; a.nota = $('#m-nota').value.trim(); }
      else state.data.alumnos.push({ id: nextId(state.data.alumnos), col: state.ctx.col, cur: state.ctx.cur, mat: state.ctx.mat, nombre, nota: $('#m-nota').value.trim(), calificaciones: [], asistencia: { p: 0, a: 0 } });
      closeModal(); saveAll(); renderAlumnos(); renderInicio(); toast(a ? 'Alumno actualizado' : 'Alumno agregado');
    });
  });
}

/* ============ Filtros y búsquedas ============ */
$('#temas-filters').addEventListener('click', e => {
  const b = e.target.closest('.filter-btn'); if (!b) return;
  state.temaFilter = b.dataset.filter;
  $$('#temas-filters .filter-btn').forEach(x => x.classList.toggle('active', x === b));
  renderTemas();
});
$('#anotaciones-filters').addEventListener('click', e => {
  const b = e.target.closest('.filter-btn'); if (!b) return;
  state.anotFilter = b.dataset.filter;
  $$('#anotaciones-filters .filter-btn').forEach(x => x.classList.toggle('active', x === b));
  renderAnotaciones();
});
$('#temas-search').addEventListener('input', renderTemas);
$('#alumnos-search').addEventListener('input', renderAlumnos);

/* ============ Exportaciones y respaldo ============ */
function download(name, content, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function csv(str) { return `"${String(str ?? '').replace(/"/g, '""')}"`; }

$('#btn-export-temas').addEventListener('click', () => {
  const rows = [['Título', 'Materia', 'Inicio', 'Fin', 'Estado automático', 'Progreso']];
  ctxTemas().forEach(t => rows.push([t.titulo, t.mat, fmtD(t.inicio), fmtD(t.fin), deriveTema(t), calcProgress(t) + '%']));
  download(`temas_${state.ctx.cur}.csv`, '\uFEFF' + rows.map(r => r.map(csv).join(';')).join('\r\n'), 'text/csv');
  toast('Temas exportados a CSV');
});
$('#btn-export-alumnos').addEventListener('click', () => {
  const rows = [['Alumno', 'Curso', 'Materia', 'Notas', 'Promedio', 'Asistencia', 'Observaciones']];
  ctxAlumnos().forEach(a => {
    const cs = a.calificaciones.filter(c => c.materia === state.ctx.mat);
    rows.push([a.nombre, state.ctx.cur, state.ctx.mat, cs.map(c => c.valor).join(' | '), promedio(a) ?? '—', (pctAsist(a) ?? 100) + '%', a.nota]);
  });
  download(`alumnos_${state.ctx.cur}.csv`, '\uFEFF' + rows.map(r => r.map(csv).join(';')).join('\r\n'), 'text/csv');
  toast('Alumnos exportados a CSV');
});

$('#btn-backup').addEventListener('click', () => {
  download(`backup_aulaorganizador_${todayISO()}.json`, JSON.stringify(state.data, null, 2), 'application/json');
  toast('Respaldo completo descargado');
});
$('#btn-restore').addEventListener('click', () => $('#import-file').click());
$('#import-file').addEventListener('change', e => {
  const f = e.target.files[0];
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const dat = JSON.parse(rd.result);
      if (!dat || !Array.isArray(dat.temas)) throw new Error('formato');
      state.data = dat;
      saveAll();
      if (state.ctx && !ctxValido(state.ctx)) clearCtx();
      if (!state.ctx) showCtx(1); else renderRoute(state.route);
      toast('Respaldo restaurado correctamente');
    } catch (err) { toast('Archivo de respaldo inválido', 'err'); }
    e.target.value = '';
  };
  rd.readAsText(f);
});

/* ============ Inicialización ============ */
(async function init() {
  replaceHist({ navIndex: 0 });
  pushHist({ navIndex: 0, guard: true });
  cloud = initCloud();
  auth = initAuthProvider();
  updateSyncUI();
  updateUserUI();
  updateDemoVisibility();

  if (auth) {
    auth.onAuthStateChanged(async u => {
      if (!u) return;
      const user = fbUser(u);
      if (state.user && state.user.id === user.id) return;
      await onAuthenticated(user);
    });
    renderRoute(state.route); // muestra el ingreso mientras Firebase resuelve la sesión
  } else {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(LS_SESSION)); } catch (e) { }
    const u = saved && getUsers().find(x => x.id === saved.id);
    if (u) await onAuthenticated(u);
    else renderRoute(state.route);
  }
})();