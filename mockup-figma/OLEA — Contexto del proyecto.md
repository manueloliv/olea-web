# OLEA — Contexto del proyecto

*Documento de contexto inicial para asistentes de IA. Generado el 26/12/2026 a partir de las conversaciones del proyecto. No incluye credenciales: nunca pegar contraseñas, secretos JWT ni claves de base de datos en un chat.*

## 1. Resumen

OLEA («recetas que sazonan recuerdos») es una app de recetas de uso personal y privado: cada usuario ve y gestiona solo sus propias recetas. Tiene tres piezas:

- **Backend:** API REST en NestJS + TypeORM sobre PostgreSQL (Supabase).
- **App móvil:** React Native CLI (ya existente).
- **Web (OLEA Web):** React + Vite, réplica fiel de la app móvil con diseño responsive para laptop. Es en lo que se trabaja ahora.

Dueño del proyecto: Manuel, desarrollador (NestJS, TypeORM, React Native, React). Idioma de trabajo: español.

## 2. Producto y reglas de negocio

- **Privada:** sin perfiles públicos ni feed (la fase social queda para después). Una receta solo se comparte mediante un enlace público de solo lectura.
- **Roles:** admin (uno solo; gestiona catálogos y puede editar cualquier receta) y usuario común.
- **Borrado:** nada se elimina físicamente; se deshabilita (`isEnabled = false`). El admin habilita y deshabilita los catálogos.
- **Receta:** nombre, descripción, hasta 5 fotos (base64), 1 video (solo enlace externo), categoría, tiempos de preparación y cocción (en minutos), porciones con recálculo proporcional de cantidades, y favoritos. Las variantes de una receta son recetas aparte. No hay historial de cambios. Pueden editarla su creador y el admin.
- **Ingredientes:** se eligen del catálogo o se escriben libremente. Una sola medida por ingrediente, sin alternativos. Alérgenos marcados con emoji. El backend convierte entre unidades (g↔oz, ml↔taza).
- **Pasos:** solo texto con formato (negrita, cursiva, tachado), reordenables, con temporizador opcional (se guarda en segundos) y con posibilidad de referenciar ingredientes.
- **Modo cocina:** guía paso a paso opcional, con retroceso y temporizador. La receta completa se puede ver sin activarlo.
- **Buscador:** filtros combinados por nombre, ingrediente, categoría y tiempo máximo de preparación.
- **PDF:** una receta a la vez, generado en el backend, con la plantilla de marca OLEA (la colorida).
- **Autenticación:** correo y contraseña (sin verificación de correo ni login social). Recuperación con código de 6 dígitos válido 10 minutos. JWT con access token de 15 min y refresh token de 30 días, con renovación transparente.
- **Otros:** gratis y sin monetización. Idiomas previstos: español y portugués (la web solo está en español). Único requisito de accesibilidad: modo oscuro. Modo offline pedido para la móvil.

## 3. Arquitectura y URLs

- **Web en producción:** https://madomsbackup.github.io/oleaweb/ (GitHub Pages, repositorio `madomsbackup/oleaweb`). Es un sitio de proyecto, con subruta `/oleaweb/`.
- **Backend en producción:** https://oleabackend.onrender.com/api (Render, plan gratuito).
- **Base de datos:** Supabase PostgreSQL.
- **Desarrollo local:** backend en http://localhost:3000/api y web con Vite en http://localhost:5173.

## 4. Backend

**Stack y configuración**

- NestJS + TypeORM + PostgreSQL. Prefijo global `/api`. Swagger en `/api/docs` solo si `ENABLE_SWAGGER=true`. Límite de body de aproximadamente 8 MB.
- Variables de entorno: `PORT`, `NODE_ENV`, `CORS_ALLOWED_ORIGINS`, `ENABLE_SWAGGER`, credenciales de base de datos (`DB_*`), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, secretos y vencimientos JWT, `PASSWORD_RESET_CODE_TTL_MINUTES`, SMTP (`MAIL_*`), `MAX_PHOTO_SIZE_BYTES` (3 MB por defecto), `MAX_PHOTOS_PER_RECIPE` (5) y `ALLOWED_PHOTO_EXTENSIONS`.
- Scripts: `start:dev`, `build`, `typecheck`, `seed` (crea el admin único), `migration:generate/run/revert`.
- **CORS:** sin `CORS_ALLOWED_ORIGINS` se abre todo solo en desarrollo; en producción es obligatorio y debe contener solo el origen, sin ruta (por ejemplo `https://madomsbackup.github.io`).

**Módulos:** auth, recipes, catálogos (measures, categories, ingredients, allergens), pdf, mail (SMTP).

**Endpoints principales**

