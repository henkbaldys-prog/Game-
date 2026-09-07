# Neon Snake

A small, self-contained browser game built with [Vite](https://vitejs.dev/) and the HTML5 canvas. Steer a glowing snake, eat the neon food, and beat your best score.

## Getting started

```bash
npm install
npm run dev
```

Then open the printed URL (defaults to http://localhost:5173).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server with hot reload. |
| `npm run build` | Build a production bundle into `dist/`. |
| `npm run preview` | Serve the production build locally. |

## Controls

- Arrow keys or `WASD` to steer.
- `Space` / `Enter` to start or restart.
- `P` to pause / resume.

## Cloud Agent environment

`.cursor/environment.json` configures the Cursor Cloud Agent development environment:

- `install` runs `npm install` to restore dependencies.
- A `dev` terminal runs `npm run dev` so the game server is available while working.
- Port `5173` (the Vite dev server) is exposed.
