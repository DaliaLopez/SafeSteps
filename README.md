<div align="center">

<img src="docs/banner.svg" alt="SafeSteps — Walk your campus with confidence" width="100%" />

<br />
<br />

<img src="client/src/assets/LogoAzul.png" alt="SafeSteps logo" width="72" />

### Accessible campus navigation for blind and low-vision people
### Navegación accesible del campus para personas ciegas o con baja visión

<br />

![React](https://img.shields.io/badge/React_19-296BFF?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-2563EB?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-1D4ED8?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-1E293B?style=for-the-badge&logo=express&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-296BFF?style=for-the-badge&logo=supabase&logoColor=white)
![PostGIS](https://img.shields.io/badge/PostGIS-2563EB?style=for-the-badge&logo=postgresql&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-1D4ED8?style=for-the-badge&logo=leaflet&logoColor=white)

<br />

**[🇬🇧 English](#-english)** &nbsp;·&nbsp; **[🇨🇴 Español](#-español)**

</div>

<br />

---

<br />

## 🇬🇧 English

### Table of contents

- [What is SafeSteps?](#what-is-safesteps)
- [How it works](#how-it-works)
- [Features by role](#features-by-role)
- [Precise, trustworthy alerts](#precise-trustworthy-alerts)
- [A natural voice on every phone](#a-natural-voice-on-every-phone)
- [Accessibility first](#accessibility-first)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Project structure](#project-structure)
- [Security](#security)
- [Deployment](#deployment)

<br />

### What is SafeSteps?

**SafeSteps** helps blind and low-vision people walk around a university campus safely.
Students report hazards they find (a broken step, a slippery ramp, a blocked path).
An administrator verifies each report, and approved hazards appear on a live map.
Then, while a blind user walks, the app **speaks a short alert and vibrates** before they reach the obstacle.

> *"Danger! Damaged stairs, 8 meters ahead."*
> The alert takes about 2 seconds to hear. You can ask for more detail with one tap.

<br />

### How it works

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#EEF4FF','primaryTextColor':'#1E293B','primaryBorderColor':'#296BFF','lineColor':'#296BFF','fontFamily':'Inter, Segoe UI, sans-serif'}}}%%
flowchart LR
    A["🎓 Student<br/>reports a hazard"] --> B["🛡️ Admin<br/>verifies it"]
    B -->|Approved| C["🗺️ Alert appears<br/>on the live map"]
    C --> D["🦯 Blind user<br/>walks nearby"]
    D --> E["🔊 Voice + 📳 vibration<br/>before reaching it"]
    B -->|Rejected| F["❌ Discarded"]
    C -->|Fixed| G["✅ Admin resolves it<br/>and the alert disappears"]
```

| | Step | What happens |
|:-:|---|---|
| **1** | **Report** | A student marks the exact spot on the map (or uses their GPS) and chooses the problem type and risk level. |
| **2** | **Verify** | The admin approves or rejects it. Approving creates an alert at the exact point of the report. |
| **3** | **Navigate** | The blind user starts navigation. Their phone tracks their position in real time with the screen kept awake. |
| **4** | **Alert** | When they approach a hazard, SafeSteps speaks a short message and vibrates. It only does this when the GPS is accurate enough. |
| **5** | **Resolve** | Once the hazard is fixed, the admin marks it as solved and it disappears for everyone right away. |

<br />

### Features by role

<table>
<tr>
<th width="33%">🦯 Person with a disability</th>
<th width="33%">🎓 Student</th>
<th width="33%">🛡️ Administrator</th>
</tr>
<tr valign="top">
<td>

- Real-time navigation with voice alerts
- Vibration patterns: soft, medium, strong
- Choice of alert distance (5–20 m)
- "Repeat information" button
- Natural cloud voice or a voice on the phone
- Spoken announcements of buildings, ramps and restrooms (optional)
- Every screen speaks as you move through it

</td>
<td>

- Report hazards with an exact map pin or GPS
- Problem type, risk level and description
- Track your reports: pending, approved, rejected
- Live map of verified hazards
- Personal statistics

</td>
<td>

- Approve or reject reports in real time
- Resolve alerts when the hazard is fixed
- Draw campus zones (buildings, ramps, restrooms…) as polygons on the map
- Activity history and statistics

</td>
</tr>
</table>

> Accounts can only be created as **Student** or **Person with a disability**.
> Administrator accounts are assigned directly in the database.

<br />

### Precise, trustworthy alerts

Phone GPS is noisy: it can jump around by 5–10 m, and indoors it often falls back to Wi-Fi or cell towers with 40–80 m of error.
An alert that fires while you are still far away is worse than useless.
SafeSteps runs the location through a pipeline that was tuned by simulating thousands of noisy walks:

| Layer | What it does |
|---|---|
| **One shared GPS stream** | A single high-accuracy `watchPosition` for the whole app, so every screen sees the same position. It restarts automatically if the stream stalls or when you come back to the app. |
| **Outlier rejection** | Ignores impossible jumps for someone walking (more than 10 m/s). It also ignores very imprecise readings when a good one is recent. |
| **Kalman filter** | Smooths the position, weighting each reading by its reported accuracy. |
| **Accuracy gate** | If the error is larger than *alert distance + 15 m* (25 m at most), alerts pause and the user hears that the GPS signal is weak. |
| **Adaptive trigger** | The warning radius grows slightly with uncertainty and walking speed, by 8 m at most. That way the alert comes in time, not when you are already there. |
| **Hysteresis** | The same hazard is not repeated until you move away and come back, or once a minute if you choose that. |
| **Nearest first** | Only the closest hazard is announced, so messages never overlap. |

<br />

### A natural voice on every phone

Robotic voices are tiring, and every phone ships with different ones.
SafeSteps can generate speech in the cloud with a **neural voice**: *Salomé, Colombian Spanish*, from Azure AI Speech, or Google Cloud TTS.
That gives the same natural voice on every device.

- **Cached everywhere.** Clips are cached on the server, in memory and in the browser's Cache Storage. Alert phrases for nearby hazards are **pre-loaded** as you approach.
- **Never silent.** If the network is slow, the clip for a danger alert gets 1.5 s at most. After that, the phone's own voice says it instead, so an alert is never late.
- **Optional.** Without a cloud key, the app automatically picks the most natural Spanish voice on the device.

<br />

### Accessibility first

- 🔊 Every screen announces itself and speaks its options when they receive focus.
- 👆 Large touch targets on the accessibility screens (60 px buttons).
- 🎯 A visible focus ring, `role="switch"` and `radiogroup` semantics, and `aria-live` status messages.
- 🌀 Smooth micro-animations that are **disabled automatically** when the system's *Reduce motion* setting is on.
- 📱 Wake Lock keeps the screen on during navigation, so GPS and voice keep working.

<br />

### Tech stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router 7 · React Leaflet · Turf.js · Lucide icons |
| **Backend** | Node.js · Express 5 · TypeScript · `pg` · `@hapi/boom` |
| **Database** | PostgreSQL + PostGIS (geography, SRID 4326) on Supabase |
| **Auth & Realtime** | Supabase Auth (JWT + refresh tokens) · Supabase Realtime |
| **Voice** | Web Speech API · Azure AI Speech / Google Cloud TTS (optional) |
| **Hosting** | Vercel (frontend and serverless API) |

<br />

### Architecture

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#EEF4FF','primaryTextColor':'#1E293B','primaryBorderColor':'#296BFF','lineColor':'#296BFF','fontFamily':'Inter, Segoe UI, sans-serif'}}}%%
flowchart TB
    subgraph Phone["📱 Browser / phone"]
        UI["React app<br/>(map, navigation engine, voice)"]
        GPS["GPS · Kalman filter"]
        Cache["Cache Storage<br/>(voice clips)"]
    end

    subgraph API["⚙️ Express API (Vercel)"]
        Auth["Auth middleware<br/>JWT + roles"]
        Routes["reports · alerts · locations<br/>users · settings · tts"]
    end

    subgraph Supa["🟦 Supabase"]
        PG[("PostgreSQL + PostGIS<br/>RLS enabled")]
        SAuth["Auth"]
        RT["Realtime"]
    end

    TTS["🗣️ Azure / Google TTS"]

    GPS --> UI
    UI <-->|REST + Bearer token| Auth --> Routes
    Routes --> PG
    Auth --> SAuth
    Routes --> TTS
    RT -->|live updates| UI
    UI <--> Cache
```

<br />

### Getting started

**Requirements:** Node.js 20+, and a Supabase project with the PostGIS extension enabled.

```bash
# 1. Clone
git clone https://github.com/DaliaLopez/SafeSteps.git
cd SafeSteps

# 2. Backend
cd server
cp .env.example .env      # fill in your values
npm install
npm run dev               # http://localhost:3000

# 3. Frontend (in a new terminal)
cd client
cp .env.example .env      # VITE_API_URL=http://localhost:3000/api
npm install
npm run dev               # http://localhost:5173
```

**Database.** Create the tables described in [`server/database.md`](server/database.md).
Then run the migrations in the Supabase **SQL Editor**, in order:

| File | Purpose |
|---|---|
| [`001_alerts_report_link.sql`](server/migrations/001_alerts_report_link.sql) | Links each alert to its report, cleans up legacy data, and adds spatial indexes. |
| [`002_enable_rls.sql`](server/migrations/002_enable_rls.sql) | Turns on Row Level Security, so the public anon key can only *read* the tables used for realtime. |

> 📍 Geolocation only works over **HTTPS** (or `localhost`).
> To test on a phone, use the deployed site or an HTTPS tunnel, and walk outdoors.

**Scripts**

| | `client/` | `server/` |
|---|---|---|
| `npm run dev` | Vite dev server | API with hot reload (nodemon) |
| `npm run build` | Type-check + production build | Compile TypeScript |
| `npm run lint` | ESLint | ESLint |

<br />

### Environment variables

<details>
<summary><b>Backend</b> — <code>server/.env</code></summary>

| Variable | Description |
|---|---|
| `PORT` | API port (default `3000`) |
| `NODE_ENV` | `development` or `production` |
| `DB_HOST` · `DB_PORT` · `DB_USER` · `DB_PASSWORD` · `DB_NAME` | Supabase Postgres connection (pooler) |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key. **Backend only, never in the frontend.** |
| `TTS_PROVIDER` | `azure` or `google`. Leave empty to use only the device voices. |
| `TTS_VOICE` | Optional. Defaults to `es-CO-SalomeNeural` (Azure) or `es-US-Neural2-A` (Google). |
| `AZURE_SPEECH_KEY` · `AZURE_SPEECH_REGION` | Azure AI Speech credentials. The free tier includes 0.5 M characters per month. |
| `GOOGLE_TTS_API_KEY` | Google Cloud Text-to-Speech API key |

</details>

<details>
<summary><b>Frontend</b> — <code>client/.env</code></summary>

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend URL, ending in `/api` |
| `VITE_SUPABASE_URL` | Supabase project URL (used for realtime updates) |
| `VITE_SUPABASE_KEY` | The **anon / publishable** key, never the service role |

</details>

<br />

### Project structure

```
SafeSteps/
├── client/                     # React app
│   └── src/
│       ├── components/
│       │   ├── ui/             # Design system: Page, Card, Button, Field, Choice, BottomNav…
│       │   ├── map/            # MapView, user location, zone drawing, GPS banner
│       │   └── …               # Role-specific components
│       ├── features/           # Screens: auth, admin, student, accessibility
│       ├── hooks/              # useNavigationEngine, useGeolocation, useActiveAlerts…
│       ├── providers/          # Geolocation, locations, feedback (toasts and dialogs)
│       ├── services/           # API, session, speech engine, cloud voice
│       └── utils/              # Geo math, Kalman filter, alert messages, zones
├── server/                     # Express API
│   ├── src/
│   │   ├── features/           # auth · users · reports · alerts · locations · notifications · tts
│   │   ├── modules/            # accessibility-settings
│   │   └── middlewares/        # auth (JWT + roles) · errors
│   ├── migrations/             # SQL migrations for Supabase
│   └── database.md             # Schema and queries
└── docs/                       # README assets
```

<br />

### Security

- Every API route except login, registration and session refresh requires a valid Supabase JWT.
- Roles are always read from the database, never trusted from the client.
- Users can only read or edit their own data. Administrator actions require the `admin` role.
- **Row Level Security** blocks direct writes to the database with the public anon key.
- Public sign-up is limited to `student` and `accessibility` accounts.
- The text-to-speech endpoint is rate-limited per user to protect the provider quota.

<br />

### Deployment

Both apps are ready for **Vercel**.
`server/vercel.json` runs the API as a serverless function, and `client/vercel.json` handles routing for the single-page app.
Set the environment variables above in each Vercel project, then redeploy.

<br />

<div align="right"><a href="#-english">⬆ Back to top</a></div>

<br />

---

<br />

## 🇨🇴 Español

### Contenido

- [¿Qué es SafeSteps?](#qué-es-safesteps)
- [Cómo funciona](#cómo-funciona)
- [Funciones por rol](#funciones-por-rol)
- [Alertas precisas y confiables](#alertas-precisas-y-confiables)
- [Una voz natural en todos los celulares](#una-voz-natural-en-todos-los-celulares)
- [Accesibilidad primero](#accesibilidad-primero)
- [Tecnologías](#tecnologías)
- [Arquitectura](#arquitectura)
- [Cómo empezar](#cómo-empezar)
- [Variables de entorno](#variables-de-entorno)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Seguridad](#seguridad)
- [Despliegue](#despliegue)

<br />

### ¿Qué es SafeSteps?

**SafeSteps** ayuda a personas ciegas o con baja visión a moverse con seguridad por el campus universitario.
Los estudiantes reportan los peligros que encuentran (un escalón roto, una rampa resbalosa, un camino bloqueado).
Un administrador verifica cada reporte, y los peligros aprobados aparecen en un mapa en tiempo real.
Así, mientras una persona ciega camina, la app **le avisa con una frase corta y una vibración** antes de llegar al obstáculo.

> *"¡Peligro! Escalera dañada a 8 metros."*
> El aviso se escucha en unos 2 segundos. Con un toque se puede pedir el detalle.

<br />

### Cómo funciona

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#EEF4FF','primaryTextColor':'#1E293B','primaryBorderColor':'#296BFF','lineColor':'#296BFF','fontFamily':'Inter, Segoe UI, sans-serif'}}}%%
flowchart LR
    A["🎓 Estudiante<br/>reporta un peligro"] --> B["🛡️ Admin<br/>lo verifica"]
    B -->|Aprobado| C["🗺️ La alerta aparece<br/>en el mapa"]
    C --> D["🦯 Persona ciega<br/>camina cerca"]
    D --> E["🔊 Voz + 📳 vibración<br/>antes de llegar"]
    B -->|Rechazado| F["❌ Descartado"]
    C -->|Solucionado| G["✅ El admin lo resuelve<br/>y la alerta desaparece"]
```

| | Paso | Qué pasa |
|:-:|---|---|
| **1** | **Reportar** | El estudiante marca el punto exacto en el mapa (o usa su GPS) y elige el tipo de problema y el nivel de riesgo. |
| **2** | **Verificar** | El admin lo aprueba o lo rechaza. Al aprobarlo se crea una alerta en el punto exacto del reporte. |
| **3** | **Navegar** | La persona ciega inicia la navegación. El celular sigue su posición en tiempo real y mantiene la pantalla encendida. |
| **4** | **Avisar** | Al acercarse a un peligro, SafeSteps dice un mensaje corto y vibra. Solo lo hace cuando el GPS es suficientemente preciso. |
| **5** | **Resolver** | Cuando se arregla el problema, el admin lo marca como solucionado y desaparece para todos al instante. |

<br />

### Funciones por rol

<table>
<tr>
<th width="33%">🦯 Persona con discapacidad</th>
<th width="33%">🎓 Estudiante</th>
<th width="33%">🛡️ Administrador</th>
</tr>
<tr valign="top">
<td>

- Navegación en tiempo real con avisos por voz
- Patrones de vibración: suave, media, fuerte
- Elección de la distancia de aviso (5–20 m)
- Botón "Repetir información"
- Voz natural en la nube o una voz del celular
- Aviso de edificios, rampas y baños (opcional)
- Cada pantalla se lee al recorrerla

</td>
<td>

- Reportar peligros con un pin exacto o con el GPS
- Tipo de problema, nivel de riesgo y descripción
- Seguimiento: pendientes, aprobados, rechazados
- Mapa en vivo de peligros verificados
- Estadísticas personales

</td>
<td>

- Aprobar o rechazar reportes en tiempo real
- Resolver alertas cuando se arregla el problema
- Dibujar zonas del campus (edificios, rampas, baños…) como polígonos en el mapa
- Historial de actividad y estadísticas

</td>
</tr>
</table>

> Solo se pueden crear cuentas de **Estudiante** o **Persona con discapacidad**.
> Las cuentas de administrador se asignan directamente en la base de datos.

<br />

### Alertas precisas y confiables

El GPS del celular es ruidoso: puede saltar entre 5 y 10 m, y bajo techo suele recurrir al WiFi o a las antenas, con 40 a 80 m de error.
Un aviso que salta cuando todavía estás lejos es peor que no tener aviso.
SafeSteps procesa la ubicación en capas, ajustadas simulando miles de recorridos con GPS ruidoso:

| Capa | Qué hace |
|---|---|
| **Un solo GPS compartido** | Un único `watchPosition` de alta precisión para toda la app, así todas las pantallas ven la misma posición. Se reinicia solo si se congela o al volver a la app. |
| **Descarte de saltos** | Ignora saltos imposibles para alguien que camina (más de 10 m/s). También ignora lecturas muy imprecisas cuando hay una buena reciente. |
| **Filtro de Kalman** | Suaviza la posición y pondera cada lectura según su precisión. |
| **Compuerta de precisión** | Si el error supera *distancia de aviso + 15 m* (máximo 25 m), las alertas se pausan y se avisa que la señal GPS es débil. |
| **Radio adaptativo** | El radio de aviso crece un poco según la incertidumbre y la velocidad al caminar, como máximo 8 m. Así el aviso llega a tiempo y no cuando ya estás encima. |
| **Histéresis** | Un mismo peligro no se repite hasta que te alejas y vuelves, o cada minuto si así lo eliges. |
| **El más cercano primero** | Se anuncia solo el peligro más cercano, para que los mensajes nunca se pisen. |

<br />

### Una voz natural en todos los celulares

Las voces robóticas cansan, y cada celular trae voces distintas.
SafeSteps puede generar la voz en la nube con una **voz neuronal**: *Salomé, español de Colombia*, de Azure AI Speech, o Google Cloud TTS.
Así suena igual y natural en todos los dispositivos.

- **Guardada en caché.** Los audios se guardan en el servidor, en memoria y en el Cache Storage del navegador. Las frases de los peligros cercanos se **precargan** al acercarte.
- **Nunca en silencio.** Si la red está lenta, el audio de una alerta de peligro tiene como máximo 1,5 s. Pasado ese tiempo la dice la voz del celular, así el aviso nunca llega tarde.
- **Opcional.** Sin una clave de la nube, la app escoge sola la voz en español más natural del dispositivo.

<br />

### Accesibilidad primero

- 🔊 Cada pantalla se presenta y lee sus opciones al recibir el foco.
- 👆 Botones grandes en las pantallas de accesibilidad (60 px).
- 🎯 Foco visible, semántica `role="switch"` y `radiogroup`, y mensajes de estado con `aria-live`.
- 🌀 Microanimaciones suaves que **se desactivan solas** si está activado *Reducir movimiento* en el sistema.
- 📱 Wake Lock mantiene la pantalla encendida durante la navegación, para que el GPS y la voz sigan funcionando.

<br />

### Tecnologías

| Capa | Tecnologías |
|---|---|
| **Frontend** | React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router 7 · React Leaflet · Turf.js · íconos Lucide |
| **Backend** | Node.js · Express 5 · TypeScript · `pg` · `@hapi/boom` |
| **Base de datos** | PostgreSQL + PostGIS (geography, SRID 4326) en Supabase |
| **Autenticación y tiempo real** | Supabase Auth (JWT + refresh tokens) · Supabase Realtime |
| **Voz** | Web Speech API · Azure AI Speech / Google Cloud TTS (opcional) |
| **Hosting** | Vercel (frontend y API serverless) |

<br />

### Arquitectura

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#EEF4FF','primaryTextColor':'#1E293B','primaryBorderColor':'#296BFF','lineColor':'#296BFF','fontFamily':'Inter, Segoe UI, sans-serif'}}}%%
flowchart TB
    subgraph Phone["📱 Navegador / celular"]
        UI["App React<br/>(mapa, motor de navegación, voz)"]
        GPS["GPS · filtro de Kalman"]
        Cache["Cache Storage<br/>(audios de voz)"]
    end

    subgraph API["⚙️ API Express (Vercel)"]
        Auth["Middleware de autenticación<br/>JWT + roles"]
        Routes["reports · alerts · locations<br/>users · settings · tts"]
    end

    subgraph Supa["🟦 Supabase"]
        PG[("PostgreSQL + PostGIS<br/>RLS activado")]
        SAuth["Auth"]
        RT["Realtime"]
    end

    TTS["🗣️ Azure / Google TTS"]

    GPS --> UI
    UI <-->|REST + token Bearer| Auth --> Routes
    Routes --> PG
    Auth --> SAuth
    Routes --> TTS
    RT -->|cambios en vivo| UI
    UI <--> Cache
```

<br />

### Cómo empezar

**Requisitos:** Node.js 20 o superior, y un proyecto de Supabase con la extensión PostGIS activada.

```bash
# 1. Clonar
git clone https://github.com/DaliaLopez/SafeSteps.git
cd SafeSteps

# 2. Backend
cd server
cp .env.example .env      # completa tus valores
npm install
npm run dev               # http://localhost:3000

# 3. Frontend (en otra terminal)
cd client
cp .env.example .env      # VITE_API_URL=http://localhost:3000/api
npm install
npm run dev               # http://localhost:5173
```

**Base de datos.** Crea las tablas descritas en [`server/database.md`](server/database.md).
Después ejecuta las migraciones en el **SQL Editor** de Supabase, en orden:

| Archivo | Para qué sirve |
|---|---|
| [`001_alerts_report_link.sql`](server/migrations/001_alerts_report_link.sql) | Enlaza cada alerta con su reporte, limpia datos heredados y agrega índices espaciales. |
| [`002_enable_rls.sql`](server/migrations/002_enable_rls.sql) | Activa Row Level Security, así la clave pública (anon) solo puede *leer* las tablas que se usan en tiempo real. |

> 📍 La geolocalización solo funciona con **HTTPS** (o en `localhost`).
> Para probar en el celular, usa el sitio desplegado o un túnel HTTPS, y camina al aire libre.

**Scripts**

| | `client/` | `server/` |
|---|---|---|
| `npm run dev` | Servidor de desarrollo de Vite | API con recarga automática (nodemon) |
| `npm run build` | Revisión de tipos + build de producción | Compilar TypeScript |
| `npm run lint` | ESLint | ESLint |

<br />

### Variables de entorno

<details>
<summary><b>Backend</b> — <code>server/.env</code></summary>

| Variable | Descripción |
|---|---|
| `PORT` | Puerto de la API (por defecto `3000`) |
| `NODE_ENV` | `development` o `production` |
| `DB_HOST` · `DB_PORT` · `DB_USER` · `DB_PASSWORD` · `DB_NAME` | Conexión a Postgres de Supabase (pooler) |
| `SUPABASE_URL` | URL del proyecto de Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave service role. **Solo en el backend, nunca en el frontend.** |
| `TTS_PROVIDER` | `azure` o `google`. Déjalo vacío para usar solo las voces del celular. |
| `TTS_VOICE` | Opcional. Por defecto `es-CO-SalomeNeural` (Azure) o `es-US-Neural2-A` (Google). |
| `AZURE_SPEECH_KEY` · `AZURE_SPEECH_REGION` | Credenciales de Azure AI Speech. La capa gratuita incluye 0,5 millones de caracteres al mes. |
| `GOOGLE_TTS_API_KEY` | Clave de la API de Google Cloud Text-to-Speech |

</details>

<details>
<summary><b>Frontend</b> — <code>client/.env</code></summary>

| Variable | Descripción |
|---|---|
| `VITE_API_URL` | URL del backend, terminada en `/api` |
| `VITE_SUPABASE_URL` | URL del proyecto de Supabase (para las actualizaciones en tiempo real) |
| `VITE_SUPABASE_KEY` | La clave **anon / publishable**, nunca la service role |

</details>

<br />

### Estructura del proyecto

```
SafeSteps/
├── client/                     # App React
│   └── src/
│       ├── components/
│       │   ├── ui/             # Sistema de diseño: Page, Card, Button, Field, Choice, BottomNav…
│       │   ├── map/            # Mapa, ubicación del usuario, dibujo de zonas, estado del GPS
│       │   └── …               # Componentes por rol
│       ├── features/           # Pantallas: auth, admin, estudiante, accesibilidad
│       ├── hooks/              # useNavigationEngine, useGeolocation, useActiveAlerts…
│       ├── providers/          # Geolocalización, zonas, avisos y diálogos
│       ├── services/           # API, sesión, motor de voz, voz en la nube
│       └── utils/              # Cálculos geográficos, filtro de Kalman, mensajes, zonas
├── server/                     # API Express
│   ├── src/
│   │   ├── features/           # auth · users · reports · alerts · locations · notifications · tts
│   │   ├── modules/            # accessibility-settings
│   │   └── middlewares/        # autenticación (JWT + roles) · errores
│   ├── migrations/             # Migraciones SQL para Supabase
│   └── database.md             # Esquema y consultas
└── docs/                       # Recursos del README
```

<br />

### Seguridad

- Todas las rutas de la API, salvo inicio de sesión, registro y renovación de sesión, exigen un JWT válido de Supabase.
- El rol se lee siempre de la base de datos; nunca se confía en lo que envía el cliente.
- Cada usuario solo puede ver o editar sus propios datos. Las acciones de administración exigen el rol `admin`.
- **Row Level Security** impide escribir directamente en la base de datos con la clave pública.
- El registro público solo permite cuentas `student` y `accessibility`.
- La voz en la nube tiene un límite de uso por usuario para proteger la cuota del proveedor.

<br />

### Despliegue

Ambas apps están listas para **Vercel**.
`server/vercel.json` ejecuta la API como función serverless, y `client/vercel.json` maneja las rutas de la app de una sola página.
Configura las variables de entorno anteriores en cada proyecto de Vercel y vuelve a desplegar.

<br />

<div align="right"><a href="#-español">⬆ Volver arriba</a></div>

<br />

---

<div align="center">

<img src="client/src/assets/LogoAzul.png" alt="" width="40" />

<sub>Made with 💙 so that everyone can walk the campus safely · Hecho con 💙 para que todos caminen el campus con seguridad</sub>

</div>