- **Auth:** `POST /auth/register`, `/auth/login`, `/auth/logout`, `/auth/refresh`, `/auth/forgot-password`, `/auth/reset-password`.
- **Recetas (requieren JWT):** `POST /recipes`, `GET /recipes` (propias y habilitadas), `GET /recipes/search`, `GET /recipes/:id`, `PATCH /recipes/:id`, `PATCH /recipes/:id/steps/reorder`, `PATCH /recipes/:id/favorite`, `PATCH /recipes/:id/disable`, `PATCH /recipes/:id/enable`, `GET /recipes/:id/scale?servings=`, `POST` y `DELETE /recipes/:id/share`, `GET /recipes/:id/pdf`.
- **Público (sin auth):** `GET /public/recipes/:token`.
- **Catálogos:** en `/measures`, `/categories`, `/ingredients` y `/allergens`: `GET /` (habilitados), `GET /all`, `POST`, `PATCH /:id`, `PATCH /:id/enable`, `PATCH /:id/disable`. Además `GET /measures/convert`.

**Reglas de validación (DTO)**

- Nombre de 2 a 120 caracteres. Descripción hasta 2000. Porciones de 1 a 100. Tiempos de 0 a 1440 minutos. Video: URL http(s) de hasta 500 caracteres.
- Hasta 100 ingredientes y 100 pasos. Contenido de paso hasta 4000 caracteres. Temporizador hasta 86.400 segundos.
- Fotos: máximo 5, extensiones jpg/jpeg/png/webp. El peso real lo define `MAX_PHOTO_SIZE_BYTES`; el DTO pone un techo de 5 MB.
- Cada ingrediente necesita un ingrediente del catálogo o un nombre libre.
- Los textos se sanitizan (`Trim` / `TrimAndEscape`). Las búsquedas usan ILIKE con escape de comodines `%` y `_`.

**Comportamientos importantes**

- Cualquier método que lea una receta debe validar propiedad: solo el dueño o el admin.
- Al editar, fotos, ingredientes y pasos se reemplazan por completo (se borran y se vuelven a crear).
- `category` se carga siempre (eager); `photos`, `ingredients` y `steps` no, así que hay que pedirlos explícitamente.
- El orden de rutas importa: las rutas literales (`search`, y la futura `disabled`) deben declararse antes de `:id`.

## 5. Base de datos

- PostgreSQL en Supabase, conexión por pooler (puerto 6543).
- **Entidades:** usuarios (rol admin o user), recetas, fotos de receta, ingredientes de receta, pasos de preparación, y los catálogos.
- **Recetas:** campos principales `name`, `description`, `categoryId`, `ownerId`, `prepTimeMinutes`, `cookTimeMinutes`, `servings`, `videoUrl`, `isFavorite`, `isEnabled`, `shareToken` (UUID) y `createdAt`.
- **Catálogos:** todos tienen `id`, `name` e `isEnabled`. Medida añade abreviación, tipo (peso, volumen o unidad), factor base y descripción. Categoría añade descripción. Alérgeno añade emoji.
- **Relaciones muchos a muchos:** alérgenos por ingrediente de receta, e ingredientes referenciados por cada paso.
- Las fotos se guardan en base64 dentro de la base de datos.
- Patrón de borrado lógico con `isEnabled`.

## 6. Frontend web

**Stack:** Vite 5, React 18, TypeScript, Tailwind CSS 3.4 (configuración en `tailwind.config.ts`), React Router 6, Zustand 4, Axios y Yup.

**Estructura de `src/`:** `api/`, `components/`, `pages/` (con `auth/`, `recipe/`, `admin/`), `store/`, `validation/`, `types/`, `utils/`, `theme/colors.ts`, `assets/fonts/`.

**Rutas**

- Públicas: `/compartida/:token`.
- Solo invitados: `/auth/login`, `/auth/registro`, `/auth/olvide-password`, `/auth/resetear-password`.
- Autenticadas, dentro del layout con menú: `/`, `/buscar`, `/favoritos`, `/perfil`, `/recetas/nueva`, `/recetas/:recipeId`, `/recetas/:recipeId/editar`.
- Solo admin, también con menú: `/admin`, `/admin/categorias`, `/admin/ingredientes`, `/admin/medidas`, `/admin/alergenos`.
- Pantalla completa, sin menú: `/recetas/:recipeId/cocinar`.
- Protecciones: `ProtectedRoute`, `AdminRoute` y `GuestRoute`.

**Estado (Zustand, persistido en localStorage):** `olea-auth` (tokens y usuario decodificado del JWT), `olea-recipes-cache` (recetas propias) y `olea-theme` (claro u oscuro).

