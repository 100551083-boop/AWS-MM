# Calendario SEA

Módulo de calendario de la plataforma de SEA. Muestra los eventos de todas las asociaciones; solo las asociaciones pueden publicar.

```bash
npm install
npm run dev        # http://localhost:5173  (añade -- --host para abrirlo desde el móvil)
npm test
```

- **Categorías**: cada evento lleva etiquetas (Hackathon, Networking, Taller…); los chips de arriba filtran el calendario.
- **Avisos**: "Avisarme" lanza una notificación del navegador una hora antes del evento (solo con la app abierta, en localhost o https).
- **Selector DEV** (provisional, solo en `npm run dev` o con `?dev`): cambia entre la vista de usuario, que solo consulta, y la de una asociación, que puede publicar.
Los eventos de ejemplo y los publicados (guardados en localStorage) salen de `src/datos.js`: es el único archivo que hay que cambiar para conectar un backend.
