# CivicAI — AI-Powered Civic Issue Reporting & Resolution Platform

> **Photo → AI detection → severity/priority → GPS → ward → department routing → authority notification → live status tracking.**

CivicAI is a full-stack web application that lets citizens photograph civic problems (potholes, garbage, water leaks, broken streetlights, etc.) and routes them automatically to the right government department using AI image analysis, geospatial ward detection, and real-time notifications.

**Everything works without paid credentials.** A local heuristic AI fallback and local disk image storage mean the entire pipeline can be demonstrated without a Gemini API key or Cloudinary account.

---

## Table of Contents

1. [Features](#1-features)
2. [Architecture](#2-architecture)
3. [Tech Stack](#3-tech-stack)
4. [Folder Structure](#4-folder-structure)
5. [Prerequisites](#5-prerequisites)
6. [Installation](#6-installation)
7. [Environment Configuration](#7-environment-configuration)
8. [Database Setup](#8-database-setup)
9. [Running the Application](#9-running-the-application)
10. [API Documentation](#10-api-documentation)
11. [Demo Accounts](#11-demo-accounts)
12. [Production Build](#12-production-build)
13. [Deployment](#13-deployment)
14. [Troubleshooting](#14-troubleshooting)
15. [Security Notes](#15-security-notes)
16. [Known Limitations](#16-known-limitations)
CivicAI lets a citizen photograph a civic problem (pothole, garbage, water
leak, broken streetlight, etc.) and automatically:

**Photo → AI detection → severity/priority → GPS → ward/constituency →
department routing → authority notification → live status tracking.**

This is a real, working full-stack application (not a static mockup):
React/Vite frontend, Node/Express backend, MongoDB, Socket.IO real-time
updates, and Google Gemini for image analysis, with safe local fallbacks
for every paid service so the whole pipeline can be demoed without any
credentials configured.

---

## 1. Features

<<<<<<< HEAD
### 🏙️ Citizen
- Register / login with JWT-secured authentication
- Report a civic issue: camera capture or file upload
- GPS auto-detection with manual fallback map pin
- AI image analysis preview (Gemini or local heuristic) — confirm or edit before submitting
- Complaint history with live status tracking
- Upvote & comment on any complaint
- Real-time in-app notifications via Socket.IO

### 🏛️ Authority (Government Officers)
- Dashboard of complaints assigned to their department/ward
- Accept → Start Work → Resolve workflow with optional resolution photo and note
- Analytics charts for their assigned complaints

### 🔧 Admin
- Full complaint list with filters (category, status, priority, department, date range)
- Manage departments — the category → department routing table (fully configurable, not hardcoded)
- Manage users and roles
- System-wide analytics: overview cards, category breakdown, department performance, status distribution, ward heatmap, over-time trend
- CSV export of complaints
- Priority heatmap on a live map

### ⚙️ Core Pipeline
- **Gemini-based image classification** with a clearly-labeled local heuristic fallback
- **Priority engine** combining AI severity/confidence + community upvotes + safety floors
- **Ward/constituency resolution** via point-in-polygon against GeoJSON boundary files (demo data included, official data pluggable)
- **Configurable department routing** — not hardcoded; driven by the departments collection
- **Real-time Socket.IO** notifications and status updates across all connected clients

---
=======
- **Citizen**: register/login, report an issue (camera or upload), GPS
  auto-detect with manual fallback, AI analysis preview with
  confirm/edit, complaint history, live status tracking, upvote &
  comment, notifications.
- **Authority**: dashboard of assigned complaints, accept / start work /
  resolve with a resolution photo + note, analytics.
- **Admin**: all complaints with filters, manage departments (the
  category → department → ward routing table), manage users/roles,
  system-wide analytics, priority heatmap.
- **Core pipeline**: Gemini-based image classification (with a clearly
  labeled local heuristic fallback), a backend priority engine that
  combines AI severity/confidence with community upvotes and safety
  floors, ward/constituency resolution via point-in-polygon against a
  GeoJSON boundary file (demo data included, official data pluggable),
  configurable department routing (not hard-coded), real-time
  Socket.IO notifications and status updates.
>>>>>>> c70974022c030f2d96b86c696c61f2efe7fa5b30

## Contributors

- [Anil-Kumar19](https://github.com/Anil-Kumar19)

## 2. Architecture

```
<<<<<<< HEAD
                        ┌─────────────────────────────────────┐
  Browser               │         React / Vite Frontend        │
  (Citizen /            │  React Router · Tailwind CSS v4      │
   Authority /          │  Leaflet (maps) · Recharts (charts)  │
   Admin)  ──HTTP/WS──► │  Framer Motion · Lucide icons        │
                        │  Axios · Socket.IO-client            │
                        └───────────────┬─────────────────────┘
                                        │ /api/*  (HTTP)
                                        │ /socket.io  (WebSocket)
                        ┌───────────────▼─────────────────────┐
                        │       Node.js / Express Backend      │
                        │  JWT auth · Helmet · Rate-limit      │
                        │  Mongo-sanitize · Multer uploads     │
                        │  Socket.IO server                    │
                        └──┬────────┬──────────┬──────────────┘
                           │        │          │
              ┌────────────▼─┐  ┌───▼────┐  ┌─▼────────────────┐
              │   MongoDB     │  │Gemini  │  │  Cloudinary      │
              │  (Mongoose)   │  │  AI    │  │  (or /uploads)   │
              │  2dsphere idx │  │1.5-fl. │  │  image storage   │
              └───────────────┘  └────────┘  └──────────────────┘
                                        │
                        ┌───────────────▼─────────────────────┐
                        │   Geo Services                       │
                        │  OpenStreetMap/Nominatim · Turf.js   │
                        │  Ward GeoJSON (point-in-polygon)     │
                        └─────────────────────────────────────┘
```

---

## 3. Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, React Router v7 |
| **Maps** | React-Leaflet, Leaflet, Leaflet.heat, OpenStreetMap tiles |
| **Charts** | Recharts |
| **UI/UX** | Framer Motion, Lucide React |
| **HTTP Client** | Axios |
| **Real-time** | Socket.IO client |
| **Backend** | Node.js, Express 4 |
| **Database** | MongoDB 6+ via Mongoose 8 (2dsphere geospatial index) |
| **Auth** | JSON Web Tokens (jsonwebtoken), bcryptjs |
| **Security** | Helmet, express-rate-limit, express-mongo-sanitize |
| **File Uploads** | Multer (local disk fallback) |
| **Image CDN** | Cloudinary (optional) |
| **AI** | Google Gemini (`gemini-1.5-flash`) via `@google/generative-ai`; local heuristic fallback |
| **Geo** | Nominatim (reverse geocoding), Turf.js (point-in-polygon), Browser Geolocation API |
| **Real-time** | Socket.IO server |
| **Logging** | Morgan |

---

## 4. Folder Structure

```
CivicAI/
├── package.json              # Root monorepo convenience scripts
├── README.md
│
├── client/                   # React / Vite frontend
│   ├── index.html
│   ├── vite.config.js        # Dev proxy: /api, /uploads, /socket.io → localhost:5000
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── App.jsx           # Route definitions
│       ├── main.jsx          # React entry point
│       ├── index.css         # Tailwind CSS v4 entry
│       ├── api/              # Axios wrappers per resource
│       │   ├── client.js     # Base Axios instance
│       │   ├── auth.js
│       │   ├── complaints.js
│       │   ├── ai.js
│       │   ├── analytics.js
│       │   ├── comments.js
│       │   ├── notifications.js
│       │   ├── location.js
│       │   └── admin.js
│       ├── components/
│       │   ├── Navbar.jsx
│       │   ├── NotificationPanel.jsx
│       │   ├── PriorityBadge.jsx
│       │   ├── ProtectedRoute.jsx
│       │   ├── StatusTimeline.jsx
│       │   ├── dashboard/    # Chart components
│       │   ├── maps/         # Map components
│       │   └── ui/           # Shared UI primitives
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   └── SocketContext.jsx
│       ├── hooks/
│       │   ├── useApi.js
│       │   ├── usePagination.js
│       │   └── useToast.js
│       ├── layouts/
│       │   └── AppLayout.jsx
│       ├── pages/
│       │   ├── LandingPage.jsx
│       │   ├── LoginPage.jsx
│       │   ├── RegisterPage.jsx
│       │   ├── ReportIssuePage.jsx
│       │   ├── ComplaintDetailPage.jsx
│       │   ├── ProfilePage.jsx
│       │   ├── citizen/
│       │   ├── authority/
│       │   └── admin/
│       ├── services/         # Client-side service helpers
│       └── utils/
│           ├── constants.js
│           └── format.js
│
└── server/                   # Node / Express backend
    ├── server.js             # Entry point — Express + Socket.IO + graceful shutdown
    ├── app.js                # (Express app export for testing)
    ├── package.json
    ├── .env.example
    ├── config/
    │   ├── db.js             # Mongoose connection
    │   └── constants.js      # Default department seed data, category list
    ├── controllers/          # Request handlers
    │   ├── authController.js
    │   ├── complaintController.js
    │   ├── aiController.js
    │   ├── analyticsController.js
    │   ├── adminController.js
    │   ├── commentController.js
    │   ├── locationController.js
    │   ├── notificationController.js
    │   └── upvoteController.js
    ├── models/               # Mongoose schemas
    │   ├── User.js
    │   ├── Complaint.js      # 2dsphere index on location
    │   ├── Comment.js
    │   ├── Department.js
    │   ├── Notification.js
    │   ├── StatusHistory.js
    │   └── Upvote.js
    ├── routes/               # Express routers
    │   ├── authRoutes.js
    │   ├── complaintRoutes.js
    │   ├── aiRoutes.js
    │   ├── analyticsRoutes.js
    │   ├── adminRoutes.js
    │   ├── commentRoutes.js
    │   ├── locationRoutes.js
    │   └── notificationRoutes.js
    ├── services/             # Business logic
    │   ├── aiService.js      # Gemini + local fallback
    │   ├── analyticsService.js
    │   ├── cloudinaryService.js
    │   ├── locationService.js
    │   ├── notificationService.js
    │   ├── priorityService.js
    │   └── routingService.js
    ├── middleware/
    │   ├── auth.js           # protect (JWT) + authorize (role)
    │   ├── errorHandler.js
    │   └── upload.js         # Multer config
    ├── socket/
    │   └── index.js          # Socket.IO auth + room wiring
    ├── data/
    │   └── boundaries/
    │       ├── bengaluru-wards-demo.geojson   # Demo boundary data
    │       └── README.md                      # How to plug in official GeoJSON
    ├── seed/
    │   └── seed.js           # Demo data seeder
    ├── uploads/              # Local image storage (when Cloudinary not configured)
    └── utils/
        ├── asyncHandler.js
        └── generateComplaintId.js
```

---

## 5. Prerequisites

| Requirement | Version | Notes |
|---|---|---|
| Node.js | 18+ | LTS recommended |
| npm | 9+ | Bundled with Node.js |
| MongoDB | 6+ | Local Community Server **or** free Atlas cluster |
| Gemini API key | — | **Optional** — app works without it (mock mode) |
| Cloudinary account | — | **Optional** — images stored locally without it |

---

## 6. Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-org/civicai.git
cd civicai

# 2. Configure the backend environment
cp server/.env.example server/.env
# → Edit server/.env — set MONGO_URI and JWT_SECRET at minimum

# 3. Install all dependencies (root + server + client)
npm run install:all
# Or manually:
#   cd server && npm install && cd ../client && npm install

# 4. Seed the database with demo accounts and sample data
npm run seed
# Or: cd server && npm run seed
```

---

## 7. Environment Configuration

### Backend — `server/.env`

Copy `server/.env.example` to `server/.env`. The only **required** values to change for local dev are `MONGO_URI` and `JWT_SECRET`.

| Variable | Default / Example | Required | Description |
|---|---|---|---|
| `PORT` | `5000` | No | Port the Express server listens on |
| `NODE_ENV` | `development` | No | `development` / `production` / `test` |
| `CLIENT_URL` | `http://localhost:5173` | Yes | Allowed CORS origin (must match your frontend URL) |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/civicai` | **Yes** | MongoDB connection string (local or Atlas) |
| `JWT_SECRET` | *(change this!)* | **Yes** | Secret used to sign JWT tokens — use a long random string in production |
| `JWT_EXPIRES_IN` | `7d` | No | Token expiry duration |
| `GEMINI_API_KEY` | *(blank)* | No | Google Gemini API key. **Leave blank** to use local heuristic fallback — the UI will show a "demo mode" badge |
| `GEMINI_MODEL` | `gemini-1.5-flash` | No | Gemini model name (must support image input) |
| `CLOUDINARY_CLOUD_NAME` | *(blank)* | No | Cloudinary cloud name. **Leave blank** to store images under `server/uploads/` |
| `CLOUDINARY_API_KEY` | *(blank)* | No | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | *(blank)* | No | Cloudinary API secret |
| `NOMINATIM_URL` | `https://nominatim.openstreetmap.org/reverse` | No | Reverse geocoding endpoint. No key required for public Nominatim |
| `WARD_BOUNDARY_FILE` | *(auto — demo GeoJSON)* | No | Absolute path to a custom ward GeoJSON file. Defaults to the bundled demo file |

**What happens when optional vars are missing:**
- **No `GEMINI_API_KEY`** → AI pipeline runs end-to-end with a filename-heuristic mock classifier. Every response is tagged `aiSource: "mock"` and the UI shows a visible "Demo AI Mode" notice — it is never presented as a real AI verdict.
- **No Cloudinary credentials** → Images are stored locally under `server/uploads/` and served at `/uploads/<filename>`. All other app features (map pins, complaint detail, DB records) work identically.
- **No `WARD_BOUNDARY_FILE`** → Uses `server/data/boundaries/bengaluru-wards-demo.geojson`. Complaints store `boundarySource: "demo"` so the UI never mislabels demo data as authoritative.

### Frontend — `client/.env`

> In **local dev**, the Vite proxy (`vite.config.js`) already forwards `/api`, `/uploads`, and `/socket.io` to `localhost:5000`. **No client `.env` is needed to run locally.**

| Variable | Default | Required | Description |
|---|---|---|---|
| `VITE_API_URL` | *(blank for local dev)* | Production only | Base URL of the deployed backend (e.g. `https://civicai-api.onrender.com`) |

---

## 8. Database Setup

### Local MongoDB

1. Install [MongoDB Community Server](https://www.mongodb.com/try/download/community) (v6+).
2. Start the daemon:
   ```bash
   mongod
   # Or with a custom data path:
   mongod --dbpath /data/db
   ```
3. The default `MONGO_URI` in `.env.example` already points to `mongodb://127.0.0.1:27017/civicai`.

### MongoDB Atlas (cloud)

1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Create a database user and note the password.
3. Under **Network Access**, allow your IP (or `0.0.0.0/0` for a demo).
4. Under **Database → Connect → Drivers**, copy the connection string and paste it into `server/.env` as `MONGO_URI` (filling in `<password>`).

### Seeding Demo Data

```bash
# From the project root:
npm run seed

# Or from the server directory:
cd server && npm run seed
```

This creates demo accounts, departments, and sample complaints. It is **safe to re-run** — it skips seeding if demo data already exists.

```bash
# To fully reset (⚠️ deletes ALL data):
cd server && npm run seed -- --force
```

---

## 9. Running the Application

### Option A — Root-level convenience scripts (recommended)

```bash
# Terminal 1 — Backend
npm run dev:server    # starts server on http://localhost:5000

# Terminal 2 — Frontend
npm run dev:client    # starts client on http://localhost:5173
```

### Option B — Run from each directory

```bash
# Terminal 1
cd server
npm run dev           # nodemon server.js → http://localhost:5000

# Terminal 2
cd client
npm run dev           # vite → http://localhost:5173
```

Open **http://localhost:5173** in your browser.

### Health check

```bash
curl http://localhost:5000/api/health
# → {"status":"ok","service":"CivicAI API","time":"..."}
```

---

## 10. API Documentation

All endpoints are prefixed with `/api`. Protected endpoints require `Authorization: Bearer <token>` header (returned by login).

### Authentication — `/api/auth`

| Method | Path | Description | Auth | Role |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Create a citizen or authority account | No | — |
| `POST` | `/api/auth/login` | Log in; returns JWT | No | — |
| `GET` | `/api/auth/me` | Get current user profile | Yes | any |
| `PUT` | `/api/auth/me` | Update profile (name, phone, etc.) | Yes | any |

> Rate-limited: 20 requests per 15 minutes per IP on register and login.

### AI — `/api/ai`

| Method | Path | Description | Auth | Role |
|---|---|---|---|---|
| `POST` | `/api/ai/analyze` | Upload an image for AI analysis (preview before submit) | Yes | any |

### Location — `/api/location`

| Method | Path | Description | Auth | Role |
|---|---|---|---|---|
| `POST` | `/api/location/reverse-geocode` | Lat/lng → human-readable address | Yes | any |
| `POST` | `/api/location/identify-area` | Lat/lng → address + ward + constituency | Yes | any |

### Complaints — `/api/complaints`

| Method | Path | Description | Auth | Role |
|---|---|---|---|---|
| `POST` | `/api/complaints` | Create a complaint (runs full pipeline) | Yes | any |
| `GET` | `/api/complaints` | List complaints (role-aware; supports filters) | Yes | any |
| `GET` | `/api/complaints/export/csv` | Export all complaints as CSV | Yes | admin |
| `GET` | `/api/complaints/:id` | Get complaint detail + status history | Yes | any |
| `PUT` | `/api/complaints/:id` | Edit complaint (owner, pre-assignment) | Yes | any |
| `DELETE` | `/api/complaints/:id` | Delete complaint | Yes | admin |
| `POST` | `/api/complaints/:id/assign` | Re-assign complaint to department/authority | Yes | admin |
| `PUT` | `/api/complaints/:id/status` | Update complaint status | Yes | authority, admin |
| `POST` | `/api/complaints/:id/resolve` | Shortcut to set RESOLVED with resolution note/image | Yes | authority, admin |
| `POST` | `/api/complaints/:id/upvote` | Upvote a complaint | Yes | any |
| `DELETE` | `/api/complaints/:id/upvote` | Remove upvote | Yes | any |

### Comments — `/api/comments`

| Method | Path | Description | Auth | Role |
|---|---|---|---|---|
| `POST` | `/api/comments` | Add a comment to a complaint | Yes | any |
| `GET` | `/api/comments/:complaintId` | List comments for a complaint | Yes | any |

### Notifications — `/api/notifications`

| Method | Path | Description | Auth | Role |
|---|---|---|---|---|
| `GET` | `/api/notifications` | Get notifications + unread count | Yes | any |
| `PUT` | `/api/notifications/read-all` | Mark all notifications as read | Yes | any |
| `PUT` | `/api/notifications/:id/read` | Mark a single notification as read | Yes | any |

### Analytics — `/api/analytics`

All analytics endpoints require **authority** or **admin** role.

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/analytics/overview` | Summary cards (totals, resolution rate, avg time) |
| `GET` | `/api/analytics/categories` | Breakdown by issue category |
| `GET` | `/api/analytics/departments` | Breakdown by department |
| `GET` | `/api/analytics/status` | Breakdown by status |
| `GET` | `/api/analytics/wards` | Breakdown by ward |
| `GET` | `/api/analytics/priority` | Priority distribution |
| `GET` | `/api/analytics/over-time` | Complaint volume over time |
| `GET` | `/api/analytics/heatmap` | Geo coordinates for heatmap rendering |

### Admin — `/api/admin`

All admin endpoints require **admin** role.

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/admin/users` | List all users |
| `PUT` | `/api/admin/users/:id` | Update a user (role, department, ward, active) |
| `GET` | `/api/admin/departments` | List departments |
| `POST` | `/api/admin/departments` | Create a department |
| `PUT` | `/api/admin/departments/:id` | Update a department |
| `DELETE` | `/api/admin/departments/:id` | Delete a department |
| `GET` | `/api/admin/wards` | List known wards from boundary GeoJSON |

### System

| Method | Path | Description | Auth |
|---|---|---|---|
| `GET` | `/api/health` | Health check | No |

### Socket.IO Events

The server emits these events to the relevant rooms:

| Event | Payload | Description |
|---|---|---|
| `complaint:created` | complaint object | New complaint submitted |
| `complaint:assigned` | `{ complaintId, departmentId, authorityId }` | Complaint assigned to authority |
| `complaint:statusUpdated` | `{ complaintId, status, ... }` | Status changed |
| `complaint:upvoted` | `{ complaintId, upvoteCount }` | Upvote toggled |
| `complaint:commented` | `{ complaintId, comment }` | New comment added |
| `notification:new` | notification object | New notification for a user |

---

## 11. Demo Accounts

After running `npm run seed`, these accounts are ready to use. **All passwords are `Demo@123`.**

| Role | Email | Name |
|---|---|---|
| Admin | `admin@civicai.demo` | Asha Rao (Demo Admin) |
| Authority — Roads | `roads.officer@civicai.demo` | Ramesh Kumar (Demo Roads Officer) |
| Authority — Sanitation | `sanitation.officer@civicai.demo` | Lakshmi Devi (Demo Sanitation Officer) |
| Authority — Water | `water.officer@civicai.demo` | Suresh Babu (Demo Water Supply Officer) |
| Citizen | `citizen1@civicai.demo` | Priya Sharma (Demo Citizen) |
| Citizen | `citizen2@civicai.demo` | Arjun Nair (Demo Citizen) |

Sample complaints, comments, upvotes, and status histories are also created.

---

## 12. Production Build

```bash
# Build the frontend (output: client/dist/)
cd client && npm run build

# Preview the production build locally
cd client && npm run preview
```

---

## 13. Deployment

### Frontend → Vercel

1. Import the repository in the [Vercel dashboard](https://vercel.com).
2. Set **Root Directory** to `client`.
3. Set **Build Command** to `npm run build` and **Output Directory** to `dist`.
4. Add environment variable: `VITE_API_URL=https://<your-backend>.onrender.com`
5. Deploy. Vercel does not run the local dev proxy, so `VITE_API_URL` is required.

### Backend → Render

1. Create a new **Web Service** in [Render](https://render.com).
2. Connect your repository; set **Root Directory** to `server`.
3. **Build Command**: `npm install`
4. **Start Command**: `npm start`
5. Add these environment variables in the Render dashboard:

   | Variable | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `PORT` | `10000` |
   | `MONGO_URI` | Your Atlas connection string |
   | `JWT_SECRET` | A long random secret |
   | `CLIENT_URL` | Your Vercel frontend URL |
   | `GEMINI_API_KEY` | *(optional)* |
   | `CLOUDINARY_CLOUD_NAME` | *(optional)* |
   | `CLOUDINARY_API_KEY` | *(optional)* |
   | `CLOUDINARY_API_SECRET` | *(optional)* |

6. Update `CLIENT_URL` on the backend to match your deployed Vercel URL (required for CORS).

### Database → MongoDB Atlas

1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Create a database user.
3. Under **Network Access**, whitelist Render's egress IPs or use `0.0.0.0/0` for a demo.
4. Paste the connection string into the Render `MONGO_URI` env var.
5. After first deploy, run the seed from your local machine pointing at Atlas:
   ```bash
   cd server
   MONGO_URI="mongodb+srv://..." node seed/seed.js
   ```

---

## 14. Troubleshooting

### MongoDB not running
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Fix**: Start MongoDB — `mongod` on Linux/Mac, or start the MongoDB service on Windows. Alternatively, use MongoDB Atlas and update `MONGO_URI`.

### CORS errors in the browser
```
Access to XMLHttpRequest at '...' from origin '...' has been blocked by CORS
```
**Fix**: Make sure `CLIENT_URL` in `server/.env` exactly matches the URL you use in the browser (including `http://` vs `https://` and port number).

### Gemini API not working
If `GEMINI_API_KEY` is not set or is invalid, the app automatically falls back to mock/heuristic mode. The UI shows a "Demo AI Mode" badge on AI analysis results. This is **expected behavior** — the full complaint pipeline still works.

### Port conflict — something is already on port 5000 or 5173
```bash
# Change the backend port
PORT=5001 npm run dev      # server
# Change the frontend port
npx vite --port 3000       # client — also update CLIENT_URL and vite.config.js proxy
```

### `npm run seed` fails
- Ensure `server/.env` exists and `MONGO_URI` points to a running MongoDB instance.
- If you see "Demo data already exists", run `npm run seed -- --force` to reset.

### Images not displaying
- If Cloudinary is not configured, images are served from `/uploads/`. Make sure the Vite proxy is running in dev (the `npm run dev:client` terminal), or in production, make sure the Render service is configured to serve `/uploads/` (it is, by default via `express.static`).

---

## 15. Security Notes

| Concern | Demo Status | Production Requirement |
|---|---|---|
| `JWT_SECRET` | Weak default in `.env.example` | **Replace** with a long (32+ char) random string; never commit |
| Rate limiting | Enabled on `/api/auth/*` (20 req/15 min) | Tune limits; add rate limiting to other sensitive endpoints |
| HTTPS | Not enforced in dev | **Required** in production — use Render/Vercel HTTPS or a reverse proxy |
| Helmet | Enabled | Already on; review CSP headers for your domain |
| MongoDB sanitization | Enabled via express-mongo-sanitize | Already on |
| File uploads | Filtered by MIME type (Multer) | Review upload size limits and allowed types for your use case |
| Cloudinary | Optional | Use signed uploads (`upload_preset`) in production |
| Demo password | `Demo@123` for all seed accounts | **Delete all seed accounts** before going to production |

---

## 16. Known Limitations

- **Ward/constituency boundary data** shipped in this repo is **demo data** for a small area of central Bengaluru only — not official BBMP/government boundaries. See `server/data/boundaries/README.md` for how to plug in official GeoJSON (no code changes required).
- **AI fallback** is a simple filename heuristic, not real computer vision. It exists solely so the pipeline can be demonstrated without a Gemini API key.
- **Email notifications** are not implemented. Only in-app notifications (database + Socket.IO) are delivered. The `notificationService.js` architecture makes adding an email provider a small, isolated change.
- **Authority-to-ward assignment** in the seed is first-match, not a load-balancing or on-call system.
- **No automated test suite** is included in the initial release (backend integration tests and frontend component tests are listed as future work).

---

## Future Improvements

- Official ward/constituency GeoJSON ingestion tooling
- Email/SMS notifications alongside Socket.IO
- Duplicate-complaint detection/merging for nearby coordinates
- Authority workload-based auto-assignment
- Offline-first PWA for citizens with poor connectivity
- Automated backend integration tests and frontend component tests
=======
CivicAI/
  client/            React + Vite + Tailwind frontend
    src/
      api/           axios service wrappers per resource
      components/    shared UI (badges, cards, toasts, maps, dashboard charts)
      context/       AuthContext, SocketContext
      layouts/       AppLayout (navbar + outlet)
      pages/         route-level pages (citizen/authority/admin/public)
  server/            Node + Express backend
    controllers/     request handlers
    models/          Mongoose schemas
    routes/          Express routers
    services/        aiService, locationService, routingService,
                      priorityService, notificationService,
                      cloudinaryService, analyticsService
    middleware/      auth (JWT), role guard, multer upload, error handler
    socket/          Socket.IO auth + room wiring
    data/boundaries/ ward/constituency GeoJSON (demo + docs for official data)
    seed/            demo data seeding script
```

## 3. Tech Stack

**Frontend**: React, Vite, Tailwind CSS v4, React Router, Axios, React
Leaflet + OpenStreetMap, Framer Motion, Recharts, Socket.IO client,
Lucide icons.

**Backend**: Node.js, Express, Socket.IO, JWT auth, bcryptjs, Multer.

**Database**: MongoDB via Mongoose (local or Atlas), 2dsphere geospatial
index on complaint locations.

**AI**: Google Gemini (`@google/generative-ai`), with a deterministic
local fallback analyzer when no API key is configured.

**Images**: Cloudinary, with an automatic local-disk fallback
(`/server/uploads`, served at `/uploads/...`) when Cloudinary
credentials are absent.

**Geo**: Browser Geolocation API, OpenStreetMap/Nominatim reverse
geocoding, `@turf/turf` for point-in-polygon ward/constituency
resolution against GeoJSON boundary files.

---

## 4. Environment Variables

Copy `server/.env.example` to `server/.env` and fill in what you have:

```
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

MONGO_URI=mongodb://127.0.0.1:27017/civicai
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d

GEMINI_API_KEY=
GEMINI_MODEL=gemini-1.5-flash

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

NOMINATIM_URL=https://nominatim.openstreetmap.org/reverse
```

- **No `GEMINI_API_KEY`?** The AI pipeline still runs end-to-end using a
  filename/heuristic-based mock classifier (`services/aiService.js`).
  Every response is tagged `aiSource: "mock"` and the UI shows a visible
  "demo mode" notice — it is never presented as a real AI verdict.
- **No Cloudinary credentials?** Images are stored locally under
  `server/uploads` and served at `/uploads/<file>`. The rest of the app
  (DB records, map, complaint detail) works identically either way.
- **Nominatim** needs no API key but is a shared public service — be
  reasonable with request volume; swap in a paid provider by editing
  only `services/locationService.js`.

The client has its own `.env.example`, but in local dev the Vite proxy
(`vite.config.js`) forwards `/api`, `/uploads` and `/socket.io` to the
backend, so no client env var is required to run locally.

---

## 5. Installation & Running Locally

### Prerequisites
- Node.js 18+
- A MongoDB instance — either local (`mongod` running on
  `localhost:27017`) or a free MongoDB Atlas cluster.

### Backend

```bash
cd server
cp .env.example .env      # then edit MONGO_URI / JWT_SECRET at minimum
npm install
npm run seed               # creates demo accounts, departments & complaints
npm run dev                # starts the API on http://localhost:5000
```

### Frontend

```bash
cd client
npm install
npm run dev                 # starts the app on http://localhost:5173
```

Open `http://localhost:5173`.

### Demo accounts (created by `npm run seed`, all use password `Demo@123`)

| Role                | Email                          |
|---------------------|---------------------------------|
| Admin               | admin@civicai.demo              |
| Authority (Roads)   | roads.officer@civicai.demo      |
| Authority (Sanit.)  | sanitation.officer@civicai.demo |
| Authority (Water)   | water.officer@civicai.demo      |
| Citizen             | citizen1@civicai.demo           |
| Citizen             | citizen2@civicai.demo           |

---

## 6. MongoDB Setup

**Local**: install MongoDB Community Server and run `mongod`; the
default `MONGO_URI` in `.env.example` already points at
`mongodb://127.0.0.1:27017/civicai`.

**Atlas**: create a free cluster at mongodb.com/atlas, add a database
user, allow your IP (or `0.0.0.0/0` for a hackathon demo), and paste the
connection string (with password filled in) into `MONGO_URI`.

## 7. Gemini Setup

1. Get a key at https://aistudio.google.com/app/apikey.
2. Set `GEMINI_API_KEY` in `server/.env`.
3. Optionally change `GEMINI_MODEL` (defaults to `gemini-1.5-flash`,
   which supports image input).

## 8. Cloudinary Setup

1. Create a free account at https://cloudinary.com.
2. From the console dashboard, copy Cloud Name, API Key, API Secret
   into `server/.env`.
3. Leave them blank to use the local-disk fallback instead.

## 9. Ward / Constituency GeoJSON Setup

See `server/data/boundaries/README.md`. In short: `bengaluru-wards-demo.geojson`
is clearly-labeled **demo** data for the hackathon. To use real
boundaries, drop an official GeoJSON `FeatureCollection` (each feature's
`properties` including `ward`, `constituency`, `source: "official"`)
into `server/data/boundaries/` and point `WARD_BOUNDARY_FILE` at it — no
code changes needed. Complaints store a `boundarySource` field
(`official` / `demo` / `unresolved`) so the UI never mislabels demo data
as authoritative.

---

## 10. API Documentation (summary)

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create a citizen or authority account |
| POST | `/api/auth/login` | Log in, returns JWT |
| GET | `/api/auth/me` | Current user |
| POST | `/api/ai/analyze` | Upload + analyze an image (preview, before submit) |
| POST | `/api/location/reverse-geocode` | Lat/lng → address/city |
| POST | `/api/location/identify-area` | Lat/lng → address + ward + constituency |
| POST | `/api/complaints` | Create complaint (runs the full pipeline) |
| GET | `/api/complaints` | List (role-aware; supports filters) |
| GET | `/api/complaints/:id` | Detail + status history |
| PUT | `/api/complaints/:id` | Edit (owner, pre-assignment) |
| DELETE | `/api/complaints/:id` | Admin only |
| POST | `/api/complaints/:id/assign` | Admin reassignment |
| PUT | `/api/complaints/:id/status` | Authority/admin status update |
| POST | `/api/complaints/:id/resolve` | Shortcut to set RESOLVED |
| POST\|DELETE | `/api/complaints/:id/upvote` | Toggle upvote |
| POST | `/api/comments` | Add a comment |
| GET | `/api/comments/:complaintId` | List comments |
| GET | `/api/notifications` | List + unread count |
| PUT | `/api/notifications/:id/read` \| `/read-all` | Mark read |
| GET | `/api/analytics/*` | overview, categories, departments, status, wards, priority, over-time, heatmap |
| GET\|POST\|PUT\|DELETE | `/api/admin/*` | users, departments, wards management |

### Socket.IO events
`complaint:created`, `complaint:assigned`, `complaint:statusUpdated`,
`complaint:upvoted`, `complaint:commented`, `notification:new`.

---

## 11. Deployment

- **Frontend → Vercel**: `vercel.json` not required for a plain Vite
  app; set the project root to `client/`, build command `npm run
  build`, output `dist`. Set `VITE_API_URL` to your deployed backend and
  update `src/api/client.js`'s `baseURL` (or configure a rewrite) since
  Vercel won't run the local dev proxy.
- **Backend → Render**: create a Web Service pointed at `server/`,
  build command `npm install`, start command `npm start`, and add all
  variables from `.env.example` in the Render dashboard.
- **Database → MongoDB Atlas**: as above; whitelist Render's egress IPs
  or `0.0.0.0/0` for the hackathon.
- Update `CLIENT_URL` on the backend and the CORS/Socket.IO origin to
  your deployed frontend URL.

---

## 12. Known Limitations

- Ward/constituency boundaries shipped in this repo are **demo data**
  for central Bengaluru only — not official BBMP/government boundaries.
- The AI mock fallback is a simple filename heuristic, not real
  computer vision; it exists solely so the pipeline can be demoed
  without a Gemini key.
- Authority-to-ward assignment during seeding is manual/simple
  (first-match), not a full on-call/load-balancing system.
- Email notifications are not implemented (in-app + Socket.IO only);
  the architecture (`notificationService.js`) makes adding an email
  provider a small, isolated change.
- No automated test suite is included; validation was done via direct
  module-level checks and a full frontend production build.

## 13. Future Improvements

- Official ward/constituency GeoJSON ingestion tooling.
- Email/SMS notifications alongside Socket.IO.
- Duplicate-complaint detection/merging near the same coordinates.
- Authority workload-based auto-assignment.
- Offline-first PWA support for citizens with poor connectivity.
- Automated tests (backend integration tests, frontend component tests).

>>>>>>> c70974022c030f2d96b86c696c61f2efe7fa5b30
