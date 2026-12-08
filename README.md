# Decodify: Cyber Breakpoint

**Decodify: Cyber Breakpoint** is a 2D cyber-adventure platformer built with Phaser 3 + TypeScript + Vite on top of the **Decodify Starter Kit**.

Three sectors (`1-1 System Boot`, `1-2 Firewall Run`, `1-3 Core Breach`), the original **Signal Pulse** (`E`) relay-and-bridge mechanic, a neon cyber visual system, three lives, Data Shards, stompable patrol bots, kinetic springs, hover platforms, NPCs, local procedural WAV audio, mobile touch controls, a level validator, and a live physics tuning panel all work out of the box.

## Story

Rogue corruption has fractured **World 1: The Corrupted Network**, severing sector uplinks and locking hard-light transit bridges behind dormant transceivers. Playing as the **Cyber Runner**, you infiltrate compromised firewall decks, recover scattered **Data Shards**, disable autonomous patrol bots, and emit localized **Signal Pulses** to restore relay-linked bridges and reach the final Core Gate.

## Installation and development

Install **Node 22.12+ LTS** (`node -v` to verify).

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

On Windows PowerShell, if `npm` fails with a script execution policy error, run `npm.cmd` (or use Command Prompt or Git Bash). Open the printed local URL, press Enter twice, and play. Use `npm run check` to verify level schemas, types, unit tests, and the production Vite build.

## Keep the name

The game must remain named **Decodify** across the title screen, browser tab (`index.html`), this README heading, and `package.json`. Change the levels, hero, story, mechanics, art, and audio, but keep the name so judging compares every team against the same baseline.

## Controls

| Action | Keys |
| :--- | :--- |
| Move | `A` / `D` or Left / Right |
| Jump | `Space`, `W`, `Z`, or Up |
| Emit Signal Pulse | `E` (edge-triggered) |
| Mute / Unmute Audio | `M` |
| Pause | `Esc` or `P` |
| Restart level | `R` |
| Unlock all levels (Level Select) | `U` |
| Tuning panel | `~` (backtick) |
| Erase saved progress | `R` twice on the title screen |

Touch devices get on-screen controls automatically (including a Signal Pulse `⚡` button). Local synthesized audio files live in `public/audio/` (`jump.wav`, `coin.wav`, `stomp.wav`, `hurt.wav`, `pulse.wav`, `complete.wav`, `music.wav`) and are guarded so missing files never break gameplay.

## Levels (World 1: The Corrupted Network)

1. **`1-1` — System Boot (`cyber` theme):** Introduces Cyber Runner movement, jumping, Data Shard collection, patrol bot stomping, kinetic springs, and the Uplink Goal.
2. **`1-2` — Firewall Run (`core` theme):** Introduces moving hover platforms, lethal plasma spikes, patrol bots, and upper/lower collectible routes.
3. **`1-3` — Core Breach (`core` theme):** Combines moving platforms, hazards, and patrol bots with two isolated **Signal Pulse** puzzles (`alpha` and `beta` relay/bridge channels) leading to the final Core Gate.

## Custom Signal Pulse Mechanic

- **Input:** Pressing `E` (edge-triggered in `InputManager.ts`) or tapping `⚡` (`TouchControls.ts`) emits a radial Signal Pulse around the player.
- **Relays (`SignalRelay.ts`):** When a pulse hits within a relay's configured `radius` (default `96 px`), it locks onto that relay's `channel` (`alpha`, `beta`, etc.) without affecting unrelated channels.
- **Hard-light Bridges (`SignalBridge.ts`):** Matching bridges start inactive (pass-through holographic outline) and solidify into walkable platforms for `5500 ms`, flashing an amber expiration warning in the final `1500 ms`. Pressing `E` again near the relay cleanly refreshes the countdown.
- **Controller & HUD (`SignalSystem.ts`, `HudScene.ts`):** Managed via deterministic frame-delta updates in `SignalController` with live countdown telemetry and progress bar feedback in the HUD, cleaned up automatically on level restart or scene shutdown.

