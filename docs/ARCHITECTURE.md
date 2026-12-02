# Architecture — Eclipse Astrolabe

## Overview

Eclipse Astrolabe uses a decoupled monorepo architecture:

- **`shared/`**: Deterministic astronomical math (`normalizeAngle`, `angularDifference`), difficulty presets, level metadata, achievements, and server-authoritative `computeLevelScore`.
- **`frontend/`**: ES6+ modular Three.js 3D engine, physics/collision, procedural PBR environment & character rig, Web Audio synthesizer, GSAP UI animations, and REST/Socket.IO clients.
- **`backend/`**: Express.js REST API, Zod input validation, bcrypt + JWT authentication, Mongoose persistence (with automatic in-memory fallback when `MONGODB_URI` is unconfigured), and Socket.IO real-time leaderboard/achievement broadcasting.

## Frontend Runtime Loop

1. `GameLoop` drives delta-time `requestAnimationFrame` ticks and automatically pauses when `document.hidden` is true.
2. `InputController` captures keyboard, mouse drag/pointer-lock, wheel zoom, and mobile touch pad input.
3. `PhysicsController` + `CollisionSystem` execute coyote-time jumping, platform/cylinder collision, and fall detection.
4. `CollapsingTiles` tracks single-trigger 2.0-second floor collapse stages (`0.0s -> 0.5s -> 1.0s -> 1.5s -> 2.0s`).
5. `StarTriangulation`, `AstrolabeController`, and `UmbraPenumbraSystem` compute live 3D shadow projections and angle alignment.
6. `GameState` emits throttled/event-driven updates to `GameHUD` rather than polling DOM elements every frame.
