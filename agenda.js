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
      var lista = el('div', '', 'flex:1 1 200px');
      (r.items.length ? r.items : ['-']).forEach(function (x) { lista.appendChild(el('div', x)); });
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
  var pedido = 0;
  async function cargar() {
    var m = mes.value, n = ++pedido;
    if (!m) return;
    var p = m.split('-').map(Number);
    var fin = m + '-' + new Date(p[0], p[1], 0).getDate();
    if (!cfg.url) { todos((window.AW_DATOS || []).filter(function (r) { return r.fecha.startsWith(m); })); return; }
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
