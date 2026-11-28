# Verba — Language Exchange Platform

![Verba Preview](frontend/public/screenshot-for-readme.png)

A full-stack language exchange platform where learners connect with native speakers to practice languages through **real-time chat**, **1-on-1 & group video calls**, and **live random matchmaking**.

**Live Demo:** https://verba-eeyc.onrender.com  
*(Hosted on Render's free tier — the first request after inactivity may take ~30 seconds to wake up.)*

---

## Table of Contents

- [Core Features](#core-features)
- [Tech Stack](#tech-stack)
- [End-to-End Architecture](#end-to-end-architecture)
- [How Authentication & Onboarding Work](#how-authentication--onboarding-work)
- [How Real-Time Features Work](#how-real-time-features-work)
- [Frontend Routes & Page Guide](#frontend-routes--page-guide)
- [Backend API Reference](#backend-api-reference)
- [Socket.IO Events Reference](#socketio-events-reference)
- [Database Models](#database-models)
- [Project Structure](#project-structure)
- [Local Setup & Demo Accounts](#local-setup--demo-accounts)
- [Production Build & Deployment](#production-build--deployment)
- [Troubleshooting](#troubleshooting)
- [Future Improvements](#future-improvements)
- [Contributing](#contributing)

---

## Core Features

- **Smart Partner Discovery & Compatibility Ranking**:
  - Home suggestions prioritize **Mutual matches** (users who speak the language you are learning *and* are learning your native language), followed by users who speak your target language, with online learners sorted ahead of offline ones.
  - Explore page supports instant search across name, location, bio, and languages, plus language dropdown and **Online only** filtering.
- **Partner Requests & Live Notifications**:
  - Send, accept, or decline partner requests with duplicate-request and self-request guards.
  - Real-time toast alerts and sidebar badge updates via Socket.IO whenever requests arrive, are accepted, or are declined.
- **Real-Time Messaging (Stream Chat)**:
  - Persistent 1-on-1 messaging channels with typing indicators, message reactions, and threaded replies.
  - Theme automatically adapts between Stream's light and dark themes based on the active UI theme.
- **1-on-1 & Group Video Calls (Stream Video)**:
  - Start 1-on-1 calls directly from Messages or Chat (also posts a clickable `/call/:id` link into the chat channel), or invite 2–7 partners into a group call (up to 8 total participants).
  - Invited online partners receive a live **Join** toast notification via Socket.IO.
  - Built-in camera/mic controls, speaker/grid auto-switching (`SpeakerLayout` for 1-on-1, `PaginatedGridLayout` for 3+), screen sharing, and recording controls.
- **Random Matchmaking**:
  - Live server-side matchmaking queue that pairs online learners and scores candidates by language compatibility, complete with a live call timer, rotating conversation prompts, and a one-click **Send partner request** button.
- **Real-Time Online Presence**:
  - Genuine Socket.IO presence tracking across multiple browser tabs with a 3-second offline grace window so page refreshes do not flicker users offline.
- **Customizable Themes**:
  - Ships with the crisp light **`minimal`** default theme, custom dark **`verba`** theme, and 32 built-in DaisyUI themes (34 total), persisted in `localStorage`.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, React Router 7, TanStack Query 5, Zustand 5, Tailwind CSS 3, DaisyUI 4, Lucide React, React Hot Toast, Axios |
| **Backend** | Node.js 20+, Express 4, MongoDB & Mongoose 8, Socket.IO 4, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `cors` |
| **Realtime & Media** | Stream Chat (`stream-chat`, `stream-chat-react`), Stream Video (`@stream-io/video-react-sdk`), Socket.IO |
| **Avatars & Flags** | DiceBear HTTP API (`v9.x`), FlagCDN (`flagcdn.com`) |

---

## End-to-End Architecture

Verba separates persistence, real-time signaling/presence, and chat/video media across three coordinated layers:

```mermaid
flowchart LR
    Client["React Client\n(Vite + TanStack Query + Zustand)"]

    subgraph Backend["Express + Socket.IO Server (:5001)"]
        API["REST API\n/api/auth, /api/users, /api/chat"]
        AuthMW["protectRoute + Socket JWT\n(httpOnly cookie: jwt)"]
        SocketSrv["Socket.IO Hub\n(Presence, Invites, Matchmaking)"]
        StreamServer["Stream Server SDK\n(upsertStreamUser, createToken)"]
    end

    DB[("MongoDB\nUser & FriendRequest")]
    StreamCloud[("GetStream Cloud\nChat Channels & Video SFU")]

    Client -- "REST over HTTPS/HTTP\n(withCredentials: true)" --> API
    API --> AuthMW --> DB
    API --> StreamServer --> StreamCloud

    Client <-- "WebSocket\n(Cookie Auth)" --> SocketSrv
    SocketSrv -- "Reads profile for matchmaking" --> DB

    Client <-- "Stream Chat & Video SDKs\n(Authenticated via /api/chat/token)" --> StreamCloud
```

### Key Architectural Decisions

- **Stream holds chat & video state; MongoDB holds users & relationships**: The Express server never stores chat messages or WebRTC media. Instead, it authenticates users, stores profiles and partner relationships in MongoDB, keeps user display names/avatars synced via `upsertStreamUser()`, and mints Stream user tokens.
- **Deterministic `pairId` for 1-on-1 rooms**: Both 1-on-1 chat channels (`prepareChat`) and 1-on-1 video calls (`startCall`) derive their room ID from `[userA, userB].sort().join("-")`, guaranteeing both partners always join the exact same channel or call regardless of who initiates it.
- **Event-driven cache invalidation**: TanStack Query caches server responses (`authUser`, `users`, `friends`, `friendRequests`, `outgoingFriendReqs`). Incoming Socket.IO events invalidate only the affected query keys in `useSocket`, keeping the UI fresh without aggressive polling.

---

## How Authentication & Onboarding Work

Authentication relies on **JWTs stored in `httpOnly`, `sameSite: "strict"` cookies** (`jwt`, 7-day expiry) shared by both REST endpoints and the Socket.IO handshake.

```mermaid
sequenceDiagram
    actor User
    participant UI as React App (App.jsx)
    participant API as Express (/api/auth)
    participant DB as MongoDB (User)
    participant Stream as GetStream
    participant WS as Socket.IO Server

    User->>UI: Submit Signup / Login form
    UI->>API: POST /api/auth/signup or /login
    API->>DB: Create User (bcrypt hash) / Verify password
    API->>Stream: upsertStreamUser(user) (on signup)
    API-->>UI: 200/201 + Set-Cookie: jwt=<token> (HttpOnly)
    UI->>API: GET /api/auth/me (via useAuthUser)
    API-->>UI: User object (isOnboarded: false | true)

    alt isOnboarded === false
        UI->>User: Redirect to /onboarding
        User->>UI: Submit languages, bio, location, avatar
        UI->>API: POST /api/auth/onboarding
        API->>DB: Update profile + isOnboarded = true
        API->>Stream: upsertStreamUser(user)
        API-->>UI: Updated user (isOnboarded: true)
    end

    UI->>WS: Connect socket (sends jwt cookie automatically)
    WS->>WS: Verify jwt cookie in io.use()
    WS-->>UI: presence:list (online user IDs)
```

### Step-by-Step Lifecycle

1. **Signup (`POST /api/auth/signup`)**:
   - Validates `fullName`, normalized lowercase `email`, and `password` (min 6 chars), checking for duplicates.
   - `User` model's `pre("save")` hook salts and hashes the password with `bcryptjs`.
   - Assigns a default DiceBear avatar URL, creates the user on Stream (`upsertStreamUser`), signs `{ userId }` with `JWT_SECRET_KEY`, and sets the `jwt` `httpOnly` cookie (`secure: true` in production).
2. **Login (`POST /api/auth/login`)**:
   - Looks up the user by normalized email, verifies the password via `user.matchPassword()`, sets the `jwt` cookie, and returns the sanitized user (password stripped).
3. **Session Check & Route Gating (`App.jsx` + `protectRoute`)**:
   - On initial load, `useAuthUser` calls `GET /api/auth/me` (returns `null` on `401` rather than throwing).
   - `App.jsx` enforces three route tiers:
     - **Public-only** (`/login`, `/signup`): redirects authenticated users to `/onboarding` or `/`.
     - **Onboarding gate** (`/onboarding`): accessible only when authenticated and `!isOnboarded`.
     - **Protected** (`/`, `/explore`, `/messages`, `/notifications`, `/match`, `/profile`, `/chat/:id`, `/call/:id`): requires authentication *and* `isOnboarded === true`.
4. **Socket Authentication (`backend/src/lib/socket.js`)**:
   - `io.use()` parses `jwt` from `socket.handshake.headers.cookie` using `readCookie()` and `verifyToken()`. Unauthenticated handshakes fail with `"Unauthorized"`.
   - `useSocket` in `App.jsx` connects only when `isOnboarded` is true and stays alive across route changes (including `/call/:id`).
5. **Logout (`POST /api/auth/logout`)**:
   - Clears the `jwt` cookie server-side. On the client, `useLogout` sets `["authUser"]` to `null` (triggering redirect to `/login`), clears all other cached queries, and triggers `useSocket` cleanup to disconnect the socket.

---

## How Real-Time Features Work

### 1. Online Presence
- `userSockets` maps `userId -> Set<socketId>` so users with multiple open tabs remain online until their last tab closes.
- When the last socket disconnects, the server waits **3 seconds** (`OFFLINE_GRACE_MS = 3000`) before broadcasting `presence:update { userId, online: false }`. If the user reconnects during a page reload, the timer is cancelled.
- The frontend stores online IDs in Zustand (`usePresenceStore`) and renders green indicators via `UserAvatar`.

### 2. Random Matchmaking Queue
- When a user emits `match:find { practiceLanguage }`, the server loads their latest profile from MongoDB and scores every waiting candidate (excluding the same `userId` in another tab):
  - **100**: Mutual match (each is a native speaker of what the other wants to practice)
  - **60**: One-way native match
  - **40**: Both want to practice the same language
  - **10**: Fallback match so users aren't stranded
- If no candidate is waiting, the user enters `waitingQueue` and receives `match:waiting`. When matched, both sockets join a unique `match-<timestamp>-<rand>` Socket.IO room and receive `match:found { roomId, partner }`, which mounts `useVideoCall(roomId, authUser)` on Stream Video.

### 3. Chat & Call Launch Flow
- Opening `/chat/:id` calls `POST /api/chat/prepare/:targetUserId`. The backend verifies both users are partners (`isFriend`), upserts both to Stream, and returns `{ token, apiKey, channelId, targetUser }`.
- Clicking **Call** / **Video call** / **Start call** hits `POST /api/chat/call` with `memberIds` (1 for 1-on-1, 2–7 for group calls). The backend validates partner membership, computes `callId` (`pairId` or `group-<hex>`), emits `call:invite` to each online invitee, and navigates the caller to `/call/:callId`.

---

## Frontend Routes & Page Guide

| Route | Access | Layout | Purpose |
| --- | --- | --- | --- |
| `/login` | Public only | `AuthLayout` | Email/password sign-in |
| `/signup` | Public only | `AuthLayout` | Account registration |
| `/onboarding` | Authenticated, not onboarded | Standalone | Initial profile, avatar picker, native/learning languages, location, bio |
| `/` | Protected + Onboarded | `Layout` (Navbar + Sidebar) | Dashboard: language summary, partners strip, top 6 ranked suggestions |
| `/explore` | Protected + Onboarded | `Layout` | Full learner directory with text search, language filter, online-only toggle |
| `/messages` | Protected + Onboarded | `Layout` | Partner list (online first), 1-on-1 chat/call buttons, group call dialog, remove partner |
| `/notifications` | Protected + Onboarded | `Layout` | Incoming pending requests (Accept / Decline) + accepted outgoing requests |
| `/match` | Protected + Onboarded | `Layout` | Random matchmaking queue, live video call, timer, conversation prompts |
| `/profile` | Protected + Onboarded | `Layout` | Edit full name, avatar style/seed, languages, location, and bio |
| `/chat/:id` | Protected + Onboarded | `Layout` (compact drawer) | Full-height Stream Chat window + quick Video call button |
| `/call/:id` | Protected + Onboarded | Fullscreen (`withLayout: false`) | 1-on-1 or group Stream Video call with copy-link & controls |
| `/friends`, `/random` | Redirects | — | Legacy aliases redirecting to `/messages` and `/match` |

---

## Backend API Reference

All routes except `/api/health`, `/api/auth/signup`, `/api/auth/login`, and `/api/auth/logout` require a valid `jwt` cookie (`protectRoute`).

### Health & Auth

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns `{ status: "ok", uptime }` |
| `POST` | `/api/auth/signup` | Public | Registers user (`fullName`, `email`, `password` >= 6), sets `jwt` cookie |
| `POST` | `/api/auth/login` | Public | Authenticates credentials, sets `jwt` cookie |
| `POST` | `/api/auth/logout` | Public | Clears `jwt` cookie |
| `POST` | `/api/auth/onboarding` | Protected | Sets profile fields & `isOnboarded: true` (native != learning language) |
| `GET` | `/api/auth/me` | Protected | Returns currently authenticated user |

### Users & Partner Requests

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users` | Protected | Returns all onboarded users excluding self and current partners |
| `GET` | `/api/users/friends` | Protected | Returns populated list of current partners |
| `DELETE` | `/api/users/friends/:id` | Protected | Removes partner from both users, deletes related `FriendRequest` docs, emits `friends:changed` |
| `PUT` | `/api/users/profile` | Protected | Updates profile fields and syncs changes to Stream (`upsertStreamUser`) |
| `POST` | `/api/users/friend-request/:id` | Protected | Sends pending partner request, emits `request:new` |
| `PUT` | `/api/users/friend-request/:id/accept` | Protected | Accepts incoming pending request, adds both users as partners, emits `request:accepted` |
| `PUT` | `/api/users/friend-request/:id/reject` | Protected | Declines & deletes incoming pending request, emits `requests:changed` |
| `GET` | `/api/users/friend-requests` | Protected | Returns `{ incomingReqs, acceptedReqs }` |
| `GET` | `/api/users/outgoing-friend-requests` | Protected | Returns pending requests sent by current user |

### Chat & Video

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/chat/token` | Protected | Upserts user to Stream and returns `{ token, apiKey }` |
| `POST` | `/api/chat/prepare/:targetUserId` | Protected | Verifies partner status, upserts both users to Stream, returns `{ token, apiKey, channelId, targetUser }` |
| `POST` | `/api/chat/call` | Protected | Validates 1–7 partner `memberIds`, emits `call:invite` to online invitees, returns `{ callId, isGroup }` |

---

## Socket.IO Events Reference

Socket connections authenticate via the `jwt` cookie during the handshake.

| Direction | Event | Payload | Purpose |
| --- | --- | --- | --- |
| Server → Client | `presence:list` | `string[]` (user IDs) | Initial list of online users sent on connect |
| Server → Client | `presence:update` | `{ userId, online }` | Broadcast when a user comes online or goes offline (after 3s grace) |
| Server → Client | `request:new` | `{ sender }` | Real-time notification when someone sends you a partner request |
| Server → Client | `request:accepted` | `{ recipient }` | Real-time notification when your request is accepted |
| Server → Client | `requests:changed` | `{}` | Invalidates request queries (e.g., when a request is declined) |
| Server → Client | `friends:changed` | `{}` | Invalidates partner/user queries (e.g., when a partner is removed) |
| Server → Client | `call:invite` | `{ callId, isGroup, caller }` | Shows interactive **Join** call toast to invited partners |
| Client → Server | `match:find` | `{ practiceLanguage }` | Joins random matchmaking queue and pairs compatible online learners |
| Client → Server | `match:cancel` | — | Removes user from matchmaking queue |
| Client → Server | `match:leave` | — | Leaves active match room and notifies partner |
| Server → Client | `match:waiting` | `{ queueLength }` | Confirms user is queued waiting for a partner |
| Server → Client | `match:found` | `{ roomId, partner }` | Pairs two users into a Stream video room |
| Server → Client | `match:partner_left` | — | Notifies remaining user when their match partner leaves/disconnects |

---

## Database Models

- **`User`** (`backend/src/models/User.js`):
  - `fullName`, `email` (unique), `password` (bcrypt-hashed via `pre("save")`), `bio`, `profilePic`, `nativeLanguage`, `learningLanguage`, `location`, `isOnboarded` (boolean), `friends` (`ObjectId[]` referencing `User`), `timestamps`.
- **`FriendRequest`** (`backend/src/models/FriendRequest.js`):
  - `sender` (`ObjectId` → `User`), `recipient` (`ObjectId` → `User`), `status` (`"pending" | "accepted"`), `timestamps`.
  - Declining deletes the document; removing an existing partner deletes all `FriendRequest` documents between the pair so they can reconnect cleanly later.

---

## Project Structure

```text
.
├── package.json                      # Root build & start scripts (production)
├── backend/
│   ├── .env.example                  # Required backend environment variables
│   └── src/
│       ├── server.js                 # Express app, CORS, health check, static serving, HTTP + Socket.IO server
│       ├── polyfill.js               # Node buffer SlowBuffer compatibility polyfill
│       ├── controllers/
│       │   ├── auth.controller.js    # signup, login, logout, onboard
│       │   ├── user.controller.js    # recommendations, friends, requests, profile update
│       │   └── chat.controller.js    # Stream tokens, prepareChat, startCall
│       ├── lib/
│       │   ├── auth.js               # JWT signing/verification, cookie helpers, PUBLIC_USER_FIELDS
│       │   ├── db.js                 # Mongoose connection
│       │   ├── socket.js             # Socket.IO auth, presence, notifications, matchmaking
│       │   └── stream.js             # StreamChat client, upsertStreamUser, generateStreamToken
│       ├── middleware/
│       │   └── auth.middleware.js    # protectRoute JWT cookie check
│       ├── models/
│       │   ├── User.js
│       │   └── FriendRequest.js
│       ├── routes/
│       │   ├── auth.route.js
│       │   ├── user.route.js
│       │   └── chat.route.js
│       └── scripts/
│           ├── seedLearners.js       # Seeds 9 sample learners across diverse languages
│           └── clearDatabase.js      # Clears database collections for fresh local testing
└── frontend/
    ├── index.html
    ├── tailwind.config.js            # Custom minimal (default) & verba themes + 32 DaisyUI themes
    └── src/
        ├── App.jsx                   # Route gating, lazy-loaded Chat/Call/Match pages, socket init
        ├── main.jsx                  # React Query client, BrowserRouter, Stream CSS imports
        ├── constants/index.js        # THEMES, DEFAULT_THEME ("minimal"), LANGUAGES, AVATAR_STYLES, prompts
        ├── components/               # AuthLayout, Layout, UserCard, UserAvatar, ProfileForm, VideoCall, etc.
        ├── hooks/                    # useAuthUser, useLogin, useSignUp, useLogout, useSocket, useVideoCall, etc.
        ├── lib/                      # axiosInstance, api.js, socket.js, utils.js
        ├── pages/                    # Home, Explore, Messages, Notifications, RandomMatch, Chat, Call, Profile, Login, SignUp, Onboarding
        └── store/                    # usePresenceStore, useThemeStore (Zustand)
```

---

## Local Setup & Demo Accounts

### 1. Prerequisites
- **Node.js 20+**
- **MongoDB** (local instance or MongoDB Atlas URI)
- **GetStream account** (API Key + Secret from [getstream.io](https://getstream.io))

### 2. Configure Environment Variables

Create `backend/.env` (see [backend/.env.example](backend/.env.example)):

```env
PORT=5001
MONGO_URI=<your_mongodb_connection_string>
STREAM_API_KEY=<your_stream_api_key>
STREAM_API_SECRET=<your_stream_api_secret>
JWT_SECRET_KEY=<long_random_secret_string>
NODE_ENV=development
# Optional in development if frontend runs on a custom origin:
# CLIENT_URL=http://localhost:5173
```

### 3. Install Dependencies & Seed Demo Learners

```bash
# Backend
cd backend
npm install
npm run seed    # Optional: creates 9 sample learners in MongoDB & Stream
npm run dev     # Starts Express + Socket.IO on http://localhost:5001
```

In a separate terminal:

```bash
# Frontend
cd frontend
npm install
npm run dev     # Starts Vite dev server on http://localhost:5173
```

### 4. Demo Learner Accounts (Created by `npm run seed`)

All 9 seeded demo accounts share the password **`Password123!`**:

| Name | Email | Native | Learning | Location |
| --- | --- | --- | --- | --- |
| Arjun Varma | `arjun@verba.app` | Telugu | English | Hyderabad, India |
| Priya Sharma | `priya@verba.app` | Hindi | English | New Delhi, India |
| Sofia Martinez | `sofia@verba.app` | Spanish | English | Madrid, Spain |
| Lucas Dubois | `lucas@verba.app` | French | Spanish | Paris, France |
| Kenji Takahashi | `kenji@verba.app` | Japanese | English | Tokyo, Japan |
| Elena Rossi | `elena@verba.app` | Italian | English | Florence, Italy |
| Hans Becker | `hans@verba.app` | German | Spanish | Berlin, Germany |
| Ji-woo Park | `jiwoo@verba.app` | Korean | English | Seoul, South Korea |
| Mateo Silva | `mateo@verba.app` | Portuguese | English | São Paulo, Brazil |

*(Tip: Open two different browsers or an incognito window and log in as e.g. `arjun@verba.app` and `sofia@verba.app` to test live partner requests, chat, video calls, and random matchmaking side by side.)*

To wipe local test data:
```bash
npm run clear-db --prefix backend
```

---

## Production Build & Deployment

At the repository root:

```bash
npm run build   # Installs backend & frontend deps and builds frontend/dist
npm start       # Runs backend/src/server.js (NODE_ENV=production serves frontend/dist)
```

- When `NODE_ENV=production`, Express serves `frontend/dist` and falls back all non-API routes (`*`) to `index.html` for client-side routing.
- If `RENDER_EXTERNAL_URL` is set in production, `server.js` pings `${RENDER_EXTERNAL_URL}/api/health` every 13 minutes to keep free-tier Render instances warm.

---

## Troubleshooting

- **Cookie / login not sticking locally**: Ensure you access the frontend via `http://localhost:5173` (or `http://127.0.0.1:5173` matching `allowedOrigins` in `backend/src/server.js`) and that `NODE_ENV` in `backend/.env` is `development` (in `production`, cookies set `secure: true` which requires HTTPS).
- **Chat or Video says "service is not configured" (`503`)**: Check that `STREAM_API_KEY` and `STREAM_API_SECRET` are set in `backend/.env` and restart the backend server.
- **Camera / microphone doesn't start in video calls**: Browser permissions may be blocked or unavailable; `useVideoCall` catches permission errors so the call still joins in listen/chat-only mode.
- **Random match stays on "Looking for a partner..."**: At least two *different* authenticated users must be searching on `/match` simultaneously (the queue intentionally skips matching a user with another tab of their own account).

---

## Future Improvements

- Typing/unread message badges directly inside the `/messages` partner list
- Native vs. learning language verification / proficiency levels (Beginner, Intermediate, Fluent)
- Scheduled practice sessions & calendar invites between partners
- Automated unit and E2E test suite (Vitest + Playwright) in CI

---

## Contributing

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Run `npm run lint --prefix frontend` and `npm run build --prefix frontend` before committing.
3. Open a pull request describing the motivation and verification steps.