**API:** Axios con interceptor que, ante un 401, renueva el token con el refresh token y reintenta una vez. La URL base sale de `VITE_API_BASE_URL` (por defecto `http://localhost:3000/api`). Existe `describeApiError`, que distingue servidor inaccesible o CORS de errores del servidor.

**Componentes compartidos:** `Icon`, `IconButton`, `PrimaryButton` (primary, outline, danger, con ícono opcional), `TextField`, `SelectField`, `Chip`, `Modal`, `EmptyState`, `ScreenHeader`, `RecipeCard`, `PhotoCarousel`, `DurationPicker`, `IngredientFormRow`, `StepFormRow`, `RichText`, `Timer`, `CatalogAdminScreen` (genérico para los 4 catálogos) y `MainLayout`.

**Detalles útiles**

- Texto enriquecido de pasos: `**negrita**`, `*cursiva*`, `~~tachado~~`, guardado como texto plano.
- Las fotos se convierten a base64 en el navegador (máximo 5 MB por foto del lado cliente).
- Las validaciones de Yup replican los límites del backend.
- Los esquemas y tipos de la web son espejo de los de la app móvil.

## 7. App móvil

- React Native CLI + TypeScript + Zustand + NativeWind (mismo stack que otro proyecto de Manuel).
- Navegación: tabs inferiores (Inicio, Buscar, Favoritos, Perfil) y pantallas apiladas para detalle, formulario y modo cocina. Incluye flujo de autenticación y panel admin.
- Es la fuente de verdad del diseño: la web debe verse y comportarse igual, adaptada a pantallas grandes.
- La URL del backend está en `src/config.ts` y por defecto apunta a localhost.

## 8. UX

- Formularios guiados con mensajes de error claros.
- Cualquier acción con mensaje usa una **ventana modal** (confirmar deshabilitar, enlace para compartir con botón de copiar).
- **Menú persistente:** el sidebar o la barra inferior se mantienen en detalle, formulario y admin. Solo el modo cocina va a pantalla completa (decisión tomada por Claude, pendiente de confirmar).
- **Detalle de receta:** acciones arriba y no al final (editar y deshabilitar solo con ícono; compartir y exportar PDF con texto). El botón «Iniciar modo cocina» va arriba, en el flujo de la página y sin flotar, porque quien ya conoce la receta quiere cocinar directo.
- **Temporizador de paso:** selector de minutos y segundos por separado, para evitar confundir 40 minutos con 40 segundos.
- **Fotos:** carrusel con deslizamiento (táctil y mouse), puntos y flechas.
- **Buscar:** filtro de categoría como lista desplegable.
- La claridad pesa más que la brevedad: evitar campos ambiguos.
- Nada se borra de verdad. La sesión se renueva sola.

## 9. UI

- **Identidad:** estilo cálido e ilustrado, íconos redondeados, modo claro y oscuro. Logo aprobado: mortero con ajo, romero y molinillo de pimienta, con la «A» de OLEA formada por un batidor. La web todavía no usa el logo (solo texto y un favicon provisional).
- **Paleta (única fuente en `src/theme/colors.ts`):** cream `#FBF4E9`, oliva `#5D5A35`, oliva-dark `#2E2C1E`, oliva-900 `#3A3826` (tarjetas en modo oscuro), terracota `#C17C53` (acción principal), terracota-dark `#A2643F`, salvia `#939274`, rosé `#DAAC95`, bege `#D8BCA2`, texto atenuado `#8A8470`, peligro `#B15C4A`, borde sutil `rgba(93,90,53,0.14)`.
- **Tipografías:** Lora (títulos) y Poppins (texto), tomadas de los assets de la móvil.
- **Contraste:** salvia no se usa como fondo con texto blanco (contraste bajo). Las etiquetas de categoría usan oliva.
- **Bordes sutiles** en tarjetas, botones, filtros, campos e íconos circulares, para separar el blanco del crema.
- **Íconos:** solo Google Material Symbols en botones. Los emojis quedan para alérgenos y contenido.
- **Responsive:** por debajo de 768 px, tabs inferiores y recetas en fila. Desde 768 px, sidebar fijo y recetas como tarjetas verticales en cuadrícula auto-ajustable. Contenido hasta ancho `2xl` con márgenes de 24 a 32 px. Filtros en fila desde pantallas medianas.
- **Centrado:** etiquetas, badges y botones de ícono deben quedar centrados de verdad.
- **Foto de detalle:** contenida con proporción fija, bordes redondeados y borde sutil, sin ocupar todo el ancho.

## 10. Despliegue e infraestructura

