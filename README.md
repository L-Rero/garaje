# Garaje

App web instalable (PWA) para llevar los vehículos del hogar: ITV, taller, revisiones, neumáticos, seguro, kilómetros, gastos, ficha técnica y documentos.

- **Un panel por vehículo.** Gráfica de kilometraje, revisiones y vencimientos agrupados, visitas al mecánico, gastos, neumáticos y seguro.
- **Revisiones.** Comprobaciones en casa y mantenimientos recomendados (`RECOMENDADAS` en `js/logica.js`), con intervalos que cada uno puede cambiar u ocultar.
- **Avisos calculados.** La ITV se calcula con la normativa española (RD 920/2017) según tipo y antigüedad. Los mantenimientos se repiten cada X meses o Y km. Las fechas se pueden pasar al calendario.
- **Mismo hogar que Gastos y Tareas.** Misma cuenta, mismo hogar y misma contraseña del hogar.
- **Cifrado de extremo a extremo.** El servidor solo guarda texto cifrado (AES-256-GCM), también en los documentos adjuntos.
- **Sin datos en el código.** Cada hogar empieza vacío.

Dirección: https://l-rero.github.io/garaje/

## Instalar en el iPhone
Abre la dirección en **Safari** y pulsa **Compartir → Añadir a pantalla de inicio**. Después elige **Entrar en un hogar que ya existe**, inicia sesión con tu cuenta de Gastos, elige el hogar y escribe la contraseña del hogar.

## Cómo está hecho
| Archivo | Qué hace |
|---|---|
| `js/logica.js` | Reglas puras: ITV, revisiones, vencimientos, gastos, calendario y CSV |
| `js/datos.js` | Estado, unión entre dispositivos y documentos cifrados `g-meta` y `g-log-AAAA` |
| `js/archivos.js` | Adjuntos: cifrado, subida y descarga (tabla `garaje_files`) |
| `js/vistas.js`, `garaje.css` | Interfaz |
| `js/crypto.js`, `js/common.js`, `js/sync.js`, `js/setup.js`, `config.js`, `vendor/` | Compartido con Gastos y Tareas. `setup.js` tiene aquí pequeños cambios (nombre de la app y `garaje-state`) |

**Supabase:** usa el proyecto de Gastos. Lo único propio es `supabase/garaje_files.sql` (ya aplicado), con un límite de 150 MB de documentos por hogar.

**Adjuntos:** cada archivo tiene su propia clave aleatoria, guardada dentro de los datos cifrados del hogar. Por eso cambiar la contraseña del hogar no obliga a volver a subirlos.

## Pruebas
`node --test pruebas/logica.test.js`

## Publicar cambios
1. Sube `VERSION_APP` y cambia los textos de `NOVEDADES` en `js/vistas.js`.
2. Cambia `VERSION` en `sw.js` (por ejemplo `garaje-1.2`) para que los móviles descarguen la versión nueva.
3. Sube los cambios a `main`: GitHub Pages los publica solo.
