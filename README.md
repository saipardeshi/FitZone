# FitZone

A daily gym, nutrition and expense tracker for one user, with AI features powered by Claude.

| Part | Stack | Status |
|---|---|---|
| `backend/` | Spring Boot 4.2 (Java 21), MongoDB, Claude API (official Anthropic Java SDK) | Step 1: done |
| `frontend/` | React 19 + Vite 8, Tailwind 4, Recharts, Motion (Framer Motion), TanStack Query, PWA | Step 2: done (3D + GSAP come in step 3) |

---

## 1. Prerequisites

- **Java 21** and **Maven 3.9+** (`java -version`, `mvn -v`)
- **MongoDB** running on `localhost:27017` (Docker or a local install, see below)
- **Node.js 20.19+ or 22.12+** for the frontend (`node -v`)
- A **Claude API key** for the AI features (everything else works without it)

## 2. Run the backend (PowerShell, one command at a time)

### 2.1 Start MongoDB

Option A, Docker Desktop (start Docker Desktop first):

```powershell
docker run -d --name fitzone-mongo -p 27017:27017 -v fitzone-mongo-data:/data/db mongo:8
```

Next time you only need:

```powershell
docker start fitzone-mongo
```

Option B, install MongoDB Community Server as a Windows service:

```powershell
winget install MongoDB.Server
```

### 2.2 Set secrets as environment variables

These last for the current PowerShell window:

```powershell
$env:ANTHROPIC_API_KEY = "sk-ant-...your key..."
```

```powershell
$env:FITZONE_PASSWORD = "choose-a-password"
```

Generate a JWT signing secret (keeps you logged in across restarts):

```powershell
$b = New-Object byte[] 48; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); $env:FITZONE_JWT_SECRET = [Convert]::ToBase64String($b)
```

To keep a variable permanently (new windows pick it up):

```powershell
[Environment]::SetEnvironmentVariable("ANTHROPIC_API_KEY", "sk-ant-...your key...", "User")
```

> No API key? Run `ant auth login` (Anthropic CLI, browser sign-in) instead; the backend picks those credentials up automatically when `ANTHROPIC_API_KEY` is empty. If you use Claude Code on the same machine and it warns that its own `/login` is expiring, run `/login` there first.

### 2.3 Start the API

```powershell
cd backend
```

```powershell
mvn spring-boot:run
```

Look for `Started FitZoneApplication` and `Food database ready: 77 built-in foods`.
The API runs on http://localhost:8080.

### 2.4 Run the tests

```powershell
mvn test
```

---

## 3. Run the frontend (PowerShell, one command at a time)

Keep the backend running in its own window, then open a second PowerShell window in the `FitZone` folder.

### 3.1 Install and start

```powershell
cd frontend
```

```powershell
npm install
```

```powershell
npm run dev
```

Open http://localhost:5173 and log in with `FITZONE_USERNAME` / `FITZONE_PASSWORD` (default `admin` / `fitzone123`).

The dev server forwards every `/api/...` request to `http://localhost:8080`, so the browser only ever talks to one address and no CORS setup is needed. If the backend is not running you'll see "Can't reach the FitZone server".

### 3.2 Open it on your phone (same Wi-Fi)

```powershell
npm run dev -- --host
```

Vite prints a `Network:` address such as `http://192.168.1.20:5173`; open that on the phone. If it doesn't load, allow Node.js through Windows Firewall for private networks.

### 3.3 Production build and install as an app (PWA)

```powershell
npm run build
```

```powershell
npm run preview
```

Open http://localhost:4173. The production build registers a service worker, so the app shell loads offline and Chrome/Edge show an **Install** icon in the address bar (on Android: menu > *Add to Home screen*). Logging data still needs the backend.

Browsers only allow installing from `localhost` or `https://`. To install on a phone, serve the `dist/` folder over HTTPS (any static host) with `/api` proxied to the backend.

### 3.4 Lint

```powershell
npm run lint
```

### 3.5 Regenerate the app icons (only if you change `public/logo.svg`)

```powershell
npm run icons
```

---

## 4. Configuration

All settings are in `backend/src/main/resources/application.properties`. Secrets come from environment variables:

| Variable | Default | Purpose |
|---|---|---|
| `MONGODB_URI` | `mongodb://localhost:27017/fitzone` | Database (works with MongoDB Atlas too) |
| `ANTHROPIC_API_KEY` | (empty) | Claude API key, used only on the server |
| `FITZONE_USERNAME` / `FITZONE_PASSWORD` | `admin` / `fitzone123` | The single login |
| `FITZONE_JWT_SECRET` | random per start | Signs login tokens (7-day expiry) |
| `FITZONE_AI_MODEL` | `claude-opus-5-5` | Claude model |
| `FITZONE_AI_EFFORT` | `medium` | `low` is faster/cheaper, `high` more thorough |
| `FITZONE_ZONE` | `Asia/Kolkata` | Time zone that defines "today" |
| `FITZONE_CORS_ORIGINS` | `http://localhost:5173,...` | Frontend URLs allowed to call the API |
| `PORT` | `8080` | HTTP port |

---

## 5. API

