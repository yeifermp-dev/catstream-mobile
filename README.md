# Catstream

Small pet-feeder camera monitor for iOS, Android, and web. It talks to the separate `catstream-api` service (a C# API reached through a Cloudflare Tunnel). Video URLs always come from that API's HLS proxy.

The app uses Expo SDK 58 and TypeScript. A phone's Expo Go app can lag the current SDK during a release; this project targets SDK 58. Web, a simulator, or a development build use this repo directly.

## Run

```bash
npm install
npx expo start
```

- Web: `npx expo start --web`
- iOS: `npx expo start --ios` (macOS with a simulator), or scan the QR code from Expo Go when the SDK matches
- Android: `npx expo start --android`

## Configuration

`EXPO_PUBLIC_API_BASE_URL` is the API origin, with no path. An empty string and an unset variable are the same. Expo config `extra.apiBaseUrl` receives that value and does not fill in a placeholder. An explicit empty env value wins over `extra`, so a web export cannot silently pick up `https://api.example.com`.

| Variable | Purpose | When empty or unset |
| --- | --- | --- |
| `EXPO_PUBLIC_API_BASE_URL` | Origin of catstream-api. | Web: same origin. Native: not configured. |
| `EXPO_PUBLIC_USE_FIXTURES` | Serve the screens from `src/api/fixtures.ts` instead of the network. | `false` |

On web, empty means the app is served by catstream-api on the same origin. JSON calls use relative paths (`/health`, `/api/...`) with `credentials: 'same-origin'`, so cookies are sent. HLS playlists stay relative (`/api/video/...`) and resolve against `window.location.origin`. The player accepts that origin and rejects any other host. `hls.js` loads the relative playlist with `xhr.withCredentials`, and Safari plays the same relative URL, so relative segment URLs stay on the page origin and cookies are sent.

On native there is no page origin. An empty base URL does not call the network and the cameras screen shows "API base URL not configured". Set the full `https` URL for iOS and Android. `https://api.example.com` in `.env.example` is only an example, not a runtime fallback.

`app.config.ts` copies the env value into `extra` when Expo evaluates the config. Copy `.env.example` to `.env` for local overrides. `.env` is gitignored. Do not put access tokens or service-token secrets in `EXPO_PUBLIC_*` variables: Expo inlines those into the app bundle.

With fixtures on, cat names in the sample data are `cat-a` and `cat-b`. The screens render whatever names the payload contains.

## Web build

For same-origin hosting, leave the API base URL unset or empty when exporting:

```bash
EXPO_PUBLIC_API_BASE_URL= npx expo export --platform web
```

Static files are written to `dist/`. Native builds need the full `https` URL instead of an empty value.

## Checks

```bash
npm run lint
npm run typecheck
npm test
```

GitHub Actions runs those three on a self-hosted Linux runner (`linux`). Pull requests stop there.

## Deploy

A push to `main`, or a manual `workflow_dispatch` run, publishes the web export after those checks pass. The job runs on the same self-hosted runner as the API and does not use sudo. Pull requests do not deploy.

The export turns fixtures off and sets `EXPO_PUBLIC_API_BASE_URL` empty, then replaces the publish directory with `dist/`:

```bash
EXPO_PUBLIC_USE_FIXTURES=false EXPO_PUBLIC_API_BASE_URL= npx expo export --platform web
rsync -a --delete dist/ /opt/catstream-web/
```

An empty or unset `EXPO_PUBLIC_API_BASE_URL` is the same-origin web configuration, so the published app requests relative paths such as `/api/...`. The runner needs `rsync` on `PATH`.

### One-time setup

On the runner host, create the publish directory once and give it to the account that runs GitHub Actions. Pass that account as the only argument:

```bash
sudo deploy/setup-server.sh <runner-user>
```

That creates `/opt/catstream-web` owned by that account, which is what lets the deploy job publish without sudo.

Set `CATSTREAM_WEB_ROOT` on the API to the published directory (`/opt/catstream-web`) so the API serves these files.

## API

Types live in `src/api/types.ts`. The client calls:

- `GET /health`
- `GET /api/cameras`
- `GET /api/events?limit=50&before=<ISO>&cameraId=<id>`
- `GET /api/stats/daily?date=YYYY-MM-DD&tz=<IANA>`
- `GET /api/video/{cameraId}/{path}` for the HLS playlist and segments

Assumptions coded here, so the API can match them:

- Responses are JSON, camelCase. A non-2xx status is an error. `/health` with `status: "degraded"` is still HTTP 200.
- `confidence` is a fraction from 0 to 1, or null.
- Events are newest `startedAt` first. `before` is exclusive.
- `hlsUrl` is relative to the API origin, and every playlist entry stays under `/api/video/`. The player rejects any other host.
- Daily `cats` is the full set to display. Names are not hard-coded in the app.
- The app shows `activity` and `cat`. It does not display `label`.
- Camera `kind` may be `food`, `water`, or `room`. Any other value is shown as a generic camera. The list renders every camera the API returns.
- Activity `present` is shown as presence. Daily stats only show eating and drinking counts.

## Auth

Every JSON call and every video request goes through `getAuthHeaders()` in `src/api/auth.ts`. That function returns `{}` today. A configured absolute origin uses `credentials: 'include'`. Same-origin web uses `credentials: 'same-origin'` for JSON, and the player loads a relative playlist so media cookies go to the page origin.

Cloudflare Access normally proves a browser session with the `CF_Authorization` cookie (HttpOnly, default SameSite=None). A page that has already logged in through Access will send that cookie to the API host. Native apps do not have that cookie jar, and neither does a video player unless the header hook adds something.

What each player can actually send:

- Android and iOS use `expo-video`. `VideoSource.headers` is passed through, and this app sets it from `getAuthHeaders()`. Confirm on a device that both the playlist and the segment requests keep those headers. HLS stacks have dropped headers on follow-up requests before.
- Web browsers other than Safari use `hls.js`. `xhrSetup` calls `applyAuthHeaders()`, which reads `getAuthHeaders()`, and sets `xhr.withCredentials = true`. That path needs CORS on `/api/video/*`.
- Safari plays HLS natively. A media element cannot set `Authorization`, `cf-access-token`, or the Access service-token headers. The player sets `crossorigin="use-credentials"` so the element can send the Access cookie. That also requires credentialed CORS (`Access-Control-Allow-Origin` set to the web app origin, not `*`, and `Access-Control-Allow-Credentials: true`). Without an Access cookie already stored for the API host, Safari will not play.

Recommended next step, still without putting a secret in this repo: sign the person in with Microsoft Entra through Cloudflare Access (later, `expo-auth-session`) and keep the short-lived Access token in memory. `getAuthHeaders()` should then return `cf-access-token: <token>` for both `fetch` and the video players. Access already accepts that header from non-browser clients. The token expires with the Access session and is tied to a user.

A Cloudflare Access service token (`CF-Access-Client-Id` and `CF-Access-Client-Secret`) also gets a request through the tunnel, and it can be attached in the same header hook, including video. Do not ship it in this app. Those values are a long-lived shared secret. `EXPO_PUBLIC_*` values and anything else in the bundle can be extracted from a store build or a web export. A leaked service token can call the tunnel until it is revoked, and it is not a person's identity. It is only reasonable on a private device image where the secret is injected from outside the bundle. This project does not do that.

Validating an Entra bearer token inside catstream-api is the right user check at the origin, but it does not by itself pass Cloudflare Access. Access still has to accept the request (cookie, `cf-access-token`, or a service token) before the C# process sees it.

For the web build, the API also needs CORS on the JSON routes and on the HLS proxy: allow the web origin, allow credentials, and allow the headers `cf-access-token`, `authorization`, `CF-Access-Client-Id`, and `CF-Access-Client-Secret`.
