# Spindle

A Spotify client PWA with a vinyl twist. Your library, Liked Songs and
playlists, with every cover replaced by a spinning record. In the full-screen
player, the record is the scrubber.

```
spindle/
├── server/                 Go: the only backend (auth + serves the PWA)
│   ├── cmd/server          entrypoint, routing, graceful shutdown
│   └── internal/
│       ├── auth            /api/auth/{login,callback,token,logout}
│       ├── config          env configuration
│       ├── httpx           JSON helpers, logging + security middleware
│       ├── session         AES-GCM encrypted cookies (stateless sessions)
│       ├── spotify         OAuth Authorization Code client
│       └── web             static PWA serving with app-shell fallback
├── web/                    SvelteKit 3 + Svelte 5 + Tailwind 4
│   └── src/
│       ├── lib/spotify     typed Web API client + normalizers
│       ├── lib/player      player store, Web Playback SDK, queue rules, scrub math
│       ├── lib/components  ui → vinyl → media → collection/player/home
│       ├── routes          (app)/ home, collection/tracks, playlist/[id], library
│       └── service-worker  offline app shell + asset cache
└── docs/STYLE_GUIDE.md
```

## Run it

1. Create an app at <https://developer.spotify.com/dashboard>:
   - APIs: **Web API** and **Web Playback SDK**.
   - Redirect URI: `http://127.0.0.1:5173/api/auth/callback`. Spotify only
     allows `http` for loopback IPs. `localhost` is rejected.
   - The app owner needs **Spotify Premium** (required for development-mode
     apps since 2026, and for playback anyway).
2. `cp .env.example .env` and fill in the client id, secret, and
   `SESSION_KEY=$(openssl rand -base64 32)`.
3. Install deps once: `cd web && npm install`.
4. Run `make dev` and open <http://127.0.0.1:5173>.

Deploy to Fly.io: see [DEPLOY.md](DEPLOY.md) (`fly launch --no-deploy`, set
secrets, `fly deploy`).

Production elsewhere: run `make run`, or build the `Dockerfile`. That builds the PWA and one Go binary, which
serves everything on `ADDR`. Put it behind HTTPS (a PWA needs it) and register
`https://your.domain/api/auth/callback` as a redirect URI.

## Architecture decisions

**One server, no Node in production.** A PWA doesn't need server rendering.
It needs a manifest, a service worker and HTTPS. SvelteKit builds a static
app shell (`200.html` + hashed assets) and the Go server serves it, falling
back to the shell for any client route. Running Node behind Go as a proxy
would add a second process and a network hop without improving offline
support, installability or startup time. In development, Vite proxies
`/api` to Go so cookies stay same-origin.

**Tokens.** Go performs the OAuth code exchange and keeps the refresh token in
an encrypted, HttpOnly cookie, so nothing lives in server memory and sessions
survive restarts. The browser asks `/api/auth/token` for a short-lived access
token and calls `api.spotify.com` directly. The Web Playback SDK needs a
browser-side token anyway, and direct calls avoid an extra hop.

## What Spotify's API does and doesn't offer

Checked against Spotify's February 2026 Web API changes (development-mode apps):

| Need | Status |
| --- | --- |
| Liked Songs list | `GET /me/tracks` ✅ |
| Like / unlike, "is liked?" | moved to `PUT/DELETE /me/library` and `GET /me/library/contains` (URIs) ✅ used |
| Playlists | `GET /me/playlists`, `GET /playlists/{id}/items` ✅ (fields renamed: `tracks→items`, `track→item`; the normalizer accepts both) |
| Song count | ✅ `items.total` |
| Total playtime | ❌ not provided. Computed from loaded songs, shown as `≈` until all pages load |
| Cover "ambience" color | ❌ not in the public API. Spindle hashes the song name instead (see the style guide) |
| Download for offline | ❌ not possible through the API, so the download button was left out |
| Explore: followed accounts | Followed **artists** only (`/me/following`). Followed users' activity isn't exposed. Artist albums may be blocked for new dev-mode apps, in which case the shelf falls back to the artists themselves |
| Recommendations, related artists, new releases, artist top tracks | ❌ removed for new dev-mode apps |
| Development mode limits | App owner needs Premium; max 5 users |

### Playback

- **Desktop browsers:** the Web Playback SDK makes the tab a Spotify Connect
  device named "Spindle" (Premium required).
- **Phones:** Spotify doesn't support the SDK in mobile browsers. Spindle then
  acts as a remote for whichever device is active, such as the Spotify app on
  the same phone. The mini player shows that device's name.

### Queue behaviour (`web/src/lib/player/queue.ts`)

- **Music playing → tap a song:** it's added to Spotify's queue. Taps line up
  in order: first tap plays next, second plays after it. This is how Spotify's
  own queue already orders manual additions, so it maps directly onto
  `POST /me/player/queue`. They appear under **Up next** in the full player
  and as "Queued" in lists.
- **Paused or nothing playing → tap a song:** playback restarts from that
  song, with the rest of the source shuffled behind it. Playlists use their
  context URI with shuffle. Liked Songs has no context URI, so Spindle sends
  an explicit shuffled list of up to 100 loaded songs.
- **API limits:** you can't remove, reorder or clear queued songs through the
  API. Queued songs also persist when a new playlist starts, same as the
  Spotify app.

## Theming

Edit the token block in `web/src/lib/theme/themes.css`, or add a
`[data-theme='name']` block and list it in `theme.svelte.ts`. The Library page
has a theme switcher. See `docs/STYLE_GUIDE.md`.
