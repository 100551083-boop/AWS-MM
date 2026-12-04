# Calendario SEA

Módulo de calendario de la plataforma SEA (red de asociaciones universitarias de emprendimiento). Muestra en un único calendario los eventos de todas las asociaciones.

## Roles (regla de producto, no la rompas)

- **Usuario** (cliente, alumno): solo consulta. Ve eventos, filtra por categoría y pide avisos. **Nunca puede publicar ni editar nada.**
- **Asociación**: además publica eventos en su nombre (asociación + universidad se rellenan solos).

Hay un login **simulado** (ver abajo), pero la sesión aún no trae rol: el rol se elige con el selector **DEV** de la barra superior, que es **provisional**: se muestra solo en `npm run dev` o con `?dev` en la URL (`MODO_DEV` en `src/App.jsx`). Cuando exista autenticación, el rol saldrá de la sesión y el selector se borra.

## Comandos

```bash
npm run dev     # http://localhost:5173  (-- --host para probar desde el móvil)
npm test        # node --test, sin dependencias
npm run lint    # oxlint
npm run build
```

## Estructura

| Archivo | Qué hace |
|---|---|
| `src/calendario.js` | Lógica pura y testeada: fechas `YYYY-MM-DD`, rejilla del mes, `filtrarPorEtiquetas`, `avisosPendientes`, `buscarAsociaciones`, `sugerencias`, `miembrosVisibles`, `leerEnlaces`, `anadirEtiqueta`. |
| `src/datos.js` | Única capa de datos: asociaciones, `ETIQUETAS`, eventos de ejemplo y persistencia en `localStorage` (`sea-eventos`, `sea-avisos`, `sea-cuentas`, `sea-sesion`, `sea-favoritas`, `sea-miembros`, `sea-roles`, `sea-solicitudes`, `sea-colores`, `sea-tema`, `sea-idioma`, `sea-perfiles`). **Al conectar un backend, solo cambia este archivo.** |
| `src/App.jsx` | Sin sesión muestra `Acceso`; con sesión, el calendario: barra (selector DEV + menú de cuenta), filtros, mes, agenda del día (resumen de cada evento; al pulsarlo, `DetalleEvento` con toda su información y "Avisarme"), avisos. |
| `src/Acceso.jsx` | Iniciar sesión (correo, Google, AWS) y crear cuenta por pasos con verificación por código. |
| `src/Cuenta.jsx` | Icono de usuario con su panel (Perfil, Ajustes, Calendario, Asociaciones, Cerrar sesión; con rol de asociación, además su nombre arriba) y esas pantallas. |
| `src/Asociaciones.jsx` | Asociaciones (mis asociaciones, favoritas, sugerencias + buscador, página de cada una con "Añadir a favoritas") y la gestión de la asociación (miembros en cuadros por rol o en lista, buscar y filtrar por rol, cambiar rol, expulsar; hojas de roles y de solicitudes; eventos programados). `ListaProximos` = lista de próximos eventos con "+ Añadir evento" para la asociación propietaria. |
| `src/Atras.jsx` | Botón ‹ de la barra. Cada pantalla más profunda llama a `useAtras(abierta, cerrar)` y el botón cierra la última abierta; si no hay ninguna, no se muestra. |
| `src/acceso.js` | Validaciones puras del acceso (`errorRegistro`, `correoValido`) y `CODIGO_PRUEBA`. Test en `acceso.test.js`. |
| `src/FormEvento.jsx` | Hoja para que una asociación publique (exige al menos una categoría; fotos, documentos y enlaces opcionales). |
| `src/index.css` | Todos los estilos. |
| `src/calendario.test.js` | Tests de la lógica pura. |

## Modelo de evento

```js
{ id, titulo, asociacion, universidad, fecha: 'YYYY-MM-DD', hora: 'HH:MM', lugar, descripcion, etiquetas: ['Hackathon', …],
  adjuntos: [{ nombre, tipo, url }], enlaces: ['https://…'] }
```

- Fechas como texto en hora local, nunca `Date` con zona horaria (ver `iso`/`deIso`).
- `etiquetas` sale de la lista `ETIQUETAS` de `datos.js`; para añadir una categoría, añádela ahí.
- Los eventos guardados antes de existir etiquetas, adjuntos o enlaces se normalizan a `[]` al cargar.
- **Adjuntos**: `url` es un data URL guardado dentro del evento en `localStorage` (~5 MB en total). Las fotos se reducen a JPEG de 1280 px y se ven en la tarjeta encima de los enlaces y la descripción; los demás archivos (máx. 1 MB) salen como enlace de descarga. Si no cabe, el formulario lo dice. Con backend, los archivos van a S3.
- **Enlaces**: uno por línea, solo http(s) (`leerEnlaces` en `calendario.js`).

