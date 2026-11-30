/* 4UT0-M4T1Z3R · mejoras: Tomar lista por fecha + Libro de temas.
   Se carga después de script.js y reutiliza sus helpers. */
(function () {
  'use strict';
  const ESTADOS = { p: 'Presente', a: 'Ausente', t: 'Tardanza', j: 'Justificada' };
  let fecha = todayISO();

  const key = () => `${state.ctx.col}|${state.ctx.cur}|${state.ctx.mat}|${fecha}`;
  const D = () => { state.data.lista = state.data.lista || {}; state.data.libro = state.data.libro || []; return state.data; };

  /* Recalcula los contadores p/a de cada alumno (los que ya usa el semáforo) */
  function recalc() {
    const pref = `${state.ctx.col}|${state.ctx.cur}|${state.ctx.mat}|`;
    const regs = Object.entries(D().lista).filter(([k]) => k.startsWith(pref)).map(([, v]) => v);
    ctxAlumnos().forEach(al => {
      al.base = al.base || { p: (al.asistencia || {}).p || 0, a: (al.asistencia || {}).a || 0 };
      let p = al.base.p, a = al.base.a;
      regs.forEach(r => { const e = r[al.id]; if (e === 'p' || e === 't') p++; else if (e === 'a') a++; });
      al.asistencia = { p, a };
    });
  }

  /* ---------- Tomar lista ---------- */
  function renderLista() {
    const box = $('#lista-body');
    if (!state.ctx) { box.innerHTML = '<p class="empty-msg">Elegí colegio, curso y materia.</p>'; return; }
    const reg = D().lista[key()] || {};
    const als = ctxAlumnos();
    box.innerHTML = als.map(al => `
      <div class="item-row"><div class="item-main"><div class="item-title">${escapeHtml(al.nombre)}</div></div>
        <div class="card-actions">${Object.entries(ESTADOS).map(([k, t]) =>
          `<button class="action-btn ${reg[al.id] === k ? 'edit' : 'att'}" data-al="${al.id}" data-e="${k}">${t}</button>`).join('')}</div>
      </div>`).join('') || '<p class="empty-msg">No hay alumnos en esta materia.</p>';
  }

  /* ---------- Libro de temas ---------- */
  function renderLibro() {
    const box = $('#libro-body');
    if (!state.ctx) { box.innerHTML = ''; return; }
    const c = state.ctx;
    const items = D().libro.filter(x => x.col === c.col && x.cur === c.cur && x.mat === c.mat).sort((a, b) => b.fecha.localeCompare(a.fecha));
    box.innerHTML = items.map(x => `
      <div class="item-row"><div class="item-main"><div class="item-title">${fmtD(x.fecha)}</div>
        <div class="item-note">${escapeHtml(x.contenido)}</div></div>
        <button class="action-btn delete" data-del="${x.id}">🗑️</button></div>`).join('') || '<p class="empty-msg">Todavía no hay clases registradas.</p>';
  }

  function libroModal() {
    openModal('Registrar clase', `
      <label>Fecha</label><input type="date" id="m-f" value="${fecha}">
      <label>Contenido dado / actividades</label><input type="text" id="m-c" placeholder="Ej: Flexbox, ejercicios 1 a 4">
      <button class="btn-primary" id="m-submit" style="margin-top:20px;">Guardar</button>`, () => {
      $('#m-submit').addEventListener('click', () => {
        const contenido = $('#m-c').value.trim();
        if (!contenido) { toast('Escribí qué se dio en la clase', 'warn'); return; }
        const c = state.ctx;
        D().libro.push({ id: nextId(D().libro), col: c.col, cur: c.cur, mat: c.mat, fecha: $('#m-f').value || fecha, contenido });
        closeModal(); saveAll(); renderLibro(); toast('Clase registrada');
      });
    });
  }

  /* ---------- Montaje en la interfaz ---------- */
  function mount() {
    const nav = $('.app-nav'), main = $('.app-main');
    [['lista', 'Asistencia'], ['libro', 'Libro de temas']].forEach(([id, txt]) => {
      const b = document.createElement('button');
      b.className = 'nav-btn'; b.dataset.page = id; b.textContent = txt;
      b.addEventListener('click', () => navigate({ screen: 'app', page: id }));
      nav.appendChild(b);
    });
    main.insertAdjacentHTML('beforeend', `
      <section id="page-lista" class="page">
        <div class="page-header-row"><div><h2 class="page-title gradient-text">Tomar lista</h2>
          <p class="page-subtext">Asistencia por fecha. Alimenta el porcentaje y las alertas.</p></div>
          <input type="date" id="lista-fecha" class="search-input glass-panel" value="${fecha}" style="max-width:180px"></div>
        <div class="panel glass-panel full-width"><div id="lista-body" class="list-gap-lg"></div></div>
      </section>
      <section id="page-libro" class="page">
        <div class="page-header-row"><div><h2 class="page-title gradient-text">Libro de temas</h2>
          <p class="page-subtext">Registro diario de lo trabajado en cada clase</p></div>
          <button class="btn-primary small" id="btn-libro-nuevo">+ Registrar clase</button></div>
        <div class="panel glass-panel full-width"><div id="libro-body" class="list-gap-lg"></div></div>
      </section>`);

    $('#lista-fecha').addEventListener('change', e => { fecha = e.target.value || todayISO(); renderLista(); });
    $('#lista-body').addEventListener('click', e => {
      const b = e.target.closest('[data-al]'); if (!b) return;
      const k = key(), reg = (D().lista[k] = D().lista[k] || {});
      const id = +b.dataset.al;
      if (reg[id] === b.dataset.e) delete reg[id]; else reg[id] = b.dataset.e;   // tocar de nuevo = quitar
      recalc(); saveAll(); renderLista(); renderAlumnos(); renderInicio();
    });
    $('#btn-libro-nuevo').addEventListener('click', libroModal);
    $('#libro-body').addEventListener('click', e => {
      const b = e.target.closest('[data-del]'); if (!b) return;
      confirmModal('¿Eliminar este registro?', () => { D().libro = D().libro.filter(x => x.id !== +b.dataset.del); saveAll(); renderLibro(); });
    });
  }

  window.renderExtraPage = id => {
    if (id === 'lista') renderLista();
    if (id === 'libro') renderLibro();
  };

  mount(); // el script va con defer: el DOM ya está listo

  /* Celular y tablet: el menú se desplaza de costado y queda fijo arriba.
     Al tocar una pestaña la centramos y, si la página venía bajada, volvemos al comienzo. */
  $('.app-nav').addEventListener('click', e => {
    const b = e.target.closest('.nav-btn'); if (!b) return;
    b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    if (!matchMedia('(max-width: 900px)').matches) return;
    const h = $('.app-header'), top = h.offsetTop + h.offsetHeight;
    if (window.scrollY > top) window.scrollTo(0, top);
  });
})();