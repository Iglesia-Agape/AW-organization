(function () {
  var cfg = window.AW_CONFIG || {};
  var canciones = [], actual = null, semis = 0, tam = 17;
  var $ = function (id) { return document.getElementById(id); };
  function aviso(t) { $('aviso').textContent = t || ''; }
  function mostrar(id) { ['lista', 'ver'].forEach(function (s) { $(s).hidden = s !== id; }); if (id !== 'ver') parar(); window.scrollTo(0, 0); }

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
    history.pushState({ ver: true }, ''); mostrar('ver'); pintar();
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

  $('buscar').oninput = listar;
  $('volver').onclick = function () { history.state ? history.back() : mostrar('lista'); };
  window.addEventListener('popstate', function () { mostrar('lista'); });
  $('mas').onclick = function () { semis = (semis + 1) % 12; pintar(); };
  $('menos').onclick = function () { semis = (semis - 1) % 12; pintar(); };
  $('grande').onclick = function () { tam = Math.min(32, tam + 2); pintar(); };
  $('chica').onclick = function () { tam = Math.max(13, tam - 2); pintar(); };
  $('click').onclick = function () { reloj ? parar() : iniciar(); };

  (async function () {
    if (!cfg.url) return aviso('Las canciones estarán disponibles pronto.');
    aviso('Cargando…');
    try {
      var r = await fetch(cfg.url + '/rest/v1/canciones?select=*&order=titulo', { headers: { apikey: cfg.key } });
      if (!r.ok) throw new Error(r.status);
      canciones = await r.json();
      aviso(''); listar();
    } catch (e) { aviso('No se pudieron cargar las canciones. Intente más tarde.'); }
  })();
})();