## Hackathon rules and judging

- **Time and cutoff:** 5 hours. The top 50 teams qualify for the Onsite Final.
- **AI coding assistants:** Cursor, Copilot, Claude, Codex, and similar tools are allowed. Test and understand every change you submit.
- **Originality rule:** Copying tutorial examples from [docs/CHALLENGES.md](docs/CHALLENGES.md) (`Bouncer`, `Gem`, `npc.keeper`) unchanged only meets the minimum `R3`/`R4` baseline. High Creativity scores require original mechanics, enemies, level design, or visual identity.
- **Deliverables:** Your GitHub repository (or project folder), a **2 to 5 minute demo or explanatory video** showing your changes and gameplay, and a short change summary in your README (plus offline AI proof if you implement the AI track; a live URL is optional).

### Scoring rubric (100% Base + Up to 15% Bonus)

| Criterion | Weight | What judges look for |
| :--- | :---: | :--- |
| Gameplay and Fun | 30% | Playable, readable, fair progression, enjoyable for a first-time player |
| Technical Execution | 25% | Clean data-driven code, zero console errors, passes `npm run check` |
| Creativity and Identity | 25% | Original mechanics, enemies, level ideas, art, or theme |
| Craft and Polish | 20% | Controls, visual readability, juice, feedback, audio |
| AI Integration (Optional Bonus) | Up to +15% | Runtime AI feature (dialogue, levels, cast) with graceful offline fallback |

A strong non-AI game competes at full 100% weight. If you add AI, the game must still boot and finish with the AI gateway switched off.

## What is in the box

- **World 1: The Corrupted Network** — **1-1 "System Boot"**, **1-2 "Firewall Run"**, and **1-3 "Core Breach"**, plus `_template.json` for new levels.
- **Original Signal Pulse mechanic** (`src/systems/SignalSystem.ts`, `src/entities/SignalRelay.ts`, `src/entities/SignalBridge.ts`): press `E` (or tap `⚡` on touch devices) near a Signal Relay to activate matching hard-light Signal Bridges for `5500 ms` (press again to refresh).
- **Cyber visual identity** (`src/config/theme.ts`, `src/core/textures.ts`, `src/core/background.ts`) with neon cyan/purple/green palettes, parallax cyber grids, circuit patterns, and glow effects.
- **Local synthesized audio** (`src/systems/AudioManager.ts`, `public/audio/*.wav`) with persistent mute (`M`) and safe missing-file guards.
- **Live tuning panel** (`~`) to adjust gravity, jump height, and acceleration during play.
- **Level validator** (`npm run validate`) checking ragged maps, unknown legend characters, spawns inside walls, Signal Relay/Bridge channel schemas, and missing goals.
- **Unit and E2E tests** via Vitest and Playwright (`tests/`).
- **Optional AI seam** in `src/ai/client.ts` (`ask`, `askJson`, `askLines`, `25 s` timeout) wired through Vite's `/llm` dev proxy for FreeLLMAPI or any OpenAI-compatible `/v1` endpoint. Read [docs/AI.md](docs/AI.md) before using it (unused by default).

## Project map

```text
src/
  main.ts                 Phaser config + scene list
  types.ts                shared, Phaser-free data types
  ai/client.ts            optional OpenAI-compatible client (unused by default)
  config/                 game size, depth, physics tuning, cyber themes
  core/                   event bus, entity registry, procedural cyber art, animations
  content/                hero spec + custom entity registrations
  data/legend.ts          map character -> tile kind rules
  entities/               Player, Enemy, Walker, Coin, Npc, Goal, MovingPlatform, SignalRelay, SignalBridge
  levels/                 worlds.ts + world1/{1-1,1-2,1-3}.json
  scenes/                 Boot, Title, LevelSelect, Game, HUD, Pause, Result
  systems/                input, save, run state, level builder, signal pulse, audio
  ui/                     Button, TuningPanel, TouchControls
  utils/                  math, level validation
public/
  assets/                 starter demo character PNGs
  audio/                  local synthesized WAV effects and cyber loop
scripts/
  validate-levels.ts      level JSON validator
  verify-submission.ts    one-command pre-submission check (npm run check)
docs/                     CHALLENGES.md, CHARACTERS.md, AI.md, EXTENDING.md, LEVEL_FORMAT.md, TUNING.md, ASSETS.md, Decodify_Problem_Statement.pdf
```

