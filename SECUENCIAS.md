# Activar las secuencias (una sola vez)

1. Entre a https://script.google.com con la cuenta de Google donde se guardarán las secuencias > **Nuevo proyecto**.
2. Borre lo que aparece, pegue todo `apps-script.gs` y en `SUPABASE_KEY` ponga su llave **publishable**. Guarde.
3. Arriba elija la función **preparar** y toque **Ejecutar**. Acepte los permisos (si dice "app no verificada": Configuración avanzada > Ir al proyecto).
4. **Implementar > Nueva implementación > Aplicación web**. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier persona**.
5. Copie la URL que termina en `/exec`.
6. En GitHub edite `config.js` y agregue la línea `secuencias`, sin borrar lo demás (note la coma):

       window.AW_CONFIG = {
         url: '...',
         key: '...',
         secuencias: 'https://script.google.com/macros/s/XXXX/exec'
       };

7. Suba a GitHub: index.html, admin.html, secuencias.js.

## Las 140 secuencias que ya tienen
Arrástrelas en drive.google.com a `Secuencias AW/Alabanzas` o `Adoraciones`. Es más rápido que subirlas una por una desde el panel.

## Notas
- La lista de la página puede tardar hasta 5 minutos en reflejar cambios hechos directamente en Drive.
- Para borrar o renombrar, hágalo en Drive.
- Si cambia el código del script: **Implementar > Administrar implementaciones > Editar > Nueva versión** (así la URL no cambia).