Every `/api/**` call except login and health needs `Authorization: Bearer <token>`.
Dates are `YYYY-MM-DD`. Errors are JSON: `{ "status": 400, "detail": "...", "fieldErrors": { ... } }`.

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/health` (public) |
| Profile & goals | `GET /api/profile`, `PUT /api/profile`, `POST /api/profile/calculate` (BMR/TDEE preview) |
| Foods | `GET /api/foods?q=`, `GET /api/foods/{id}`, `GET /api/foods/{id}/nutrition?quantity=`, `POST/PUT/DELETE /api/foods` (custom foods) |
| Meals | `GET /api/meals?date=` or `?from=&to=`, `GET/POST/PUT/DELETE /api/meals[/{id}]` |
| Workouts | `GET /api/workouts?date=`, CRUD, `GET /api/workouts/previous?exercise=`, `GET /api/workouts/exercise-names` |
| Expenses | `GET /api/expenses?date=` / `?month=2026-12`, CRUD, `GET /api/expenses/totals?date=` |
| Weight | `GET /api/weights?from=&to=`, `PUT /api/weights/{date}`, `DELETE /api/weights/{date}` |
| Dashboard | `GET /api/summary?date=` |
| Reports | `GET /api/reports?range=week\|month&date=`, `GET /api/reports/calendar?month=`, `GET /api/reports/achievements` |
| CSV export | `GET /api/export/{meals\|workouts\|expenses\|weights}.csv?from=&to=` |
| AI | `GET /api/ai/status`, `POST /api/ai/meal-parse` (JSON text or multipart photo), `POST /api/ai/coach`, `GET /api/ai/weekly-insight?date=&refresh=`, `GET /api/ai/workout-suggestion?date=&refresh=` |

### Data model (MongoDB collections)

`profile`, `food_items`, `meal_logs`, `workout_logs`, `expenses`, `weight_logs`, `ai_insights`.
Every log has a `date` stored as a `"YYYY-MM-DD"` string, so everything links by day.

### How the AI features work

- Claude is called only from the backend (`ai/ClaudeClient.java`). The browser never sees the key.
- Each feature asks for **structured output**: a Java record defines the JSON shape, the API constrains Claude's answer to it, and the backend then validates ranges and sizes before replying.
- **Meal logger:** Claude identifies foods and portions; foods that match the built-in database get their nutrition recalculated from the database, so the same food always gets the same numbers. Nothing is saved until you confirm.
- **Coach:** every message includes today's intake, remaining macros, workouts, the last 7 days and your goals.
- **Weekly insight / workout suggestion:** saved per date, so reopening a screen doesn't cost another AI call. Pass `refresh=true` to regenerate.
- **Refusal fallback** (`fitzone.ai.refusal-fallback=true`, a beta API feature): if Claude's safety filters decline a request, the API retries it on a fallback model. Set it to `false` to turn it off.
- Each AI call is billed to your Claude account. `FITZONE_AI_EFFORT=low` makes calls faster and cheaper; the backend log shows input/output tokens per call.

---

## 6. Frontend structure

```
frontend/
├── index.html              App shell, PWA meta tags
├── vite.config.js          Tailwind, PWA (manifest + service worker), /api proxy to :8080
├── public/                 logo.svg and the generated app icons
└── src/
    ├── main.jsx            Fonts, global CSS, <App/>
    ├── App.jsx             Routes, login guard, lazy-loaded pages, providers
    ├── index.css           Design system: colours, fonts, glass cards, grain, skeletons, form fields
    ├── lib/                No UI here
    │   ├── api.js          Every backend call, login token, readable error messages
    │   ├── queries.js      TanStack Query hooks, and which screens refresh after a save
    │   ├── auth.jsx        Login state, auto-logout when the token expires
    │   ├── selected-date.jsx  The day being viewed, shared by Home/Food/Workout/Expense
    │   ├── constants.js    Meal types, body parts, expense categories, chart colours
    │   ├── foodRows.js     Meal item maths (rescale macros when the quantity changes)
    │   └── dates.js, format.js, hooks.js, image.js
    ├── components/
    │   ├── ui/             Button, Card, Sheet (bottom sheet / dialog), Toast, ProgressRing,
    │   │                   AnimatedNumber, DatePicker, fields, chips, empty/error states
    │   ├── charts/         Recharts wrappers, calendar heatmap, tooltip
    │   ├── layout/         AppShell: sidebar (desktop), top bar + bottom nav (mobile), page transitions
    │   └── Logo.jsx, DumbbellLoader.jsx
    ├── features/           Pieces of one area: meals/, workouts/, expenses/, reports/, body/
    └── pages/              One file per screen
```

### Design system in brief

- **Colours** (`index.css`, `@theme`): background `#0A0A0F`, lime `#C6FF3D` for progress and the main action, orange `#FF7A1A` as the second accent. Protein / carbs / fats and the six expense categories have fixed colours, checked for colour-blind contrast on the dark background, and always appear with a label.
- **Type:** Inter for text, Barlow Condensed (bold, uppercase) for headings and big numbers.
- **Surfaces:** `glass` / `glass-strong` utilities (blur, 1px light border, inner glow), film grain and soft ambient glows behind everything.
- **Motion:** page transitions, counters, rings and taps use Motion; all of it calms down when the OS "reduce motion" setting is on.
- **Charts:** hover tooltips, dashed goal lines, and a *Table* toggle on every chart for exact numbers.
