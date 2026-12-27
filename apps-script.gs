// Puente entre la página y Google Drive. Pegar en https://script.google.com (ver SECUENCIAS.md)
const SUPABASE_URL = 'https://maeotpnxbsguydebiuhg.supabase.co';
const SUPABASE_KEY = 'PEGUE_AQUI_LA_LLAVE_PUBLISHABLE';
const RAIZ = 'Secuencias AW';
const TIPOS = ['Alabanzas', 'Adoraciones'];

// Ejecutar UNA vez desde el editor: crea las carpetas y permite descargar con el enlace.
function preparar() {
  TIPOS.forEach(carpeta_);
  raiz_().setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  Logger.log(raiz_().getUrl());
}
function raiz_() {
  const it = DriveApp.getRootFolder().getFoldersByName(RAIZ);
  return it.hasNext() ? it.next() : DriveApp.createFolder(RAIZ);
}
function carpeta_(nombre) {
  const r = raiz_(), it = r.getFoldersByName(nombre);
  return it.hasNext() ? it.next() : r.createFolder(nombre);
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Lista pública
function doGet() {
  const cache = CacheService.getScriptCache(), guardado = cache.get('lista');
  if (guardado) return ContentService.createTextOutput(guardado).setMimeType(ContentService.MimeType.JSON);
  const lista = {};
  TIPOS.forEach(t => {
    const it = carpeta_(t).getFiles(), a = [];
    while (it.hasNext()) {
      const f = it.next();
      a.push({ id: f.getId(), nombre: f.getName(), bytes: f.getSize() });
    }
    lista[t] = a.sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'));
  });
  const texto = JSON.stringify(lista);
  if (texto.length < 90000) cache.put('lista', texto, 300);
  return ContentService.createTextOutput(texto).setMimeType(ContentService.MimeType.JSON);
}

// Solo los correos de la tabla "editores" pueden subir
function esEditor_(token) {
  if (!token) return false;
  const r = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/editores?select=email', {
    headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token },
    muteHttpExceptions: true
  });
  return r.getResponseCode() === 200 && JSON.parse(r.getContentText()).length > 0;
}

// La subida llega por partes para soportar archivos grandes
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (!esEditor_(d.token)) return json_({ error: 'Sin permiso. Salga del panel y entre de nuevo.' });
    const cache = CacheService.getScriptCache();
    if (d.accion === 'iniciar') {
      if (TIPOS.indexOf(d.tipo) < 0) return json_({ error: 'Carpeta no válida.' });
      const r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', {
        method: 'post',
        contentType: 'application/json',
        headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
        payload: JSON.stringify({ name: d.nombre, parents: [carpeta_(d.tipo).getId()] })
      });
      const id = Utilities.getUuid(), h = r.getHeaders();
      cache.put(id, h.Location || h.location, 21600);
      return json_({ id: id });
    }
    const url = cache.get(d.id);
    if (!url) return json_({ error: 'La subida venció. Intente de nuevo.' });
    const bytes = Utilities.base64Decode(d.datos);
    const r = UrlFetchApp.fetch(url, {
      method: 'put',
      contentType: 'application/octet-stream',
      headers: { 'Content-Range': 'bytes ' + d.desde + '-' + (d.desde + bytes.length - 1) + '/' + d.total },
      payload: bytes,
      followRedirects: false,
      muteHttpExceptions: true
    });
    const c = r.getResponseCode();
    if (c === 308) return json_({ ok: true });
    if (c === 200 || c === 201) { cache.remove('lista'); return json_({ ok: true, listo: true }); }
    return json_({ error: 'Drive respondió ' + c });
  } catch (err) {
    return json_({ error: String(err) });
  }
}
