// Command server is Spindle's single backend: it owns Spotify auth and serves
// the PWA. In development the Vite dev server proxies /api here instead.
package main

import (
	"context"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"spindle/server/internal/auth"
	"spindle/server/internal/config"
	"spindle/server/internal/httpx"
	"spindle/server/internal/oembed"
	"spindle/server/internal/session"
	"spindle/server/internal/spotify"
	"spindle/server/internal/web"
)

func main() {
	if err := run(); err != nil {
		slog.Error("server stopped", "err", err)
		os.Exit(1)
	}
}

func run() error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	sessions, err := session.New(cfg.SessionKey, cfg.SecureCookie)
	if err != nil {
		return err
	}

	mux := http.NewServeMux()
	(&auth.Handler{
		Spotify: &spotify.Client{
			ID:          cfg.ClientID,
			Secret:      cfg.ClientSecret,
			RedirectURL: cfg.RedirectURL,
			HTTP:        &http.Client{Timeout: 10 * time.Second},
		},
		Sessions: sessions,
	}).Routes(mux)

	(&oembed.Handler{HTTP: &http.Client{Timeout: 5 * time.Second}}).Routes(mux)

	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, _ *http.Request) {
		httpx.JSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	// Client-side errors (see web/src/hooks.client.ts) land in the server log.
	mux.HandleFunc("POST /api/client-error", func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(io.LimitReader(r.Body, 4096))
		slog.Warn("client error", "report", string(body))
		w.WriteHeader(http.StatusNoContent)
	})
	mux.HandleFunc("/api/", func(w http.ResponseWriter, _ *http.Request) {
		httpx.Error(w, http.StatusNotFound, "not found")
	})
	if cfg.StaticDir != "" {
		mux.Handle("/", web.Handler(cfg.StaticDir))
	}

	srv := &http.Server{
		Addr:              cfg.Addr,
		Handler:           httpx.Logger(httpx.SecurityHeaders(mux)),
		ReadHeaderTimeout: 5 * time.Second,
	}
	return serve(srv)
}

// serve runs srv until SIGINT/SIGTERM, then shuts down gracefully.
func serve(srv *http.Server) error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	errc := make(chan error, 1)
	go func() {
		slog.Info("listening", "addr", srv.Addr)
		errc <- srv.ListenAndServe()
	}()

	select {
	case err := <-errc:
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}
		return err
	case <-ctx.Done():
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		return srv.Shutdown(shutdownCtx)
	}
}
