# Expensive Tracker 💰

Personal expense tracker app to learn full-stack development.

## Stack
- **Frontend**: React 18 + Vite + TypeScript + TailwindCSS
- **Backend**: NestJS + MongoDB
- **Deployment**: Render (see [Deployment](#deployment-render))

## Project Structure
apps/
├── frontend/   (React + Vite)
└── backend/    (NestJS)

## Getting Started
1. Run `npm install`
2. Create `.env` files
3. Run `npm run dev`

## Development Ports
- Frontend: http://localhost:5173
- Backend: http://localhost:4001

## Claude MCP server

`apps/mcp` is a stdio MCP server (no build step: Node 22.18+ runs `src/index.ts` directly). It calls the backend API, so the backend must be running (the desktop app listens on port 47821). Details: [apps/mcp/README.md](apps/mcp/README.md).

Working entry in `~/Library/Application Support/Claude/claude_desktop_config.json`, under `mcpServers`:

```json
"expense-tracker": {
  "command": "/opt/homebrew/bin/node",
  "args": [
    "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
    "/Users/deynerhiguera/Documents/03_Projects/Personal/expense-tracker/apps/mcp/src/index.ts"
  ]
}
```

To use the deployed backend instead of a local one, add an `env` block to that entry (email and password still come from `apps/backend/.env`):

```json
"env": { "EXPENSE_TRACKER_API_URL": "https://expense-tracker-api.onrender.com" }
```

- Both paths must be absolute. **If you rename or move this folder, update the path here**: the old `Expensive tracker` path broke the server in Dec 2026.
- After editing, fully quit Claude Desktop (Cmd+Q) and reopen it.

### Troubleshooting: "expense-tracker" shows "failed" / "Connection closed"

That means the server process died before the MCP handshake. To see why:

1. Read the end of `~/Library/Logs/Claude/mcp-server-expense-tracker.log`, or
2. Run the exact `command` + `args` from the config in a terminal: the error is printed to stderr. A healthy start prints `expense-tracker MCP server ready (API: …)` and then waits.

Common causes: the path in `args` no longer exists (folder renamed or moved), or the backend it calls is down.

## Deployment (Render)

`render.yaml` is a Render Blueprint with two services, both redeployed on every push to `main`:

| Service | What | Plan |
|---|---|---|
| `expense-tracker-api` | NestJS backend, `/health` health check | Free (sleeps after 15 min idle) |
| `expense-tracker-web` | the web app (static site) | Free |

The database stays in MongoDB Atlas (AWS us-east-1, so both services run in Render's `virginia` region).

### First-time setup

1. **Atlas**: Security → Network Access → add `0.0.0.0/0` (Render has no fixed outgoing IP, so access relies on the database user's password).
2. **Render**: New → Blueprint → pick this GitHub repo → Apply. When asked, fill in:
   - `expense-tracker-api`: `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (same values as `apps/backend/.env`), and `FRONTEND_URL` = the web app's URL.
   - `expense-tracker-web`: `VITE_API_URL` = the backend's URL.
   If a URL isn't known yet (Render adds a suffix when a name is taken), fill it in after the first deploy under the service's Environment tab, then redeploy that service.
3. Check `https://<backend-url>/health` returns `"db":"up"`, then sign in on the web app URL.

`/auth/login` allows 5 attempts per minute per IP.

On the free plan the backend sleeps after 15 minutes without requests. The first request after that (app, web or Claude) takes about 30-60 seconds while it wakes up; no card is needed.

### Mac app against the deployed backend

Put the backend URL in `apps/desktop/.env` (git-ignored) once:

```bash
EXPENSE_TRACKER_API_URL=https://<backend-url>
```

Then `npm run desktop:install` builds the app in remote mode: it shows the web app pointed at that URL and neither starts a local backend nor packages `apps/backend/.env`. To build the original fully local app instead, run `EXPENSE_TRACKER_API_URL=local npm run desktop:install` (a value in the shell overrides the file).
