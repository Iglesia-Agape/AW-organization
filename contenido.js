// Baterías, volúmenes y presets editables. Lo usan la página principal (para mostrar) y el panel (vista previa).
(function () {
  var TITULO = 'font-family:Anton,sans-serif;';
  function el(tag, texto, estilo) {
    var n = document.createElement(tag);
    if (texto) n.textContent = texto;
    if (estilo) n.style.cssText = estilo;
    return n;
  }
  function color(c, defecto) { return /^#[0-9a-f]{6}$/i.test(c) ? c : defecto; }

  // Texto sencillo: "# Título", "- viñeta", "1. número", **negrita**, línea en blanco = párrafo aparte,
  // y dos espacios al inicio continúan la línea anterior.
  function renglon(destino, t) {
    t.split('**').forEach(function (parte, i) {
      if (parte) destino.appendChild(i % 2 ? el('strong', parte) : document.createTextNode(parte));
    });
  }
  function texto(caja, t) {
    var lista = null, item = null;
    String(t || '').split('\n').forEach(function (l) {
      var m;
      if (!l.trim()) { lista = item = null; return; }
      if (item && /^\s{2,}/.test(l)) { item.appendChild(el('br')); renglon(item, l.trim()); return; }
      if ((m = /^#\s+(.*)/.exec(l))) { lista = item = null; var h = el('h3', '', 'margin:12px 0 8px'); renglon(h, m[1]); caja.appendChild(h); return; }
      if ((m = /^(-|\d+\.)\s+(.*)/.exec(l.trim()))) {
        var tag = m[1] === '-' ? 'UL' : 'OL';
        if (!lista || lista.tagName !== tag) {
          lista = el(tag, '', 'margin:0 0 12px;padding-left:18px');
          if (tag === 'OL') lista.start = parseInt(m[1], 10);
          caja.appendChild(lista);
        }
        item = el('li', '', 'margin-bottom:6px'); renglon(item, m[2]); lista.appendChild(item); return;
      }
      lista = null; item = el('p', '', 'margin:0 0 10px'); renglon(item, l.trim()); caja.appendChild(item);
    });
  }

  function baterias(caja, d) {
    var rejilla = el('div', '', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(46%,300px),1fr));gap:12px');
    (d.personas || []).forEach(function (p) {
      var t = el('div', '', 'border:2px solid #000;border-radius:24px;padding:16px;overflow-wrap:anywhere;background:' + color(p.color, '#ffffff'));
      t.append(el('div', p.nombre, 'font-size:20px;font-weight:700'), el('div', p.baterias, TITULO + 'font-size:clamp(40px,12vw,72px)'));
      rejilla.appendChild(t);
    });
    caja.appendChild(rejilla);
    var r = d.repuesto || {};
    if (!r.titulo && !r.texto && !r.codigos) return;
    var t = el('div', '', 'margin-top:16px;background:#4da2ff;border:2px solid #000;border-radius:28px;padding:20px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px');
    var izq = el('div');
    izq.append(el('h3', r.titulo, 'margin:0 0 8px;font-size:28px'), el('p', r.texto, 'margin:0;font-size:18px'));
    t.append(izq, el('span', r.codigos, TITULO + 'font-size:clamp(36px,11vw,56px)'));
    caja.appendChild(t);
  }

  function volumenes(caja, filas) {
    var rejilla = el('div', '', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(46%,260px),1fr));gap:12px');
    filas.forEach(function (v) {
      var m = /^\s*(\d+)\s*%?\s*$/.exec(v.valor || ''), p = m ? Math.min(100, Number(m[1])) : null;
      var t = el('div', '', 'background:#fff;border:2px ' + (m ? 'solid' : 'dashed') + ' #000;border-radius:24px;padding:16px 10px;text-align:center;overflow-wrap:anywhere');
      t.innerHTML = '<svg width="72" height="72" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="46"></circle>' + (m ? '<line x1="48" y1="10" x2="48" y2="40" stroke="#fff" stroke-width="8"></line>' : '') + '</svg>';
      t.querySelector('circle').setAttribute('fill', m ? '#1d1d1b' : '#dddddd');
      if (m) t.querySelector('line').setAttribute('transform', 'rotate(' + (p - 50) * 2.7 + ' 48 48)');
      t.append(el('h3', v.nombre, 'margin:12px 0 4px;font-size:16px'),
        el('div', m ? p + '%' : (v.valor || 'Por definir'), m ? TITULO + 'font-size:40px' : 'font-size:20px;line-height:56px'));
      rejilla.appendChild(t);
    });
    caja.appendChild(rejilla);
  }

  function presets(caja, filas) {
    var col = el('div', '', 'display:flex;flex-direction:column;gap:16px');
    filas.forEach(function (p) {
      var d = el('details', '', 'border:2px solid #000;border-radius:28px;padding:4px 14px;background:' + color(p.color, '#ffd731'));
      var cuerpo = el('div', '', 'background:#fff;border:2px solid #000;border-radius:20px;padding:14px;margin-bottom:16px;line-height:1.6;overflow-wrap:anywhere');
      texto(cuerpo, p.texto);
      d.append(el('summary', p.titulo, 'cursor:pointer;font-size:24px;font-weight:700;padding:16px 0'), cuerpo);
      col.appendChild(d);
    });
    caja.appendChild(col);
  }

  function hoy() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  // Anuncios vigentes, el más nuevo primero
  function anuncios(caja, filas) {
    filas.filter(function (a) { return !a.hasta || a.hasta >= hoy(); }).forEach(function (a) {
      var t = el('div', '', 'background:#ffd731;border:2px solid #000;border-radius:20px;padding:14px 16px;margin-bottom:12px;overflow-wrap:anywhere');
      t.appendChild(el('div', '📣 ' + (a.titulo || 'Anuncio'), 'font-weight:700;font-size:18px'));
      t.appendChild(el('div', a.texto, 'margin-top:4px;line-height:1.5;white-space:pre-line'));
      caja.appendChild(t);
    });
  }

  var pintar = { baterias: baterias, volumenes: volumenes, presets: presets, anuncios: anuncios };
  window.AW_contenido = {
    pintar: function (clave, caja, valor) { caja.textContent = ''; pintar[clave](caja, valor); }
  };

  // En la página principal: reemplaza lo que viene escrito en el HTML por lo guardado en la base de datos.
  var cfg = window.AW_CONFIG || {};
  if (!cfg.url || !document.querySelector('[data-panel="baterias"]')) return;
  function cargar() {
  fetch(cfg.url + '/rest/v1/contenido?select=*', { headers: { apikey: cfg.key } })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (filas) {
      filas.forEach(function (f) {
        var caja = document.querySelector(f.clave === 'anuncios' ? '#anuncios' : '[data-panel="' + f.clave + '"]');
        var nuevo = JSON.stringify(f.valor);
        if (caja && pintar[f.clave] && caja.dataset.datos !== nuevo) { window.AW_contenido.pintar(f.clave, caja, f.valor); caja.dataset.datos = nuevo; }
      });
    })
    .catch(function () {}); // Si falla, queda lo escrito en la página.
  }
  cargar();
  // Al volver a la app, trae lo nuevo sin tener que cerrarla
  document.addEventListener('visibilitychange', function () { if (!document.hidden) cargar(); });
})();
