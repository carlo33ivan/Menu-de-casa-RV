# Menú de Casa RV — menú semanal y lista del súper compartida

PWA estática (HTML + JS, sin build) para la comida de la semana según el plan del nutriólogo: abre en lo que toca comer ahora con las cantidades para cocinar, arma la lista del súper sola y se comparte en tiempo real entre la familia.

- **Sin configurar Supabase** funciona en **modo local** (solo en ese teléfono).
- **Con Supabase**: cada quien entra con su correo, se unen al mismo hogar y ven los cambios al instante. Funciona sin señal: guarda los cambios en el teléfono y los sube al volver la conexión.

## Archivos
- `index.html` — interfaz y estilos
- `app.js` — lógica (hoy, semana, súper, recetas, equivalentes, casa)
- `data.js` — recetas del plan, variaciones, tabla de equivalentes y recomendaciones
- `sync.js` — cuentas, hogar, caché local y cola de cambios
- `supabase-config.js` — **aquí pegas la URL y la llave anon de tu proyecto**
- `supabase.sql` — tablas, políticas RLS y funciones (se pega una vez en el SQL Editor)
- `vendor/supabase.js` — supabase-js 2.120.0 empaquetado (sin CDN, se guarda para uso sin conexión)
- `sw.js`, `manifest.webmanifest`, `icons/` — instalación como app, modo sin conexión y actualización automática

## 1. Preparar Supabase (una sola vez)
Puedes usar un proyecto que ya tengas: todo lleva el prefijo `mc_` y no toca tus otras tablas.

1. **SQL Editor → New query**: pega todo `supabase.sql` y **Run**. (Se puede correr de nuevo sin problema.)
2. **Project Settings → API** (o *Data API*): copia la **Project URL** y la llave **anon / publishable** a `supabase-config.js`:
   ```js
   export const SUPABASE = {
     url: 'https://abcdxyz.supabase.co',
     anonKey: 'eyJhbGciOi...',
   };
   ```
   La llave anon es pública por diseño. **Nunca** pongas la `service_role` / secret.
3. **Authentication → Sign In / Providers**: activa **Allow anonymous sign-ins**. Así se entra solo con el nombre, sin correo: el acceso a la casa lo da el enlace/código de invitación.
4. (Opcional, solo si quieren entrar también con correo y contraseña) en **Email** apaga *Confirm email* y agrega `https://carlo33ivan.github.io/Menu-de-casa-RV/` en **Authentication → URL Configuration → Redirect URLs**.

Nota: en el plan gratuito, Supabase pausa los proyectos que pasan 7 días sin actividad; usar la app a diario lo mantiene activo.

## 2. Publicarla en GitHub Pages
Repositorio: https://github.com/carlo33ivan/Menu-de-casa-RV

**Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / `(root)` → Save.**
En un par de minutos queda en `https://carlo33ivan.github.io/Menu-de-casa-RV/`.

El repo público solo contiene recetas y porciones. Nombres, pesos, edades y suplementos **no** están en el código; el nombre del niño se escribe en la app y se guarda solo en su hogar.

**Probar en local:** `python3 -m http.server 8000` y abre http://localhost:8000 (agrega también `http://localhost:8000` a Redirect URLs si vas a probar los correos).

## 3. Usarla entre dos
1. Tú: abre la app → escribe tu nombre → **Crear nuestra casa**.
2. Toca la casita (arriba a la derecha) → **Compartir invitación** y mándala por WhatsApp.
3. Tu esposa abre el enlace → escribe su nombre → **Entrar a la casa**.

Guarden ese enlace: si cambian de teléfono o borran los datos del navegador, al abrirlo vuelven a entrar a la misma casa con todo su menú.

## Instalar en el teléfono
- **iPhone (Safari):** Compartir → Agregar a pantalla de inicio.
- **Android (Chrome):** menú ⋮ → Instalar app.

## Actualizar
Al cambiar archivos, sube `V = 'menu-casa-v6'` en `sw.js` (p. ej. `v7`) para que los teléfonos descarguen la versión nueva. Los datos no se pierden.

## Cómo funciona
- **Hoy:** abre en el tiempo que toca según la hora (desayuno hasta 11:00, comida hasta 17:00, colación hasta 19:30, cena hasta 22:30; después, el desayuno de mañana). Muestra el total a preparar y lo de cada quien.
- **Porciones:** cada receta del plan tiene porción de adulto y del niño; la lista del súper suma las de cada quien (2 adultos + 1 niño por defecto, se cambia en Casa).
- **Desayuno y almuerzo del niño:** en la tarjeta del desayuno aparecen juntos: lo de los adultos, su desayuno fijo (leche LALA 100 con avena y fresas) y su almuerzo, que es el mismo platillo de los adultos en su porción; así se cocina todo de una vez.
- **Shake:** el plan del niño no lo tiene, así que ese día su colación es el bowl de yogurt.
- **Menú sencillo (Semana → Sencillo):** eliges 2 platillos por tiempo; la opción A va lunes, miércoles, viernes y domingo, y la B martes, jueves y sábado. Se puede repetir el de la semana pasada con un toque.
- **Proponer semana (Semana → Por día):** *Como el plan* alterna las 2 opciones de cada tiempo; *Con variaciones* mezcla también variaciones y recetas de la casa.
- **Cambiar un ingrediente:** en cualquier comida, por su equivalente de la tabla (200 g de pollo → 240 g de pescado blanco); la lista se ajusta.
- **Súper:** arroz, papa y pasta se compran en crudo (el plan los pesa cocidos); las verduras “al gusto” son un estimado.
