(function () {
  var cfg = window.AW_CONFIG || {}, sesion = null, editor = false;
  var canciones = [], actual = null, semis = 0, tam = 17;
  var $ = function (id) { return document.getElementById(id); };
  function aviso(t) { $('aviso').textContent = t || ''; if (t) window.scrollTo(0, 0); }
  function guardar(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function mostrar(id) { ['entrar', 'lista', 'ver', 'editor'].forEach(function (s) { $(s).hidden = s !== id; }); if (id !== 'ver') parar(); window.scrollTo(0, 0); }

  /* ---------- Supabase ---------- */
  async function auth(tipo, cuerpo) {
    var r = await fetch(cfg.url + '/auth/v1/token?grant_type=' + tipo, { method: 'POST', headers: { apikey: cfg.key, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
    var j = await r.json();
    if (!r.ok) { var e = new Error(j.msg || j.error_description || 'No se pudo entrar'); e.status = r.status; throw e; }
    sesion = j; guardar('aw-sesion', j.refresh_token);
  }
  async function api(ruta, op, reintento) {
    op = op || {};
    var r = await fetch(cfg.url + '/rest/v1/' + ruta, { method: op.method, body: op.body, headers: { apikey: cfg.key, Authorization: 'Bearer ' + sesion.access_token, 'Content-Type': 'application/json', Prefer: 'return=representation' } });
    if (r.status === 401 && !reintento) { await auth('refresh_token', { refresh_token: sesion.refresh_token }); return api(ruta, op, true); }
    var t = await r.text(), j = t ? JSON.parse(t) : null;
    if (!r.ok) throw new Error((j && j.message) || 'Error ' + r.status);
    return j;
  }
  async function abrirSesion() {
    editor = (await api('editores?select=email')).length > 0;
    if (!editor && !(await api('lectores?select=email')).length) { cerrar(); return aviso('Este usuario no tiene acceso.'); }
    $('nueva').hidden = $('editar').hidden = !editor;
    canciones = await api('canciones?select=*&order=titulo');
    aviso(''); mostrar('lista'); listar();
  }
  function cerrar() { sesion = null; guardar('aw-sesion', null); canciones = []; $('items').textContent = ''; mostrar('entrar'); }

  /* ---------- Acordes ---------- */
  var SOST = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var BEM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  var ACORDE = /^[A-G][#b]?(?:maj|min|dim|aug|sus|add|m|M|\+|°|ø|#|b|\d|\(|\))*(?:\/[A-G][#b]?)?$/;
  var SECCION = /^\s*\[?\s*((?:intro|verso|estrofa|pre[- ]?coro|coro|puente|interludio|instrumental|solo|tag|final|outro|verse|pre[- ]?chorus|chorus|bridge|ending)(?:\s*\d+)?(?:\s*[x×]\s*\d+)?)\s*\]?\s*:?\s*$/i;
  function nota(n, pasos, bemoles) {
    var i = SOST.indexOf(n); if (i < 0) i = BEM.indexOf(n);
    if (i < 0) return n;
    return (bemoles ? BEM : SOST)[(i + pasos + 120) % 12];
  }
  function transportar(a, pasos, bemoles) {
    if (!pasos) return a;
    return a.replace(/(^|\/|\()([A-G][#b]?)/g, function (_, p, n) { return p + nota(n, pasos, bemoles); });
  }
  function usaBemoles(tono) {
    var m = /^([A-G][#b]?)(m?)/.exec(tono || '');
    if (!m) return false;
    var n = nota(m[1], semis, true);
    return (m[2] ? ['C', 'D', 'F', 'G', 'Bb', 'Eb'] : ['F', 'Bb', 'Eb', 'Ab', 'Db']).indexOf(n) >= 0;
  }
  function esLineaDeAcordes(l) {
    var p = l.trim().split(/\s+/).filter(function (x) { return !/^(\|+|-|–|\/+|:?\|\|:?|%|\(?[x×]\d+\)?)$/.test(x); });
    return p.length > 0 && p.every(function (x) { return ACORDE.test(x); });
  }
  // Convierte "acordes encima de la letra" a [acorde] dentro de la letra
  function unir(acordes, letra) {
    var re = /\S+/g, m, out = '', ult = 0;
    while ((m = re.exec(acordes))) {
      while (letra.length < m.index) letra += ' ';
      out += letra.slice(ult, m.index) + '[' + m[0] + ']'; ult = m.index;
    }
    return out + letra.slice(ult);
  }
  function analizar(texto) {
    var l = texto.replace(/\r/g, '').split('\n'), out = [];
    for (var i = 0; i < l.length; i++) {
      var s = l[i], d = /^\s*\{\s*([a-z_]+)\s*:?\s*(.*?)\s*\}\s*$/i.exec(s), sec = SECCION.exec(s);
      if (d) {
        var k = d[1].toLowerCase();
        if (/^(c|comment|ci|cb)$/.test(k)) out.push({ sec: d[2] });
        else if (/^(soc|start_of_chorus)$/.test(k)) out.push({ sec: d[2] || 'Coro' });
        else if (/^(sov|start_of_verse)$/.test(k)) out.push({ sec: d[2] || 'Verso' });
        else if (/^(sob|start_of_bridge)$/.test(k)) out.push({ sec: d[2] || 'Puente' });
      } else if (sec) out.push({ sec: sec[1] });
      else if (s.indexOf('[') < 0 && esLineaDeAcordes(s)) {
        var sig = l[i + 1];
        if (sig !== undefined && sig.trim() && sig.indexOf('[') < 0 && sig[0] !== '{' && !esLineaDeAcordes(sig) && !SECCION.test(sig)) { out.push({ linea: unir(s, sig) }); i++; }
        else out.push({ linea: s.trim().split(/\s+/).map(function (x) { return '[' + x + ']'; }).join(' ') });
      } else out.push({ linea: s });
    }
    return out;
  }
  function el(tag, clase, texto) { var n = document.createElement(tag); if (clase) n.className = clase; if (texto) n.textContent = texto; return n; }
  function pintar() {
    var bem = usaBemoles(actual.tono), caja = $('letra');
    caja.textContent = ''; caja.style.fontSize = tam + 'px';
    analizar(actual.contenido).forEach(function (b) {
      if (b.sec !== undefined) { var w = el('div'); w.appendChild(el('span', 'seccion', b.sec)); return caja.appendChild(w); }
      var fila = el('div', 'linea'), partes = b.linea.split(/\[([^\]]*)\]/), conAcordes = partes.length > 1;
      for (var i = -1; i < partes.length; i += 2) {
        var ac = i < 0 ? '' : partes[i], txt = partes[i + 1] || '';
        if (i < 0 && !txt) continue;
        var par = el('span', 'par');
        if (conAcordes) par.appendChild(el('span', 'ac', ac && transportar(ac, semis, bem)));
        par.appendChild(el('span', '', txt));
        fila.appendChild(par);
      }
      caja.appendChild(fila);
    });
    $('v-tono').textContent = 'Tono: ' + (actual.tono ? transportar(actual.tono, semis, bem) : (semis > 0 ? '+' + semis : semis));
  }

  /* ---------- Lista y vista ---------- */
  function plano(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function listar() {
    var q = plano($('buscar').value.trim()), caja = $('items');
    caja.textContent = '';
    canciones.filter(function (c) { return plano(c.titulo + ' ' + c.artista).indexOf(q) >= 0; }).forEach(function (c) {
      var b = el('button', 'item', c.titulo + (c.artista ? ' · ' + c.artista : '') + (c.tono ? ' (' + c.tono + ')' : ''));
      b.onclick = function () { abrir(c); };
      caja.appendChild(b);
    });
    if (!caja.children.length) caja.textContent = 'No hay canciones que mostrar.';
  }
  function abrir(c) {
    actual = c; semis = 0;
    $('v-titulo').textContent = c.titulo; $('v-artista').textContent = c.artista;
    $('v-bpm').textContent = c.bpm + ' BPM · ' + c.compas + ' pulsos';
    mostrar('ver'); pintar();
  }

  /* ---------- Click (metrónomo) ---------- */
  var audio = null, reloj = null, proximo = 0, pulso = 0, pantalla = null, sonando = [];
  function programar() {
    while (proximo < audio.currentTime + 0.12) {
      var o = audio.createOscillator(), g = audio.createGain(), v = Number($('volumen').value);
      o.frequency.value = pulso === 0 ? 1600 : 1000;
      g.gain.setValueAtTime(v, proximo);
      g.gain.exponentialRampToValueAtTime(0.001, proximo + 0.05);
      o.connect(g);
      if (audio.createStereoPanner) { var p = audio.createStereoPanner(); p.pan.value = Number($('salida').value); g.connect(p); p.connect(audio.destination); }
      else g.connect(audio.destination);
      o.start(proximo); o.stop(proximo + 0.06);
      (function (uno) {
        setTimeout(function () { if (!reloj) return; $('pulso').style.background = uno ? '#ff6363' : '#000'; setTimeout(function () { $('pulso').style.background = ''; }, 80); }, Math.max(0, (proximo - audio.currentTime) * 1000));
      })(pulso === 0);
      sonando.push(o); if (sonando.length > 4) sonando.shift();
      proximo += 60 / actual.bpm; pulso = (pulso + 1) % actual.compas;
    }
  }
  async function iniciar() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    pulso = 0; proximo = audio.currentTime + 0.05;
    reloj = setInterval(programar, 25); programar();
    $('click').textContent = '■ Detener';
    try { pantalla = await navigator.wakeLock.request('screen'); } catch (e) {}
  }
  function parar() {
    if (!reloj) return;
    clearInterval(reloj); reloj = null;
    sonando.forEach(function (o) { try { o.stop(); } catch (e) {} }); sonando = [];
    $('click').textContent = '▶ Click';
    if (pantalla) { pantalla.release().catch(function () {}); pantalla = null; }
  }

  /* ---------- Editor ---------- */
  var editando = null;
  function formulario(c) {
    editando = c;
    ['titulo', 'artista', 'tono', 'contenido'].forEach(function (k) { $('e-' + k).value = c ? c[k] : ''; });
    $('e-bpm').value = c ? c.bpm : 72; $('e-compas').value = c ? c.compas : 4;
    $('e-archivo').value = ''; $('borrar').hidden = !c;
    mostrar('editor');
  }
  $('e-archivo').onchange = async function () {
    if (!this.files[0]) return;
    var t = await this.files[0].text();
    function dato(re) { var m = re.exec(t); return m ? m[1].trim() : ''; }
    $('e-titulo').value = dato(/\{(?:title|t):([^}]*)\}/i) || this.files[0].name.replace(/\.[^.]+$/, '');
    $('e-artista').value = dato(/\{(?:artist|subtitle|st):([^}]*)\}/i);
    $('e-tono').value = dato(/\{key:([^}]*)\}/i);
    $('e-bpm').value = parseInt(dato(/\{tempo:([^}]*)\}/i), 10) || 72;
    $('e-compas').value = parseInt(dato(/\{time:([^}]*)\}/i), 10) || 4;
    $('e-contenido').value = t;
  };
  $('editor').onsubmit = async function (ev) {
    ev.preventDefault();
    var fila = { titulo: $('e-titulo').value.trim(), artista: $('e-artista').value.trim(), tono: $('e-tono').value.trim(), bpm: Number($('e-bpm').value), compas: Number($('e-compas').value), contenido: $('e-contenido').value };
    try {
      var r = await api('canciones' + (editando ? '?id=eq.' + editando.id : ''), { method: editando ? 'PATCH' : 'POST', body: JSON.stringify(fila) });
      if (!r.length) throw new Error('No se guardó: sin permiso o la canción ya no existe.');
      canciones = canciones.filter(function (c) { return c.id !== r[0].id; }).concat(r[0]).sort(function (a, b) { return a.titulo.localeCompare(b.titulo, 'es'); });
      aviso('Guardada.'); listar(); abrir(r[0]);
    } catch (e) { aviso(e.message); }
  };
  $('borrar').onclick = async function () {
    if (!confirm('¿Borrar "' + editando.titulo + '"?')) return;
    try {
      await api('canciones?id=eq.' + editando.id, { method: 'DELETE' });
      canciones = canciones.filter(function (c) { return c.id !== editando.id; });
      aviso('Borrada.'); mostrar('lista'); listar();
    } catch (e) { aviso(e.message); }
  };

  $('entrar').onsubmit = async function (ev) {
    ev.preventDefault();
    try { await auth('password', { email: $('email').value, password: $('clave').value }); $('clave').value = ''; await abrirSesion(); }
    catch (e) { aviso(e.message); }
  };
  $('salir').onclick = function () { aviso(''); cerrar(); };
  $('buscar').oninput = listar;
  $('nueva').onclick = function () { aviso(''); formulario(null); };
  $('editar').onclick = function () { aviso(''); formulario(actual); };
  $('cancelar').onclick = function () { editando ? abrir(editando) : mostrar('lista'); };
  $('volver').onclick = function () { aviso(''); mostrar('lista'); };
  $('mas').onclick = function () { semis = (semis + 1) % 12; pintar(); };
  $('menos').onclick = function () { semis = (semis - 1) % 12; pintar(); };
  $('grande').onclick = function () { tam = Math.min(32, tam + 2); pintar(); };
  $('chica').onclick = function () { tam = Math.max(13, tam - 2); pintar(); };
  $('click').onclick = function () { reloj ? parar() : iniciar(); };

  (async function () {
    if (!cfg.url) return aviso('Falta configurar Supabase en config.js.');
    var t = leer('aw-sesion');
    if (!t) return mostrar('entrar');
    try { await auth('refresh_token', { refresh_token: t }); await abrirSesion(); }
    catch (e) { mostrar('entrar'); if (!e.status) aviso('Sin conexión. Intente de nuevo.'); }
  })();
})();
