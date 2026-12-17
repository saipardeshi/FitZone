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

Option A, Docker Desktop (start Docker Desktop first; it needs WSL 2, which `wsl --install` sets up with admin rights and a reboot):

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

Option C, no Docker and no admin rights: download the Windows x64 **zip** of MongoDB Community Server from mongodb.com/try/download/community, copy `bin\mongod.exe` out of it into `%LOCALAPPDATA%\FitZone\mongodb\bin\` (you can delete the rest of the zip), and create a data folder once:

```powershell
New-Item -ItemType Directory -Force "$env:LOCALAPPDATA\FitZone\mongodb\data"
```

Then start it whenever you use FitZone (keep that window open):

```powershell
& "$env:LOCALAPPDATA\FitZone\mongodb\bin\mongod.exe" --dbpath "$env:LOCALAPPDATA\FitZone\mongodb\data" --bind_ip 127.0.0.1 --port 27017
```

### 2.2 Set your Claude API key

This lasts for the current PowerShell window:

```powershell
$env:ANTHROPIC_API_KEY = "sk-ant-...your key..."
```

To keep it permanently (new windows pick it up):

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

Look for `Started FitZoneApplication` and `Food database ready: 15 built-in foods`.
The built-in foods come from `backend/src/main/resources/seed/foods.json`: edit that file to change the list.
On the next start, foods you added there appear, changed ones are updated and removed ones disappear
(your custom foods and saved meals are not touched).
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

Open http://localhost:5173. There is no login: the app opens straight on the dashboard.

> **No login, so keep it private.** The backend only accepts connections from this computer (`server.address=127.0.0.1`). Your phone reaches it through the frontend dev server (3.2), so only use `--host` on a Wi-Fi network you trust: anyone on it could open the app and use your Claude credits. To use FitZone from anywhere, deploy it with a password (section 7).

The dev server forwards every `/api/...` request to the backend on `127.0.0.1:8080`, so the browser only ever talks to one address. If the backend is not running you'll see "Can't reach the FitZone server".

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
| `FITZONE_AI_MODEL` | `claude-opus-5-5` | Claude model |
| `FITZONE_AI_EFFORT` | `medium` | `low` is faster/cheaper, `high` more thorough |
| `FITZONE_ZONE` | `Asia/Kolkata` | Time zone that defines "today" |
| `PORT` | `8080` | HTTP port |
| `FITZONE_PASSWORD` | (empty) | App password. Empty = no password screen (your own computer). **Required when FitZone is online**: 8+ characters, asked once per device, lasts 30 days. Changing it logs every device out |
| `FITZONE_BIND_ADDRESS` | `127.0.0.1` | Who can reach the API. Keep the default unless a password is set (the Docker image uses `0.0.0.0`) |
| `FITZONE_ALLOWED_HOSTS` | `localhost,127.0.0.1,::1` | Host names the API answers to (blocks DNS-rebinding attacks). `*` = any, only allowed with a password |
| `FITZONE_FORWARD_HEADERS` | `none` | `native` behind a hosting platform's proxy (the Docker image sets it), so wrong-password limits apply per visitor |

---

## 5. API

On your own computer there is no login. Online, with `FITZONE_PASSWORD` set, every call except `GET /api/health` and `/api/access` (the password screen) also needs `Authorization: Bearer <token>`. Every call except `GET /api/health` must send the header `X-FitZone: 1` (the web app does this). Other websites can't add that header, so they can't use the API through your browser. With curl:

```powershell
curl.exe -H "X-FitZone: 1" "http://localhost:8080/api/summary"
```

Dates are `YYYY-MM-DD`. Errors are JSON: `{ "status": 400, "detail": "...", "fieldErrors": { ... } }`.

| Area | Endpoints |
|---|---|
| Health | `GET /api/health` |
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
    ├── App.jsx             Routes, lazy-loaded pages, providers
    ├── index.css           Design system: colours, fonts, glass cards, grain, skeletons, form fields
    ├── lib/                No UI here
    │   ├── api.js          Every backend call, readable error messages
    │   ├── queries.js      TanStack Query hooks, and which screens refresh after a save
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

---

## 7. Deploy online (Render + MongoDB Atlas, both free)

The `Dockerfile` builds one container: the Spring Boot API also serves the built React app, so there is one address and no CORS. `render.yaml` tells Render how to run it. Any other Docker host works too: set the same environment variables.

> **Free plan limits:** Render's free service sleeps after 15 minutes without visitors; the first visit after that takes about a minute. Atlas's free cluster holds 512 MB, years of data for one person.

### 7.1 Database: MongoDB Atlas

1. Sign up at **mongodb.com/cloud/atlas/register**.
2. **Create a cluster**: choose **Free (M0)**, provider **AWS**, region **Singapore (ap-southeast-1)**, then **Create Deployment**.
3. **Database user**: pick a username and click **Autogenerate Secure Password** (letters and digits only, so the connection string stays valid). Copy the password somewhere safe, then **Create Database User**.
4. **Network Access**: add IP address **0.0.0.0/0** ("Allow access from anywhere"). Render's free plan has no fixed address; the database user's password still protects the data.
5. **Connect → Drivers**: copy the connection string, put your password in place of `<db_password>` and add `fitzone` right after `.mongodb.net/`:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/fitzone?retryWrites=true&w=majority&appName=Cluster0`

### 7.2 App: Render

1. Sign up at **render.com** with your GitHub account.
2. **New + → Blueprint**, connect GitHub and choose the **FitZone** repository (branch `main`).
3. Render reads `render.yaml` and asks for two values:
   - `MONGODB_URI`: the connection string from 7.1 step 5
   - `FITZONE_PASSWORD`: the password you will type to open FitZone (8+ characters; a short sentence is easy to remember and hard to guess)
4. **Deploy Blueprint**. The first build takes about 5–10 minutes; the log ends with `Started FitZoneApplication`.
5. Open the address at the top of the service page (`https://fitzone-xxxx.onrender.com`), enter your password, and set up your profile.
6. Optional, AI features: service → **Environment** → add `ANTHROPIC_API_KEY` → **Save, rebuild and deploy**.

On a phone, open the address and use **Add to Home Screen** to install FitZone as an app. Every push to `main` redeploys automatically.