- **Web:** GitHub Actions (`deploy.yml`) en cada push a `main`: `npm ci`, `npm run build`, publicación de `dist/` en GitHub Pages. Pages debe tener como fuente «GitHub Actions».
- **Configuración de subruta:** `base: '/oleaweb/'` en Vite, `basename={import.meta.env.BASE_URL}` en el router y `pathSegmentsToKeep = 1` en `public/404.html` (truco para que las rutas internas funcionen al recargar en GitHub Pages).
- **API en producción:** `VITE_API_BASE_URL` debe ser una **Repository variable** de GitHub (Settings, Secrets and variables, Actions, Variables), no una variable de Environment, y referenciarse como `vars.VITE_API_BASE_URL` en el paso de build. El `.env` local no se sube.
- **Backend en Render:** las variables se configuran en el panel de Render (no lee el `.env`). Necesita `NODE_ENV=production` y `CORS_ALLOWED_ORIGINS=https://madomsbackup.github.io`. El plan gratuito se duerme tras unos 15 minutos y tarda 30 a 60 segundos en despertar.
- El workflow tiene un paso temporal de depuración que imprime la variable; puede borrarse cuando se confirme que llega bien.
- La URL que hay que probar siempre es la de proyecto, con `/oleaweb/` al final, no la raíz del dominio.

## 11. Bugs resueltos y lecciones

- **Fotos ausentes en listados:** `findMine()` y `search()` no pedían la relación `photos`. Corregido.
- **CORS bloqueado con variable vacía:** `''.split(',')` da `['']`. Corregido con `.filter(Boolean)`.
- **404 al recargar en GitHub Pages:** se resolvió con la triple configuración de subruta descrita arriba.
- **Variable de build que no llegaba:** debe ser una variable de repositorio.
- **Campo de temporizador ambiguo:** reemplazado por el selector de minutos y segundos.
- **Lección de proceso:** el usuario también edita sus archivos. Hubo veces en que ya tenía aplicado un cambio que se le volvió a entregar. Antes de parchear, pedir el archivo actual.
- **Lección de entorno:** el entorno de trabajo de la IA puede reiniciarse entre sesiones, así que no hay que asumir que existen copias locales previas.

## 12. Pendientes y mejoras (por prioridad sugerida)

1. **Reactivar recetas deshabilitadas (en curso).** El backend ya tiene `PATCH /recipes/:id/enable`. Falta: `GET /recipes/disabled` (declarado antes de `:id`) con su método de servicio, `enable` y `listDisabled` en la API web, una página «Recetas deshabilitadas» con botón Restaurar, un acceso desde Perfil, un botón de restaurar en el detalle cuando la receta está deshabilitada y actualizar el texto del modal de deshabilitar, que hoy dice que hay que «escribirnos» para recuperarla.
2. **Conversión de unidades** visible en el detalle (el backend ya la ofrece).
3. **Modo offline / PWA** en la web.
4. **Listados más livianos:** hoy traen todas las fotos en base64 de cada receta; deberían traer solo la portada.
5. **Comprimir y redimensionar fotos** antes de subirlas.
6. **Rate limiting** en login y recuperación de contraseña (el código de 6 dígitos es vulnerable a fuerza bruta).
7. **Tokens en localStorage:** expuestos a XSS; la alternativa es una cookie httpOnly, con más complejidad por estar en dominios distintos.
8. **Pruebas automatizadas** en la web (el backend ya tiene specs).
9. **ErrorBoundary** de React para evitar pantalla en blanco.
10. **Soporte de portugués** (i18n): hoy todo el texto de la web está fijo en español.
11. **Inconsistencia de peso de fotos:** la web permite 5 MB por foto y el backend, con su configuración actual, 3 MB.
12. **SMTP sin configurar:** el `.env` tenía valores de ejemplo, por lo que la recuperación de contraseña no enviaría correos reales hasta configurarlo.
13. **Logo aprobado** aún sin integrar en la web.
14. **Confirmar con el usuario** que el modo cocina quede sin menú.
15. **Estado de despliegue:** falta confirmar que el sitio en `/oleaweb/` carga y que el login llega al backend de Render.

## 13. Forma de trabajar con Manuel

- Responder en español, de forma clara y directa. Cuando pida explicaciones de UX/UI, evitar jerga técnica.
- En tareas de varios pasos con herramientas, no narrar cada paso ni escribir descripciones largas; enfocar el esfuerzo en terminar la tarea.
- Entregar **solo los archivos modificados**, no el zip completo, salvo que lo pida.
- Verificar el estado real de sus archivos antes de modificarlos; pedir los actuales si hay duda.
- Las decisiones de UX/UI se toman por rondas de feedback: él decide y la IA implementa explicando los compromisos.
- Para problemas de configuración externa (GitHub, Render), pedir capturas de pantalla o el texto exacto del error en vez de suponer.