## Common tasks

| I want to... | Do this |
| :--- | :--- |
| Draw a character | Put art in `public/assets/`, load in `PreloadScene`, point a texture key at it |
| Change the hero's look | Draw a 256x32 sheet and point `PLAYER_SPEC.texture` at it |
| Change how the hero moves | Subclass `Player` and return it from `createPlayer` |
| Add an NPC | Add `"type": "npc.keeper"` in level JSON, or register a type in `src/content/index.ts` |
| Add an enemy | Copy `Walker`, change `tick()`, register in `src/content/index.ts` |
| Add a level | Copy `_template.json`, import and add it in `src/levels/worlds.ts` |
| Change physics feel | Press `~` and tune live, then copy values into `src/config/physics.ts` |
| Add sound | Follow [CHALLENGES.md](docs/CHALLENGES.md#challenge-11--give-it-a-voice) |
| Add runtime AI (Bonus) | Follow [docs/AI.md](docs/AI.md) |

## Scripts and submission check

Run `npm run check` before submitting. It verifies that the `Decodify` name is intact, checks `src/` for hardcoded API keys, and runs `validate`, `typecheck`, `test`, and `build`.

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start Vite dev server with hot reload |
| `npm run check` | Run Decodify identity check, secret scan, `validate`, `typecheck`, `test`, and `build` |
| `npm run build` | Type-check and build static files into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright smoke test (`npx playwright install chromium` once) |
| `npm run validate` | Validate every level JSON |
| `npm run format` | Run Prettier across the project |

## Deploying (optional)

`vite.config.ts` sets `base: './'`, so `dist/` works on Vercel, Netlify, or GitHub Pages. Never commit `.env.local` or put real provider keys in `VITE_` variables.

## Asset Credits

- **Starter Architecture & Demo Assets (`public/assets/demo-*.png`):** [Forkship/Decodify_Starter](https://github.com/Forkship/Decodify_Starter) starter repository.
- **Cyber Visuals & Sprites (`src/core/textures.ts`, `src/core/background.ts`):** Original procedural Canvas 2D textures and parallax grids generated in code at boot for *Decodify: Cyber Breakpoint* (no external image dependencies).
- **Sound Effects & Background Music (`public/audio/*.wav`):** Original synthesized PCM WAV assets (`jump.wav`, `coin.wav`, `stomp.wav`, `hurt.wav`, `pulse.wav`, `complete.wav`, `music.wav`) generated specifically for *Decodify: Cyber Breakpoint* (no external audio dependencies).

## Known Limitations

- **Optional AI Track Deferred:** The `src/ai/client.ts` helper exists from the starter kit and is intentionally not wired into gameplay; the game runs 100% offline.
- **Single-Player Local Persistence:** Progress (`unlocked` levels and per-sector best scores/shards) and mute state persist in browser `localStorage` rather than a backend database.
- **Bundle Size Notice:** `vite build` bundles Phaser into the main JS chunk (`> 500 kB`), producing a non-blocking chunk-size advisory during production builds.
- **Browser Audio Autoplay Policy:** Background music begins upon entering a level after the initial user key/pointer gesture on the Title or Level Select screens, subject to browser audio policies.

## Note for organizers and judges

Read [docs/Decodify_Problem_Statement.pdf](docs/Decodify_Problem_Statement.pdf) and [docs/CHALLENGES.md](docs/CHALLENGES.md) before kickoff. On Level Select, press **`U`** to unlock every level in a team's build immediately so you can reach custom levels (`1-1`, `1-2`, `1-3`) in seconds.
