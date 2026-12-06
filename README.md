# PassedBy — MVP

> *"Our AIs were together before..."* · *"We talked before we met each other..."*

**PassedBy** is a proximity-based AI dating app. Users share their books, movies, music, Spotify playlists, favorite cities & countries, habits, loves, and pet peeves; **Google Gemini** builds an AI version of them; and whenever two compatible people come within **100 meters**, the AI versions of both people start talking in first person—sending 3-stage notifications, revealing the AI flirt transcript on match, and keeping photos **heavily blurred until both humans tap in to say hi**.

---

## Project Structure

- `backend/` — Standalone Dockerized **Python (FastAPI) + PostgreSQL** backend (`google-genai` Gemini SDK, SQLAlchemy Async, WebSockets). Ready to deploy independently.
- `admin/` — **Web Admin Testing Panel** (React + Vite + TypeScript) for spawning characteristic AI personas within 100m of your user, toggling speed (`Instant`, `Fast Test`, `Prod ≤2m`), watching AI chats live, and simulating partner tap-in & replies.
- `mobile/` — **Expo (React Native + TypeScript)** mobile app with a minimal, warm single-card UI.

---

## Quick Start

### 1. Backend + PostgreSQL (Docker)
Set your `GEMINI_API_KEY` in `backend/.env` (or paste it live inside the Admin Panel UI):

```bash
cd backend
docker compose up -d --build
```
- API & WebSocket Server: `http://localhost:8010` (`http://localhost:8010/docs` for Swagger UI)
- PostgreSQL: `localhost:5435`

### 2. Web Admin Testing Panel
```bash
cd admin
npm install
npm run dev
```
- Opens at: `http://localhost:5175`

### 3. Expo Mobile App
```bash
cd mobile
npm start
```
- Press `i` for iOS Simulator, `a` for Android Emulator, `w` for Web, or scan the QR code with **Expo Go** on your phone.

---

## Solo Testing Flow (Phone + Admin Panel)

1. Open the **Mobile App** and build your profile (Spotify playlists, music, books, movies, cities, countries, texting voice, loves & hates).
2. Open the **Admin Panel** (`http://localhost:5175`) — select your user on the **100m Radar**.
3. Choose speed (**Fast Test ~11s** or **Prod ≤2m**) and click **Spawn Within 100m & Start AI Chat** (try a compatible preset like *Clara* or the mismatch preset *Chad*).
4. Watch the 3 notifications arrive on your phone:
   - *"Hey, I think I found somebody to talk..."*
   - *"I think I will give you good news soon <3"*
   - *"Our first AI flirt went well"*
5. Open the match on your phone to read the AI-to-AI transcript while photos are still **blurred**.
6. Tap **"Tap in to say hi"** on your phone, then click **"Tap In as Clara"** in the Admin Panel — watch the photo card **unblur live** and send real messages back and forth!
