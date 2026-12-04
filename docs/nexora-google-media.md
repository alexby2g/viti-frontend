# Nexora Media Finder — Google / YouTube

## Activación (sin credenciales de cuenta de servicio)

1. En https://console.cloud.google.com/ selecciona o crea un proyecto de Google Cloud propio.
2. Habilita YouTube Data API v3 en https://console.cloud.google.com/apis/library/youtube.googleapis.com.
3. En https://console.cloud.google.com/apis/credentials crea una clave de API de navegador. Restricciones de aplicación: sitios web (referentes HTTP). Autoriza únicamente https://viti-frontend.vercel.app/* (o tu dominio verificado). Restricciones de API: YouTube Data API v3 exclusivamente.
4. En Nexora, Buscar y descargar > YouTube / Google > Configurar acceso a Google, introduce la clave. No envíes la clave por chat, commits o capturas. Se usa en memoria de la pestaña, no se persiste en localStorage ni se transmite a Viti o Render.
5. Busca por título, artista o tema. Puedes reproducir videos públicos incrustables y abrirlos en YouTube.

La búsqueda de YouTube usa cuotas asignadas al proyecto Google Cloud. Si se agotan, consulta las cuotas en la consola y solicita una ampliación oficial si corresponde. No se crean proyectos adicionales para evadir cuotas.

Sin clave, se puede pegar un enlace válido de YouTube para abrir el reproductor oficial o abrir búsquedas en Google Videos/Imágenes y YouTube en otra pestaña.

## Separación de funciones

Los resultados de YouTube no se ofrecen como archivos de descarga ni se extrae su audio. Las otras pestañas de Media Finder mantienen descargas y conversión de archivos autorizados. La API no otorga permiso para descargar los videos.

Referencias: https://developers.google.com/youtube/data/reference/rest/v3/search/list ; https://developers.google.com/youtube/iframe_api_reference ; https://developers.google.com/youtube/terms/developer-policies ; https://policies.google.com/privacy.

Las pruebas usan una clave ficticia y respuestas simuladas, sin consumir cuota real. La activación de Google Cloud requiere acceso autorizado al proyecto del titular.
