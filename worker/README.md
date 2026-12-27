# EMPEREUR CRIMSON — Baileys Worker

This is the first Baileys foundation for the multi-user platform. It runs as a **persistent Node.js service**, separate from the Vercel website/API.

## What exists in this milestone

- One isolated Baileys auth directory per tenant, with AES-256-GCM encryption for every credentials and Signal-key file.
- Authenticated internal endpoints to connect, inspect status, and disconnect.
- QR data is returned only by the protected internal API and is never logged.
- Reconnection after temporary connection loss; logged-out credentials are cleared before a fresh pairing.
- Categorized command catalog inspired by the supplied menu reference, with category views (for example `!menu anime` and `!menu ai`) and `!findcmd` search.
- 31 active offline commands include menu/help, ping/info, uptime/time, safe calculator, text transforms and word count, Base64 and binary conversion, random number, small French dictionary, emoji lookup, rock-paper-scissors, riddle, quiz, jokes, facts, advice, motivation, choosing between supplied options, character count, title case, initials, accent removal, and URL-friendly slugs. 🔜 catalog entries are planned, not active.
- Optional `!ai` command using an OpenAI-compatible HTTPS endpoint. It is shown as active only when `AI_API_KEY` is configured; provider keys stay in private server environment variables.
- Per-sender command cooldowns, duplicate inbound event filtering, per-tenant API rate limits, and worker API access-control tests.
- Tenant IDs are hashed before they are used in filesystem paths; session directories use private `0700` permissions and files use `0600`.
- Session files and environment secrets are excluded from Git.

## Requirements

- Node.js 20 or newer.
- A persistent host with a durable private disk.
- A private service secret shared only with the trusted platform backend.

## Run

From this directory:

```sh
npm install
cp .env.example .env
# Set PLATFORM_SERVICE_SECRET to a random value of at least 32 characters.
# SESSION_ENCRYPTION_KEY is required: configure a private base64 32-byte key in host secrets.
# Optional: set AI_API_KEY, AI_BASE_URL and AI_MODEL to enable !ai.
npm run check
npm test
npm start
```

The service listens on port 3001 by default. `GET /health` is a basic health check.

## Internal API

Every session endpoint requires both headers and is rate-limited per tenant (connect/disconnect: 6 requests per minute; status: 60 requests per minute):

- `x-platform-secret`: the private service secret.
- `x-tenant-id`: the authenticated platform user's internal ID.

Routes:

- `POST /v1/session/connect` — start or resume that tenant's WhatsApp connection.
- `GET /v1/session/status` — read connection state and the QR string while pairing.
- `POST /v1/session/disconnect` — log out and remove that tenant's local auth files.

Example (run only from a trusted backend, never from browser JavaScript):

```sh
curl -X POST http://localhost:3001/v1/session/connect \
  -H "x-platform-secret: $PLATFORM_SERVICE_SECRET" \
  -H "x-tenant-id: user_123"
```

## Important deployment and security notes

1. **Do not deploy this worker as a Vercel serverless function.** Baileys needs a persistent process and stable storage.
2. Keep the worker private behind a firewall/private network. The shared secret is an internal guard, not a substitute for user authentication in the public website.
3. The web/API backend must authenticate each user, derive the tenant ID from its verified account session, and call this worker server-to-server. Never accept a tenant ID directly from an untrusted browser.
4. `SESSION_ENCRYPTION_KEY` is mandatory. The worker encrypts each credential and Signal-key file with AES-256-GCM. Keep the key only in private host secrets, back it up separately, and do not rotate it without a planned re-encryption migration. Losing the key makes existing sessions unreadable.
5. Add a distributed lock and shared session store before running more than one worker replica. This version is intended for a single worker instance.
6. Use the library responsibly. Do not automate unsolicited bulk messages, spam, or attempts to bypass WhatsApp restrictions. Accounts can be restricted when unofficial clients are used.

## Current limitations

This is the session-engine foundation, not a finished public bot. A GitHub Actions workflow runs syntax checks and the command/API tests for changes under `worker/`, including rate-limit checks. There is not yet a user database, signup/login, billing, web QR screen, admin dashboard, group tools, or a shared multi-replica session store. Encrypted local session storage is implemented, but has not yet been validated with a real WhatsApp pairing. The optional AI command is disabled until a private provider key is configured. The initial text commands are wired into inbound message events, but no real WhatsApp pairing or end-to-end send test has been performed yet. The existing root-level Vercel webhook remains untouched while this worker is developed separately.
