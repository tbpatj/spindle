# Deploying Spindle to Fly.io

Fly builds the `Dockerfile`: Node builds the PWA, Go builds one static
binary, and the final ~17 MB image serves both on port 8080.

## One-time setup

1. Install flyctl and log in. Pick one install command:
   ```bash
   brew install flyctl
   ```
   ```bash
   curl -L https://fly.io/install.sh | sh
   ```
   ```bash
   fly auth login
   ```

2. Create the app without deploying. When asked, keep the existing
   `fly.toml`, choose a unique name, and say no to databases:
   ```bash
   fly launch --no-deploy
   ```
   Your URL becomes `https://<app-name>.fly.dev`.

3. In the [Spotify dashboard](https://developer.spotify.com/dashboard), add this
   Redirect URI to your app (keep the 127.0.0.1 one for local dev):
   ```
   https://<app-name>.fly.dev/api/auth/callback
   ```
   In **User Management**, add the Spotify accounts allowed to log in
   (development mode allows 5).

4. Set secrets. They're stored encrypted and never go in `fly.toml`:
   ```bash
   fly secrets set \
     SPOTIFY_CLIENT_ID=your_client_id \
     SPOTIFY_CLIENT_SECRET=your_client_secret \
     SPOTIFY_REDIRECT_URL=https://<app-name>.fly.dev/api/auth/callback \
     SESSION_KEY="$(openssl rand -base64 32)"
   ```

## Deploy

```bash
fly deploy
```

Open `https://<app-name>.fly.dev`, log in, and use your browser's "Install
app" / "Add to Home Screen" to install the PWA.

## Notes

- **Sessions survive deploys and restarts.** They live in an encrypted cookie,
  not on the machine. Changing `SESSION_KEY` logs everyone out.
- **Scale to zero.** `auto_stop_machines` stops the machine when idle, and the
  first request wakes it in about a second. Set `min_machines_running = 1` in
  `fly.toml` if you'd rather skip that delay.
- **Custom domain.** Run `fly certs add music.example.com`, then update both
  the Spotify redirect URI and `SPOTIFY_REDIRECT_URL` to match.
- **Logs:** `fly logs`. **Health check:** `GET /api/health`.
- **Updates.** The service worker caches the app, so after a deploy the new
  version activates on the next app launch.
