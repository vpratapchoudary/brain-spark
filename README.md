# Brain Spark

A learning quiz app. A FastAPI server holds the AI keys and serves the web page; the browser
never sees a key. Quizzes can be written by Google Gemini or Anthropic Claude.

## Run locally

Needs Python 3.12+, [uv](https://docs.astral.sh/uv/) and Node.js 20.19+ or 22.12+.

```sh
./local-run.sh              # build the frontend and serve everything on http://localhost:8080
./local-run.sh dev          # hot reload: open http://localhost:5173 (API on 8080)
PORT=9000 ./local-run.sh    # use another port
```

The first run creates `.env`. Add `GEMINI_API_KEY` and `ANTHROPIC_API_KEY` to it and run the
script again. With no keys at all the app still runs, using a small offline question bank.

## Sign-in

Only Google accounts listed in `ALLOWED_EMAILS` can create quizzes. Sign-in is optional on your
own machine and **required in the Docker image**, which refuses to start without it.

1. In [Google Cloud Console](https://console.cloud.google.com), create a project.
2. Under **Google Auth Platform**, set the app name and support email, choose **External**,
   stay in **Testing**, and add the allowed addresses as test users.
3. Create an OAuth client of type **Web application** with these redirect URIs:
   - `http://localhost:8080/api/auth/callback`
   - `http://localhost:5173/api/auth/callback` (only for `./local-run.sh dev`)
   - `https://<your-app>.onrender.com/api/auth/callback`
4. Put the client ID and secret, your `ALLOWED_EMAILS` and a `SESSION_SECRET` in `.env`:
   `python3 -c "import secrets; print(secrets.token_urlsafe(48))"`

A sign-in lasts 30 days. To remove someone, take their address out of `ALLOWED_EMAILS` and
restart (on Render, saving the setting redeploys). To sign everyone out, change `SESSION_SECRET`.

## Checks

```sh
uv run pytest
uv run ruff check .
uv run mypy

cd web
npm run test
npm run build               # also checks translations and types
```

Tests use a fake network and never call a real AI provider.

## Layout

```
app/                 FastAPI service
web/src/features/    one file per screen
web/src/lib/         scoring, quiz state, storage: plain functions, unit tested
web/src/i18n/        one JSON file per language, loaded on demand
web/tests/           frontend unit tests
tests/               backend tests
```

**Changing the API.** The frontend's request and response types are generated from the
server. After editing `app/schemas.py` or a route, run:

```sh
PYTHONPATH=. uv run python scripts/export_openapi.py
(cd web && npm run gen:api)
```

A test fails if `web/openapi.json` is out of date.

**Adding a translation key.** Add it to `en.json` and every other language file. The build
fails on a missing key or a mismatched `{placeholder}`.

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `AI_PROVIDER` | `gemini` | Provider tried first |
| `AI_PROVIDERS_ENABLED` | `gemini,claude` | Providers allowed for use and failover |
| `GEMINI_API_KEY`, `ANTHROPIC_API_KEY` | empty | A provider without a key is skipped |
| `GEMINI_MODEL` | `gemini-3.8-flash` | |
| `CLAUDE_MODEL` | `claude-sonnet-5-5` | `claude-haiku-5-5` is much cheaper |
| `RATE_LIMIT_PER_MINUTE` | `10` | Quiz requests per client IP |
| `DAILY_REQUEST_BUDGET` | `500` | Quiz requests per UTC day, all clients |
| `MAX_IMAGE_BYTES` | `2000000` | The page shrinks photos to fit the default |
| `UPSTREAM_TIMEOUT_SECONDS` | `45` | Per attempt; the whole request is capped at twice this |
| `TRUST_PROXY_HEADERS` | `false` | `true` only behind a proxy that appends `X-Forwarded-For` |
| `STATIC_DIR` | `web/dist` | The built frontend |

The server refuses to start if keys are set but the default provider has none, or if sign-in is
only partly configured. Sign-in settings are described above.

## Deploy

**Fly.io** (not free; set a unique `app` name in `fly.toml` first):

```sh
fly launch --no-deploy --copy-config
fly secrets set GEMINI_API_KEY=... ANTHROPIC_API_KEY=...
fly secrets set GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=... ALLOWED_EMAILS=... \
  SESSION_SECRET=... PUBLIC_URL=https://<your-app>.fly.dev
fly deploy --ha=false
```

**Render (free plan):** push this repository to a private GitHub repository, create a Blueprint
from it (`render.yaml`), and enter the values it asks for. `SESSION_SECRET` and the public
address are set for you. Then add the Render redirect URI to the Google client. A free service
sleeps after 15 idle minutes, so the first visit afterwards is slow.

After deploying, check `/api/health` lists the providers you expect, then generate one quiz
with each from Settings.

## Operating notes

- **Run exactly one instance and one worker.** Rate limits and the daily budget live in
  process memory; two instances allow twice the limits. They also reset on restart. Move them
  to Redis before scaling out.
- The daily budget counts quiz requests, not money. One request can make up to four provider
  calls when retrying and failing over. Set spend limits in both provider consoles too.
- Logs record provider, outcome, duration and the provider's error message (trimmed, with
  key-like text redacted). The app never logs topics, prompts or photos itself.
- No birth date or exact age is asked for. The nickname stays in the browser; only the age group is sent.

## Known limitations

- No content moderation beyond the system prompt and the providers' own safety filters (Gemini's
  are set to their strictest level). A refusal is final and the player is asked for another topic,
  but a model that answers anyway is not checked.
- The age group is whatever the browser sends; it is not access control.
- Some labels (for example on the Profile and Summary screens) are English in every language,
  as in the original.
- Progress is stored in one browser; it does not follow the player to another device.
- Offline questions are English general knowledge, not about the requested topic.
