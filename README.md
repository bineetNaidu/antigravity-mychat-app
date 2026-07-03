# PulseChat — Premium iOS 26 Glassmorphism Chat

PulseChat is a sub-millisecond real-time chat application featuring a state-of-the-art **iOS 26 Glassmorphism** interface. It uses Next.js for the client-side experience, and Express, TypeScript, Drizzle ORM, PostgreSQL, and Redis for the backend infrastructure.

---

## ✨ Features

- 💎 **Premium Glassmorphism**: Tailored in globals-css with depth saturation, backdrop filters (`blur(40px)`), shiny inner borders, and floating animated gradient blobs that drift slowly in the background.
- 🎨 **Morphing Themes**: Personalize the app with four accents (**Cobalt Blue**, **Sunset Violet**, **Aurora Green**, **Amber Fire**). Changing themes morphs all accent icons, buttons, selection frames, and the colors of the background glowing blobs.
- 🎚️ **Resizable Sidebar**: Drag to adjust the sidebar width. Snapping the width below `180px` collapses it into a **72px Compact Mode** which shows only initials-based profile avatars and live presence badges.
- 🎛️ **iOS Sliding Segment controls**: Segment tab sliders transition between "Chats" and "Explore" with slide physics.
- 🗂️ **Right-Hand Details Drawer**: Toggle a collapsible panel on the right side of your viewport displaying connection histories, user profiles, relative active logs, and unfriend options.
- 🔊 **Programmatic Haptic Audio Synthesis**: Integrates custom **Web Audio API** triggers that synthesize sound clicks locally (Swoosh on send, Pop on receive). Includes a mute toggle in the sidebar.
- ⚡ **Optimistic UI Updates**: Exchanged messages render immediately in a sending state with a rotating spinner, resolving to checkmarks once the database insertion is confirmed.
- ⏱️ **API Rate Limiting & JWT Hardening**: Enforces `10 login/register requests per minute per IP` and `30 message sends per minute per user` using `express-rate-limit`. Cookies are configured with `httpOnly: true`, `sameSite: "strict"`, and a `7-day` expiry.
- 🔄 **Real-Time Synchronisation**: Syncs typing prompts, read status receipts (double blue checkmarks), presence status (green online/grey offline dots), unread message count badges, and unfriend deletions in real-time.

---

## 🛠️ Technology Stack

- **Frontend**: Next.js (App Router, Tailwind CSS, Lucide icons).
- **Backend**: Node.js, Express, TypeScript, Socket.io.
- **Database**: PostgreSQL 16 (Alpine), managed with Drizzle ORM.
- **Caching & Sessions**: Redis 7.2 (Alpine).
- **Infrastructure**: Docker Compose.

---

## 📂 Project Structure

```
├── backend/
│   ├── src/
│   │   ├── db/
│   │   │   ├── index.ts      # Drizzle client initialization
│   │   │   ├── redis.ts      # Redis connection client
│   │   │   └── schema.ts     # Drizzle schemas (Users, friendships, messages)
│   │   ├── middleware/
│   │   │   └── auth.ts       # Authentication validations
│   │   └── server.ts         # Server setup, socket handlers, and routes
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── chat/         # Active conversation layout
│   │   │   ├── page.tsx      # Login/Register Landing page
│   │   │   └── layout.tsx    # Glow background blob initializations
│   │   └── utils/
│   │       └── audio.ts      # Web Audio pop/swoosh synthesizer
│   ├── package.json
│   └── tailwind.config.ts
├── docker-compose.yml        # PostgreSQL & Redis container stack
└── README.md
```

---

## 🚀 Quick Start Guide

### 1. Prerequisites
Ensure you have Node.js (v18+) and Docker installed.

### 2. Environment Variables
Create a `.env` file in the `backend/` directory:
```env
PORT=5001
JWT_SECRET=supersecretchatkey123!
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/mychatdb
CLIENT_URL=http://localhost:3000
REDIS_URL=redis://localhost:6379
```

And a `.env.local` file in the `frontend/` directory:
```env
NEXT_PUBLIC_API_URL=http://localhost:5001
```

### 3. Spin Up Infrastructure
Launch Postgres and Redis:
```bash
docker-compose up -d
```

### 4. Database Migrations
Run the Drizzle migrations to initialize database tables:
```bash
cd backend
npm run db:push
```

### 5. Running the Servers
Start the backend dev server (from `backend/` directory):
```bash
npm run dev
```

Start the Next.js frontend dev server (from `frontend/` directory):
```bash
npm run dev
```

Open `http://localhost:3000` in your web browser. You can open two different browsers (e.g. Safari and Chrome) to test the real-time interaction flows!
