# Verba – Language Exchange Platform

A full-stack web app that connects language learners with native speakers. You teach your native
language and practice the one you are learning through real-time chat and video calls.

**Live demo:** https://verba-eeyc.onrender.com (free Render instance, so the first load can take ~30 s)

## Features

- **Partners** – browse learners, filter by language or online status, and send partner requests.
  Suggestions are ranked by language compatibility (they speak what you learn and learn what you speak).
- **Real-time chat** – built on Stream Chat: typing indicators, message reactions, threads and persistent history.
- **Video calls** – 1-on-1 and group calls (up to 8 people) on Stream Video, with screen sharing and recording.
  Invited partners get a live notification with a join button.
- **Random match** – get paired with an online learner for a video call. A small matchmaking queue on the
  server scores waiting users by language fit (mutual native speakers first).
- **Online presence** – online/offline status is tracked with Socket.IO, not faked.
- **Auth** – JWT in an httpOnly cookie, bcrypt-hashed passwords, protected REST routes, and the same JWT is
  used to authenticate the socket connection.
- **UI** – responsive React + Tailwind/DaisyUI interface with 33 selectable themes.

## Tech stack

| Layer    | Tools |
| -------- | ----- |
| Frontend | React 19, Vite, React Router, TanStack Query, Zustand, Tailwind CSS, DaisyUI |
| Backend  | Node.js, Express, MongoDB (Mongoose), Socket.IO, JWT, bcrypt |
| Realtime | Stream Chat & Stream Video SDKs, Socket.IO |

## Architecture

```
React client ──REST (axios, cookie auth)──▶ Express API ──▶ MongoDB
     │                                          │
     ├──Socket.IO (presence, requests, ─────────┘
     │            call invites, matchmaking)
     │
     └──Stream SDKs (chat messages, video) ◀── tokens issued by /api/chat/token
```

- The backend never stores messages; Stream holds chat history. The backend issues Stream user tokens
  and keeps Stream user profiles in sync with MongoDB.
- A chat channel / 1-on-1 call id is built from the two user ids (sorted), so both users always open the same channel.
- TanStack Query caches server state. Socket events invalidate the affected queries, so request counts
  and partner lists update without polling.

## Project structure

```
backend/src
  controllers/   auth, user (partners & requests), chat (Stream tokens, calls)
  lib/           auth helpers, db, socket (presence + matchmaking), stream
  middleware/    protectRoute (JWT check)
  models/        User, FriendRequest
  scripts/       seedLearners, clearDatabase
frontend/src
  components/    layout, cards, dialogs, video call view
  hooks/         auth, socket, video call, partner requests
  pages/         Home, Explore, Messages, Requests, Random match, Chat, Call, Profile, Login, Sign up, Onboarding
  store/         theme and online-presence stores (Zustand)
```

## Running locally

Requirements: Node.js 20+, a MongoDB database, and a free [Stream](https://getstream.io) app (API key + secret).

`backend/.env`

```
PORT=5001
MONGO_URI=<your mongodb uri>
STREAM_API_KEY=<stream key>
STREAM_API_SECRET=<stream secret>
JWT_SECRET_KEY=<any long random string>
NODE_ENV=development
```

```bash
cd backend
npm install
npm run seed   # optional: adds 9 demo learners
npm run dev    # http://localhost:5001
```

```bash
cd frontend
npm install
npm run dev    # http://localhost:5173
```

For production, `npm run build` at the repo root builds the frontend and `npm start` serves it from Express.

## API

| Method | Route | Description |
| ------ | ----- | ----------- |
| POST | `/api/auth/signup` | Create account |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/logout` | Log out |
| POST | `/api/auth/onboarding` | Set languages, bio and avatar |
| GET | `/api/auth/me` | Current user |
| GET | `/api/users` | Suggested learners |
| GET | `/api/users/friends` | My partners |
| DELETE | `/api/users/friends/:id` | Remove partner |
| PUT | `/api/users/profile` | Update profile |
| POST | `/api/users/friend-request/:id` | Send request |
| PUT | `/api/users/friend-request/:id/accept` | Accept request |
| PUT | `/api/users/friend-request/:id/reject` | Decline request |
| GET | `/api/users/friend-requests` | Incoming + accepted requests |
| GET | `/api/users/outgoing-friend-requests` | Requests I sent |
| GET | `/api/chat/token` | Stream token |
| POST | `/api/chat/prepare/:userId` | Open a chat with a partner |
| POST | `/api/chat/call` | Start a 1-on-1 or group call |

Socket events: `presence:list`, `presence:update`, `request:new`, `request:accepted`, `call:invite`,
`match:find`, `match:found`, `match:cancel`, `match:leave`, `match:partner_left`.
