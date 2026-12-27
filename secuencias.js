(function () {
  var url = (window.AW_CONFIG || {}).secuencias;
  var caja = document.getElementById('lista-secuencias');
  var buscar = document.getElementById('buscar-secuencia');
  var botones = document.querySelectorAll('[data-carpeta]');
  var datos = null, carpeta = 'Alabanzas';
  function plano(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function mensaje(t) { caja.textContent = t; }
  function pintar() {
    botones.forEach(function (b) {
      var activo = b.dataset.carpeta === carpeta;
      b.style.background = activo ? '#ffd731' : '#fff';
      b.setAttribute('aria-pressed', activo);
    });
    if (!datos) return;
    var q = plano(buscar.value.trim());
    var filas = (datos[carpeta] || []).filter(function (f) { return plano(f.nombre).indexOf(q) >= 0; });
    if (!filas.length) return mensaje('No hay secuencias que mostrar.');
    caja.textContent = '';
    filas.forEach(function (f) {
      var fila = document.createElement('div');
      fila.style.cssText = 'display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 16px;border:2px solid #000;border-radius:18px;background:#fff;flex-shrink:0';
      var info = document.createElement('div');
      info.style.cssText = 'min-width:0;overflow-wrap:anywhere';
      info.textContent = f.nombre + ' · ' + (f.bytes / 1048576).toFixed(1) + ' MB';
      var a = document.createElement('a');
      a.href = 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(f.id);
      a.textContent = 'Descargar';
      a.setAttribute('aria-label', 'Descargar ' + f.nombre);
      a.style.cssText = 'flex-shrink:0;border:2px solid #000;border-radius:99px;padding:10px 16px;font-weight:700;background:#55db9c';
      fila.append(info, a);
      caja.appendChild(fila);
    });
  }
  botones.forEach(function (b) { b.onclick = function () { carpeta = b.dataset.carpeta; pintar(); }; });
  buscar.oninput = pintar;
  pintar();
  if (!url) return mensaje('Las secuencias estarán disponibles pronto.');
  mensaje('Cargando…');
  fetch(url).then(function (r) { return r.json(); })
    .then(function (j) { datos = j; pintar(); })
    .catch(function () { mensaje('No se pudieron cargar las secuencias. Intente más tarde.'); });
})();
