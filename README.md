# Tours Vibras
App de reservas para agencias de turismo. Un solo sitio atiende muchas agencias, cada una con su enlace, logo, color, tours y panel. Vibras Positivas HM.

- `/` página para vender la app. `/a/demo` agencia de muestra. `/admin.html?demo` panel de muestra.
- `/a/{enlace}` app de cada agencia, español e inglés.
- `/admin.html` panel. Con el enlace `superadmin` y la clave maestra se crean, pausan y renuevan agencias.

## Poner en marcha (Netlify)
1. Conectar este repositorio. Nombre del sitio: `tours-vibras` (si cambia, corregir la URL de `og:image` en `index.html`).
2. Crear la variable de entorno `CLAVE_MAESTRA` (mínimo 6 caracteres) y volver a publicar.

Los datos viven en Netlify Blobs. Prueba local: `npm install` y `node tools/servidor-prueba.mjs`.
