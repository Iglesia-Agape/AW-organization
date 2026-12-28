// Modo sin internet e instalación en el teléfono.
(function () {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
  var boton = document.getElementById('instalar'), ayuda = document.getElementById('ayuda-instalar');
  if (!boton) return;
  var instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  var oferta = null;
  if (!instalada && (ios || /Android/.test(navigator.userAgent))) boton.hidden = false;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); oferta = e; if (!instalada) boton.hidden = false; });
  window.addEventListener('appinstalled', function () { boton.hidden = true; ayuda.hidden = true; });
  boton.onclick = function () {
    if (oferta) { oferta.prompt(); oferta = null; return; }
    ayuda.textContent = ios
      ? 'En iPhone o iPad: toque el botón Compartir (el cuadro con una flecha hacia arriba) y elija "Agregar a inicio".'
      : 'En Android: abra el menú ⋮ del navegador y elija "Instalar app" o "Agregar a la pantalla principal".';
    ayuda.hidden = !ayuda.hidden;
  };
})();
