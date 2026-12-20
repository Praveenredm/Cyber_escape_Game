# CYBER ESCAPE

A complete, polished, low-poly 3D endless parkour runner set on the neon rooftops of **2099**, built with **Three.js**, **JavaScript ES modules**, **Vite**, **GSAP**, and **Howler.js**.

## Story

In the year 2099, a megacorporation controls the skyline. You are a hacker who just exfiltrated classified AI data. Security drones, laser gates, and autonomous defenses are closing in—sprint across endless skyscraper rooftops, jump chasms, slide under barriers, collect glowing energy cores, and survive as long as possible.

## Features

- **3D Low-Poly Cyberpunk World**: Instanced skyline skyscrapers with procedural glowing windows, floating holographic billboards, retro horizon sun, moving low-poly clouds, flying traffic streaks, atmospheric fog, and dynamic district lighting.
- **Three Rooftop Districts**: Smoothly transitions between **Neon District**, **Industrial Sector**, and **Sky Tower District**.
- **Responsive Parkour Gameplay**: Three-lane switching (`-3`, `0`, `+3`), jumping with coyote time and input buffering, fast-fall sliding with reduced hitbox height, and procedural humanoid running/jumping/sliding/landing/crash animations.
- **Five Obstacle Types + Rooftop Gaps**: Laser barriers, overhead slide barriers, patrolling security drones, moving lane blocks, security gates with open portals, and warning-marked rooftop gaps.
- **Power-Ups & Collectibles**: Energy cores (10 pts), bonus cores (50 pts), combo bonuses, **Energy Shield**, **Core Magnet**, **Slow Motion**, and **2x Score Multiplier**.
- **Progressive Difficulty**: Easy (`0–500m`), Medium (`500–1500m`), Hard (`1500–3000m`), and Extreme (`3000m+`) with a fair maximum speed cap.
- **Full UI & Persistence**: Loading screen, animated Main Menu over the live 3D city, Gameplay HUD, Pause Menu, Game Over summary, Settings, Runner Suit skins (unlockable with cores), Achievements, Daily Mission, and `LocalStorage` persistence.
- **Audio System**: Howler.js integration with a zero-error procedural Web Audio synthesizer for SFX and an atmospheric synthwave background pulse (starts after first user gesture).
- **Mobile Ready**: Touch swipe gestures and optional on-screen directional controls.
- **Graphics Options**: High (Bloom + Shadows), Medium (Shadows), and Low (Battery/Mobile mode).

## Controls

| Action | Desktop | Mobile |
|---|---|---|
| Move Left | `A` / `←` | Swipe Left |
| Move Right | `D` / `→` | Swipe Right |
| Jump | `Space` / `W` / `↑` | Swipe Up |
| Slide | `S` / `↓` | Swipe Down |
| Pause / Resume | `P` / `Esc` | HUD Pause Button |

## Project Structure

```text
src/
├── main.js
├── core/         # Game loop, constants, SceneManager, Renderer, Camera, GameState
├── player/       # Player model & skins, controller, physics, procedural animation
├── world/        # City skyline, Rooftop segments, Environment, Lighting, WorldGenerator
├── gameplay/     # Obstacles, Coins, Power-Ups, Collision, Difficulty, Score/Missions
├── systems/      # Input, Audio, ParticleSystem, SaveManager (LocalStorage)
├── ui/           # MainMenu, HUD, PauseMenu, GameOver, Settings
└── styles/       # style.css
```

> **Note on Physics**: Instead of bundling a heavy WASM physics engine (like Rapier 3D) for a deterministic 3-lane arcade runner, collision and ground/gap detection use tight, zero-allocation AABB math in `PlayerPhysics` and `CollisionManager` for instant startup and consistent high frame rates.

## Getting Started

```bash
npm install
npm run dev
```

Open the local URL printed by Vite in your browser.

## Production Build

```bash
npm run build
npm run preview
```

## Deployment

### Vercel
1. Push this repository to GitHub/GitLab.
2. Import the project in Vercel.
3. Framework preset: **Vite** (build command: `npm run build`, output directory: `dist`).
4. Deploy.

### Netlify
1. Push this repository to GitHub/GitLab.
2. Create a new site from Git in Netlify.
3. Build command: `npm run build`, Publish directory: `dist`.
4. Deploy.
