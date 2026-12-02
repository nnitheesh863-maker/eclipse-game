# API Documentation — Eclipse Astrolabe

Base URL: `/api`

## Health
- `GET /api/health` — Returns service health and database mode (`mongodb` or `memory-fallback`).

## Authentication
- `POST /api/auth/register` — `{ username, email, password }` -> `201 { token, user, profile }`
- `POST /api/auth/login` — `{ email, password }` -> `200 { token, user, profile, progress }`
- `POST /api/auth/logout` — `200 { ok: true }`
- `GET /api/auth/session` *(Bearer)* — Returns authenticated user, profile, and level progress.

## Player
- `GET /api/player/profile` *(Bearer)* — Returns `PlayerProfile` and `GameProgress[]`.
- `PATCH /api/player/profile` *(Bearer)* — Updates `displayName` or `avatar`.
- `GET /api/player/stats` *(Bearer)* — Returns profile, progress, recent sessions, and global rank.

## Game & Sessions
- `GET /api/game/levels` — Lists metadata for all 5 levels.
- `GET /api/game/levels/:levelId` — Returns metadata for a single level.
- `POST /api/game/progress` *(Bearer)* — Saves progress record for a level.
- `POST /api/game/sessions/start` *(Bearer)* — Creates an active `GameSession`.
- `POST /api/game/sessions/complete` *(Bearer)* — Server-authoritatively validates completion metrics, computes score, unlocks next level, awards achievements, and emits `leaderboard:updated` over Socket.IO.

## Leaderboard
- `GET /api/leaderboard?page=1&limit=15` — Paginated global leaderboard sorted by `totalScore` desc, `completedLevels` desc.
- `GET /api/leaderboard/me` *(Bearer)* — Returns the authenticated player's rank.

## Socket.IO Events
- Client -> Server: `session:status` (`{ levelId, status }`)
- Server -> Client: `leaderboard:updated` (top entries array), `achievement:unlocked` (achievement object), `observatory:activity`
