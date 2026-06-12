# 🕹️ QUIZZLER

A retro 8-bit multiplayer trivia battle game — a spiritual successor to QuizUp. Challenge real players worldwide on 15 topics or community-made quizzes, climb per-topic ELO leaderboards, and meet **Quizzler Singh**, your pixel-art sardar quizmaster.

Built with **Expo (React Native + TypeScript)** — one codebase for iOS, Android, and web — and **Supabase** (Postgres + Realtime + Auth) for live matchmaking, rankings, and custom quizzes.

## Features

- ⚔️ **Real-time 1v1 multiplayer** — atomic matchmaking queue, live opponent score during the match
- 🏆 **Per-topic ELO ratings** + global XP leaderboard
- ✏️ **Quiz Forge** — create and publish your own quizzes for the community
- 🤖 **Singh-Bot practice mode** when no challenger is online
- 🎵 Original chiptune soundtrack + SFX (generated NES-style square/triangle/noise synthesis)
- 👳 Pixel-art mascot with 5 expressions that reacts to your answers

## Setup (one time, ~10 minutes)

### 0. Prerequisites

- **Node.js 20.19+** and npm ([nodejs.org](https://nodejs.org)) — required by React Native 0.81 / Expo SDK 54
- A free **Supabase** account ([supabase.com](https://supabase.com))
- Optional, only for regenerating pixel art / chiptunes: **Python 3** with `pip install pillow numpy`

### 1. Install dependencies

```bash
npm install --legacy-peer-deps
```

(`--legacy-peer-deps` avoids a known peer-dependency conflict in the React 19 / Expo SDK 54 ecosystem.)

### 2. Create a Supabase project (free tier is fine)

Supabase provides the entire backend: the Postgres database, the auto-generated REST API the app calls through `supabase-js`, anonymous auth, and the Realtime channels used for matchmaking and live scores.

1. [supabase.com](https://supabase.com) → **New project**. Pick any name/region; set a strong database password (you won't need it day-to-day).
2. If asked about API settings during creation, keep **Data API enabled** and **automatically expose new tables enabled** — the app's tables must be reachable by the client (Row Level Security policies in the schema control what each user can actually do). Enabling **automatic RLS** is also recommended as a safety net.
3. **SQL Editor → New query** → paste the entire contents of `supabase/schema.sql` → **Run**. This creates all tables, RLS policies, the matchmaking + scoring functions, leaderboard views, and enables Realtime. It must run exactly once on a fresh project.
4. **Authentication → Sign In / Up → Anonymous sign-ins → Enable.** Quizzler signs players in anonymously with just a username — no email/password — and this is off by default. If you skip this, login fails with an anonymous-auth error.

### 3. Configure environment variables

The app reads its Supabase connection from a local `.env` file that is **gitignored and never committed** — each developer/machine supplies its own:

```bash
cp .env.example .env
```

Then open `.env` and fill in both values from your Supabase dashboard (**Settings → API**):

| Variable | Where to find it | What it is |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Settings → API → Project URL | Your project's API endpoint, e.g. `https://abcd1234.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Settings → API → Project API keys → `anon` `public` | The public client key (a long `eyJ...` JWT) |

Notes:

- The `EXPO_PUBLIC_` prefix is required — Expo only embeds env vars with this prefix into the app bundle.
- The **anon key is safe to ship in a client app** (every Supabase app does); it only grants what your RLS policies allow. Never put the `service_role` key anywhere in this project.
- Env vars are baked in at bundle time: after editing `.env`, **restart the dev server** (`Ctrl+C`, then `npm start`). If a change doesn't seem to apply, clear the cache: `npx expo start -c`.
- If `.env` is missing or empty the app still builds — the title screen will show a "Supabase is not configured" notice instead of the login form.

### 4. Run it

```bash
npm start          # then press w (web), i (iOS simulator), a (Android emulator)
```

On a physical phone: install **Expo Go** (App Store / Play Store), make sure the phone is on the same Wi-Fi as your computer, and scan the QR code from the terminal.

**To test multiplayer alone:** open the app in two browser windows (or phone + browser), sign in with two different usernames, and pick the same topic — you'll be matched against yourself.

### Troubleshooting

- **"Invalid path specified in request URL" on sign-in** → your `EXPO_PUBLIC_SUPABASE_URL` is malformed. It must be exactly `https://<project-ref>.supabase.co` — no trailing slash, no quotes, and not the `supabase.com/dashboard/...` URL. The title screen will describe the exact problem if config validation fails. Restart with `npx expo start -c` after fixing.
- **"Sign-in failed / anonymous provider disabled"** → step 2.4 (enable Anonymous sign-ins).
- **Login works but topics/matches error** → `supabase/schema.sql` didn't run, or ran partially; re-run it on a fresh project.
- **Stuck on "SEARCHING FOR A CHALLENGER"** with a second player queued → Realtime not enabled on the tables; the schema's last two `alter publication` lines must have run (the app also polls every 3s as a fallback, so matches still form within seconds).
- **Changed `.env` but app ignores it** → restart with `npx expo start -c`.
- **Expo Go says "Project is incompatible with this version of Expo Go"** → the project's Expo SDK must match the Expo Go app, and iOS Expo Go only supports the latest SDK. Fix by upgrading the project: `npm install expo@<version-expo-go-expects> --legacy-peer-deps && npx expo install --fix`, then restart.

## How multiplayer works

1. Player taps a topic → questions are fetched (Open Trivia DB or the custom quiz) → `join_queue` RPC runs atomically: if someone is waiting on that topic, a match row is created with a shared question set; otherwise the player is enqueued.
2. The waiting player is notified via Supabase Realtime (with a polling fallback).
3. During the match, scores stream between players over a Realtime broadcast channel.
4. Each player submits their score via the `submit_score` RPC; when both are in, the database settles the winner, updates per-topic **ELO ratings** (K=32), and awards XP (score + 50 win bonus).

## Project structure

```
app/                  # expo-router screens
  index.tsx           # title screen / username sign-in
  searching.tsx       # matchmaking
  match/[id].tsx      # live match (also Singh-Bot practice via id='bot')
  (tabs)/             # Play, Ranks, Create, Profile
components/           # PixelButton, PixelPanel, Mascot
lib/                  # supabase, auth, opentdb, audio, theme
assets/images/        # pixel-art mascot sprites + icon
assets/audio/         # chiptune music + SFX (WAV)
supabase/schema.sql   # full database schema — run in Supabase SQL editor
```

## Scaling notes

- Matchmaking and score settlement run inside Postgres functions (`security definer`), so they're race-safe and clients can't cheat ratings.
- Stale queue entries are auto-purged after 2 minutes.
- To go bigger later: move question banks into Postgres, add friend challenges (a `challenges` table + push notifications via Expo), and ship store builds with `eas build`.

## Shipping to app stores

```bash
npm install -g eas-cli
eas build --platform all      # requires free Expo account; Apple/Google dev accounts to publish
```
