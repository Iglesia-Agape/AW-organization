(function () {
  var cfg = window.AW_CONFIG || {};
  var mes = document.getElementById('mes');
  var hoy = new Date();
  var iso = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0') + '-' + String(hoy.getDate()).padStart(2, '0');
  mes.value = iso.slice(0, 7);

  function el(tag, texto, estilo) {
    var n = document.createElement(tag);
    if (texto) n.textContent = texto;
    if (estilo) n.style.cssText = estilo;
    return n;
  }
  function dia(f) {
    var t = new Date(f + 'T12:00:00').toLocaleDateString('es', { weekday: 'long' });
    return t.charAt(0).toUpperCase() + t.slice(1) + ' ' + Number(f.slice(8));
  }
  function pintar(id, filas, vacio) {
    var caja = document.getElementById(id);
    caja.textContent = '';
    if (!filas.length) { caja.appendChild(el('p', vacio, 'margin:0')); return; }
    var proxima = (filas.find(function (r) { return r.fecha >= iso; }) || {}).fecha;
    filas.forEach(function (r) {
      var fila = el('div', '', 'display:flex;flex-wrap:wrap;gap:4px 16px;padding:14px 16px;border:2px solid #000;border-radius:18px;line-height:1.7;background:' + (r.fecha === proxima ? '#fff3bf' : '#fff'));
      var fecha = el('div', dia(r.fecha), 'flex:0 0 130px;font-weight:700');
      if (r.fecha === proxima) fecha.appendChild(el('div', 'PRÓXIMA', 'font-size:12px'));
      var azul = id === 'lista-azul' && r.items.length;
      var lista = el('div', '', 'flex:1 1 200px' + (azul ? ';display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start' : ''));
      (r.items.length ? r.items : ['-']).forEach(function (x) { lista.appendChild(el('div', x, azul ? 'border:2px solid #000;border-radius:99px;padding:2px 14px;background:#dceeff;font-weight:700' : '')); });
      fila.append(fecha, lista);
      caja.appendChild(fila);
    });
  }
  function todos(filas) {
    ['general', 'jovenes', 'azul'].forEach(function (t) {
      pintar('lista-' + t, filas.filter(function (r) { return r.tipo === t; })
        .sort(function (a, b) { return a.fecha.localeCompare(b.fecha); }), 'Todavía no hay datos para este mes.');
    });
  }
  // Cuadro con los links de canciones nuevas, arriba del listado de cada reunión
  function pintarLinks(filas) {
    ['general', 'jovenes'].forEach(function (t) {
      var lista = document.getElementById('lista-' + t), id = 'links-' + t;
      var viejo = document.getElementById(id);
      if (viejo) viejo.remove();
      var fila = filas.find(function (f) { return f.tipo === t && f.visible; });
      var items = ((fila && fila.items) || []).filter(function (x) { return /^https?:\/\//i.test(x.url); });
      if (!items.length) return;
      var caja = el('div', '', 'background:#ffd731;border:2px solid #000;border-radius:20px;padding:14px;margin-bottom:12px');
      caja.id = id;
      caja.appendChild(el('h4', 'Links de canciones nuevas', 'margin:0 0 10px;font-size:18px'));
      items.forEach(function (x) {
        var a = el('a', '', 'display:flex;align-items:center;justify-content:space-between;gap:12px;background:#fff;border:2px solid #000;border-radius:16px;padding:12px 14px;margin-top:8px;font-weight:700;overflow-wrap:anywhere');
        a.href = x.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.append(el('span', x.nombre, 'min-width:0'), el('span', 'Abrir ↗', 'flex-shrink:0'));
        caja.appendChild(a);
      });
      lista.parentNode.insertBefore(caja, lista);
    });
  }
  async function cargarLinks(m, n) {
    var filas = [];
    try {
      var res = await fetch(cfg.url + '/rest/v1/links?select=*&mes=eq.' + m, { headers: { apikey: cfg.key } });
      if (res.ok) filas = await res.json();
    } catch (e) {}
    if (n === pedido) pintarLinks(filas);
  }
  var pedido = 0;
  async function cargar() {
    var m = mes.value, n = ++pedido;
    if (!m) return;
    var p = m.split('-').map(Number);
    var fin = m + '-' + new Date(p[0], p[1], 0).getDate();
    if (!cfg.url) { todos((window.AW_DATOS || []).filter(function (r) { return r.fecha.startsWith(m); })); return; }
    pintarLinks([]);
    cargarLinks(m, n);
    try {
      var res = await fetch(cfg.url + '/rest/v1/agenda?select=*&fecha=gte.' + m + '-01&fecha=lte.' + fin, { headers: { apikey: cfg.key } });
      if (!res.ok) throw new Error(res.status);
      var filas = await res.json();
      if (n === pedido) todos(filas);
    } catch (e) {
      ['general', 'jovenes', 'azul'].forEach(function (t) { pintar('lista-' + t, [], 'No se pudieron cargar los datos. Intente más tarde.'); });
    }
  }
  mes.addEventListener('change', cargar);
  cargar();
})();
