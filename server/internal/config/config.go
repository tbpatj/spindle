// Package config loads server configuration from the environment.
package config

import (
	"encoding/base64"
	"errors"
	"fmt"
	"os"
	"strings"
)

// Config holds every value the server needs at runtime.
type Config struct {
	Addr         string // listen address, e.g. "127.0.0.1:8080"
	ClientID     string // Spotify app client id
	ClientSecret string // Spotify app client secret
	RedirectURL  string // must exactly match a redirect URI registered on the Spotify app
	SessionKey   []byte // 32-byte AES key for encrypting the session cookie
	StaticDir    string // SvelteKit build output; empty disables static serving (dev mode)
	SecureCookie bool   // set the Secure flag on cookies (true behind HTTPS)
}

// Load reads configuration from environment variables.
func Load() (Config, error) {
	cfg := Config{
		Addr:         env("ADDR", "127.0.0.1:8080"),
		ClientID:     os.Getenv("SPOTIFY_CLIENT_ID"),
		ClientSecret: os.Getenv("SPOTIFY_CLIENT_SECRET"),
		RedirectURL:  env("SPOTIFY_REDIRECT_URL", "http://127.0.0.1:5173/api/auth/callback"),
		StaticDir:    os.Getenv("STATIC_DIR"),
	}
	cfg.SecureCookie = strings.HasPrefix(cfg.RedirectURL, "https://")

	var missing []string
	if cfg.ClientID == "" {
		missing = append(missing, "SPOTIFY_CLIENT_ID")
	}
	if cfg.ClientSecret == "" {
		missing = append(missing, "SPOTIFY_CLIENT_SECRET")
	}
	if len(missing) > 0 {
		return cfg, fmt.Errorf("missing required env: %s", strings.Join(missing, ", "))
	}

	key, err := sessionKey(os.Getenv("SESSION_KEY"))
	if err != nil {
		return cfg, err
	}
	cfg.SessionKey = key
	return cfg, nil
}

func sessionKey(raw string) ([]byte, error) {
	if raw == "" {
		return nil, errors.New("missing SESSION_KEY (generate one with: openssl rand -base64 32)")
	}
	key, err := base64.StdEncoding.DecodeString(raw)
	if err != nil || len(key) != 32 {
		return nil, errors.New("SESSION_KEY must be 32 bytes, base64 encoded")
	}
	return key, nil
}

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
