// Package auth exposes the login flow and hands short-lived access tokens to
// the PWA. The refresh token never leaves the server (it lives in an
// encrypted, HttpOnly cookie).
package auth

import (
	"crypto/rand"
	"encoding/base64"
	"log/slog"
	"net/http"
	"time"

	"spindle/server/internal/httpx"
	"spindle/server/internal/session"
	"spindle/server/internal/spotify"
)

const (
	sessionCookie = "spindle_session"
	stateCookie   = "spindle_oauth_state"
	sessionMaxAge = 180 * 24 * time.Hour
	refreshMargin = 2 * time.Minute
)

// Handler serves /api/auth/*.
type Handler struct {
	Spotify  *spotify.Client
	Sessions *session.Store
}

// Routes registers the auth endpoints on mux.
func (h *Handler) Routes(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/auth/login", h.login)
	mux.HandleFunc("GET /api/auth/callback", h.callback)
	mux.HandleFunc("GET /api/auth/token", h.token)
	mux.HandleFunc("POST /api/auth/logout", h.logout)
}

func (h *Handler) login(w http.ResponseWriter, r *http.Request) {
	state, err := randomString(24)
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "could not start login")
		return
	}
	if err := h.Sessions.Write(w, stateCookie, state, 10*time.Minute); err != nil {
		httpx.Error(w, http.StatusInternalServerError, "could not start login")
		return
	}
	http.Redirect(w, r, h.Spotify.AuthorizeURL(state), http.StatusFound)
}

func (h *Handler) callback(w http.ResponseWriter, r *http.Request) {
	var want string
	err := h.Sessions.Read(r, stateCookie, &want)
	h.Sessions.Clear(w, stateCookie)
	q := r.URL.Query()

	switch {
	case q.Get("error") != "":
		redirectLogin(w, r, q.Get("error"))
		return
	case err != nil || want == "" || q.Get("state") != want:
		redirectLogin(w, r, "state_mismatch")
		return
	}

	tok, err := h.Spotify.Exchange(r.Context(), q.Get("code"))
	if err != nil {
		slog.Error("token exchange failed", "err", err)
		redirectLogin(w, r, "exchange_failed")
		return
	}
	if err := h.Sessions.Write(w, sessionCookie, tok, sessionMaxAge); err != nil {
		redirectLogin(w, r, "session_failed")
		return
	}
	http.Redirect(w, r, "/", http.StatusFound)
}

// token returns a valid access token, refreshing it when it is close to expiry.
func (h *Handler) token(w http.ResponseWriter, r *http.Request) {
	var tok spotify.Token
	if err := h.Sessions.Read(r, sessionCookie, &tok); err != nil || tok.RefreshToken == "" {
		httpx.Error(w, http.StatusUnauthorized, "not logged in")
		return
	}
	if !tok.Valid(refreshMargin) {
		fresh, err := h.Spotify.Refresh(r.Context(), tok.RefreshToken)
		if err != nil {
			slog.Warn("token refresh failed", "err", err)
			h.Sessions.Clear(w, sessionCookie)
			httpx.Error(w, http.StatusUnauthorized, "session expired")
			return
		}
		tok = fresh
		if err := h.Sessions.Write(w, sessionCookie, tok, sessionMaxAge); err != nil {
			httpx.Error(w, http.StatusInternalServerError, "could not save session")
			return
		}
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"access_token": tok.AccessToken,
		"expires_at":   tok.ExpiresAt.UnixMilli(),
	})
}

func (h *Handler) logout(w http.ResponseWriter, _ *http.Request) {
	h.Sessions.Clear(w, sessionCookie)
	w.WriteHeader(http.StatusNoContent)
}

func redirectLogin(w http.ResponseWriter, r *http.Request, reason string) {
	http.Redirect(w, r, "/login?error="+reason, http.StatusFound)
}

func randomString(n int) (string, error) {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(b), nil
}