## Funcionalidades y sus límites

- **Filtros**: chips de categoría encima del calendario. Varias a la vez = cualquiera que coincida; "Todas" limpia. El filtro afecta a los puntos del mes y a la agenda.
- **Avisos**: "Avisarme" en eventos futuros guarda `{ [id]: yaEnviado }` en `localStorage` y lanza una `Notification` del navegador `MINUTOS_AVISO` (60) minutos antes. **Solo funciona con la app abierta** y en contexto seguro (localhost o https; en iOS solo como PWA instalada). Avisar con la app cerrada requiere backend + Web Push con service worker.
- **Acceso (simulado)**: las cuentas se guardan en `localStorage` con la contraseña en claro; no se envía ningún correo y el código de verificación es siempre `123456`; Google y AWS solo fingen el OAuth y entran sin correo. Nada de esto vale para producción.
- **Asociaciones**: "Mis asociaciones" = las que tienen tu cuenta (`correo`, o el proveedor si no hay) entre sus miembros. Favoritas por dispositivo. Sugerencias = las que no son tuyas ni favoritas, ordenadas por categorías de eventos en común. Los miembros de ejemplo te meten en Garaje UPM y Raíz US (provisional hasta tener backend).
- **Gestión** (solo rol asociación): miembros en dos vistas (cuadros agrupados por rol, o lista por importancia), búscalos por nombre o filtra por rol; cambiar rol; desde el engranaje de cada miembro, editar nombre y expulsar (con confirmación) (`sea-miembros`, cada miembro guarda el `id` de su rol).
- **Roles** por asociación (`sea-roles`): nombre, color, orden (= importancia; se cambia arrastrando o escribiendo la prioridad, `moverA`) y permisos (`PERMISOS` en `datos.js`). Los ids de los roles de partida son los nombres antiguos, para no romper miembros ya guardados. Al eliminar un rol, sus miembros pasan al último. Los permisos se guardan pero **aún no se aplican**: sin login real nadie entra como miembro concreto.
- **Color de etiqueta** (`sea-colores`): cada asociación elige en su pantalla de gestión el color de la caja con su nombre en los eventos (por defecto, rojo). El texto pasa a blanco en fondos oscuros (`textoSobre` en `calendario.js`). Ese color sustituye también al rojo de la web (`--rojo`, botones y dibujos del fondo, con `ponerAcento` en `datos.js`) con la cuenta de la asociación y en su página.
- **Solicitudes de membresía** (`sea-solicitudes`): nombre, correo y comentario; aceptar añade a la persona con el último rol.
- **Perfil** (`sea-perfiles`, por cuenta): biografía (máx. 300) y etiquetas libres (sin repetir, `anadirEtiqueta`). Se guarda al escribir.
- **Idioma** (`sea-idioma`): Ajustes guarda es/ca/en y pone `lang` en `<html>`, pero **la interfaz aún no está traducida**.
- **IDs**: no uses `crypto.randomUUID`, no existe por http desde el móvil.

## Convenciones

- Todo en español: código, comentarios, textos de la interfaz.
- Diseño mobile-first, ancho máximo 480 px, estética de "papel cuadriculado": mono IBM Plex + Noto Sans, negro `#171717`, rojo `#eb5a3f`, bordes rectos sin radios. Inputs a 16 px para que iOS no haga zoom.
- Accesibilidad: botones reales, `aria-pressed` en los conmutadores, `aria-label` donde el texto visual no basta.
- Sin dependencias nuevas salvo necesidad clara. La lógica que se pueda testear va a `calendario.js` con su test.
- Comentarios solo para explicar el porqué (atajos provisionales, limitaciones del navegador).

## Pendiente / provisional

- Login real (p. ej. Cognito con Google como proveedor) → sustituye el acceso simulado y el selector DEV; el rol saldrá de la sesión.
- Traducir la interfaz (el selector de idioma ya existe, falta extraer los textos).
- Backend → reescribir `datos.js` (eventos y avisos por usuario).
- Notificaciones push con la app cerrada.
