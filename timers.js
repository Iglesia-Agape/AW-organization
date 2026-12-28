// Timers de ProPresenter (el relay de la PC escribe en Firebase). Solo consulta mientras la sección está a la vista.
(function () {
  var DB = 'https://propresenter-viewer-default-rtdb.firebaseio.com';
  var SIN_SENAL = 6000; // ms sin cambios para considerar desconectado el relay
  var vista = document.querySelector('[data-vista="timers"]');
  var estado = document.getElementById('t-estado');
  var TIMERS = ['alabanza', 'predica'];
  var activo = false, reloj = null, vuelta = 0, ultimo = null, cambio = Date.now(), pantalla = null;
  function $(id) { return document.getElementById(id); }

  function poner(k, tiempo, texto, clase) {
    $('time-' + k).textContent = tiempo || '--:--:--';
    $('state-' + k).textContent = texto;
    $('card-' + k).className = 'timer ' + clase;
  }
  function avisar(t, ok) { if (estado.textContent !== t) estado.textContent = t; estado.className = ok ? 'ok' : 'error'; }
  function desconectado(mensaje, texto) {
    avisar(mensaje);
    TIMERS.forEach(function (k) { poner(k, null, texto, 'detenido'); });
  }
  function mostrar(data) {
    if (!data) return desconectado('Aún no hay datos. Verifique que el relay esté corriendo en la PC de ProPresenter.', 'Sin datos');
    if (data.updatedAt !== ultimo) { ultimo = data.updatedAt; cambio = Date.now(); }
    if (Date.now() - cambio > SIN_SENAL) return desconectado('El relay dejó de enviar datos. Revise la PC de ProPresenter.', 'Sin conexión');
    if (data.pp === false) return desconectado('ProPresenter no responde. Verifique que esté abierto y la red API activada.', 'Sin conexión');
    TIMERS.forEach(function (k) {
      var at = data.timers && data.timers[k];
      if (!at) return poner(k, null, 'UUID no encontrado', 'detenido');
      var tiempo = typeof at.time === 'string' ? at.time.trim() : '';
      var s = String(at.state || '').toLowerCase();
      var texto = s === 'overrunning' ? 'En sobretiempo' : s === 'running' ? 'En curso' : s === 'stopped' ? 'Detenido' : 'Sin datos';
      var clase = s === 'running' || s === 'overrunning' ? 'corriendo' : s === 'stopped' ? 'detenido' : '';
      poner(k, tiempo, texto, clase + (tiempo.charAt(0) === '-' ? ' negativo' : ''));
    });
    avisar('Conectado a ProPresenter', true);
  }
  async function consultar(n) {
    var corte = new AbortController(), limite = setTimeout(function () { corte.abort(); }, 5000);
    try {
      var r = await fetch(DB + '/timers.json', { cache: 'no-store', signal: corte.signal });
      if (!r.ok) throw new Error(r.status);
      var data = await r.json();
      if (n === vuelta) mostrar(data);
    } catch (e) {
      if (n === vuelta) desconectado('No se pudo conectar. Revise su internet.', 'Sin conexión');
    }
    clearTimeout(limite);
    if (n === vuelta) reloj = setTimeout(consultar, 1000, n);
  }
  // Evita que la pantalla se apague mientras se miran los timers
  async function despierta(si) {
    try {
      if (si && navigator.wakeLock && !pantalla) {
        pantalla = await navigator.wakeLock.request('screen');
        pantalla.addEventListener('release', function () { pantalla = null; });
        if (!activo) pantalla.release();
      } else if (!si && pantalla) pantalla.release();
    } catch (e) {}
  }
  function revisar() {
    var ver = !vista.hidden && !document.hidden;
    document.body.classList.toggle('en-timers', !vista.hidden);
    if (ver === activo) return;
    activo = ver; vuelta++; clearTimeout(reloj);
    despierta(ver);
    if (ver) consultar(vuelta);
  }
  window.addEventListener('hashchange', revisar);
  document.addEventListener('visibilitychange', revisar);
  revisar();
})();
