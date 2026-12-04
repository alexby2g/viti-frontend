# Nexora Media Finder — Google / YouTube

## Activación (sin credenciales de cuenta de servicio)

1. En https://console.cloud.google.com/ selecciona o crea un proyecto de Google Cloud propio.
2. Habilita YouTube Data API v3 en https://console.cloud.google.com/apis/library/youtube.googleapis.com.
3. En https://console.cloud.google.com/apis/credentials crea una clave de API de navegador. Restricciones de aplicación: sitios web (referentes HTTP). Autoriza únicamente https://viti-frontend.vercel.app/* (o tu dominio verificado). Restricciones de API: YouTube Data API v3 exclusivamente.
4. En Nexora, Buscar y descargar > YouTube / Google > Configurar acceso a Google, introduce la clave. No envíes la clave por chat, commits o capturas. Puedes usarla temporalmente o pulsar Guardar clave en mi cuenta en Integraciones de Google. El backend Nexora la cifra con APP_KEY y la asocia exclusivamente a tu usuario superadmin activo. Se recupera en memoria mediante una ruta autenticada no-cache; no se persiste en localStorage. Como es una clave de navegador restringida al dominio, será visible en las herramientas de desarrollo de tu propia sesión y se enviará a Google para consultar la API. No es una credencial de servidor ni una contraseña. Puedes eliminar la copia guardada en Nexora y revocar la clave en Google Cloud.
5. Busca por título, artista o tema. Puedes reproducir videos públicos incrustables y abrirlos en YouTube.

La búsqueda de YouTube usa cuotas asignadas al proyecto Google Cloud. Si se agotan, consulta las cuotas en la consola y solicita una ampliación oficial si corresponde. No se crean proyectos adicionales para evadir cuotas.

Sin clave, se puede pegar un enlace válido de YouTube para abrir el reproductor oficial o abrir búsquedas en Google Videos/Imágenes y YouTube en otra pestaña.

## Separación de funciones

Los resultados de YouTube no se ofrecen como archivos de descarga ni se extrae su audio. Las otras pestañas de Media Finder mantienen descargas y conversión de archivos autorizados. La API no otorga permiso para descargar los videos.

Referencias: https://developers.google.com/youtube/data/reference/rest/v3/search/list ; https://developers.google.com/youtube/iframe_api_reference ; https://developers.google.com/youtube/terms/developer-policies ; https://policies.google.com/privacy.

Las pruebas usan una clave ficticia y respuestas simuladas, sin consumir cuota real. La activación de Google Cloud requiere acceso autorizado al proyecto del titular. La migración aditiva nexora_google_integrations debe estar aplicada antes de habilitar el guardado. Sin ella, el modo temporal sigue disponible. No se ejecutan consultas reales ni se guardan credenciales de producción en las pruebas. El contador de búsquedas de la vista no representa el saldo de cuota del proyecto.
