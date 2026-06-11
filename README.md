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

### 1. Install dependencies

```bash
npm install
```

### 2. Create a Supabase project (free tier is fine)

1. Go to [supabase.com](https://supabase.com) → New project.
2. **SQL Editor** → New query → paste the entire contents of `supabase/schema.sql` → **Run**.
3. **Authentication → Sign In / Up → Anonymous sign-ins → Enable** (Quizzler uses anonymous auth with usernames — no email needed to play).

### 3. Configure environment

```bash
cp .env.example .env
```

Fill in from Supabase **Settings → API**:

```
EXPO_PUBLIC_SUPABASE_URL=https://yourproject.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

### 4. Run it

```bash
npm start          # then press w (web), i (iOS sim), a (Android)
```

On your phone: install **Expo Go**, scan the QR code.

**To test multiplayer alone:** open the app in two browser windows (or phone + browser), sign in with two different usernames, and pick the same topic — you'll be matched against yourself.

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
