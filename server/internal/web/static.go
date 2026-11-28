// Package web serves the built SvelteKit PWA.
//
// Routing rules:
//   - real files are served as-is (hashed assets under /_app/immutable get a
//     one-year immutable cache);
//   - the service worker and manifest are never cached by HTTP, so updates
//     roll out immediately;
//   - every other path falls back to the app shell (200.html), letting the
//     client-side router take over.
package web

import (
	"net/http"
	"os"
	"path"
	"path/filepath"
	"strings"
)

const shell = "200.html"

// Handler returns an http.Handler serving dir.
func Handler(dir string) http.Handler {
	files := http.FileServer(http.Dir(dir))

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		clean := path.Clean("/" + r.URL.Path)
		setCacheHeaders(w, clean)

		if clean != "/" && isFile(filepath.Join(dir, filepath.FromSlash(clean))) {
			files.ServeHTTP(w, r)
			return
		}
		w.Header().Set("Cache-Control", "no-cache")
		http.ServeFile(w, r, filepath.Join(dir, shell))
	})
}

func setCacheHeaders(w http.ResponseWriter, p string) {
	h := w.Header()
	switch {
	case strings.HasPrefix(p, "/_app/immutable/"):
		h.Set("Cache-Control", "public, max-age=31536000, immutable")
	case p == "/service-worker.js", strings.HasSuffix(p, ".webmanifest"):
		h.Set("Cache-Control", "no-cache")
		if strings.HasSuffix(p, ".webmanifest") {
			h.Set("Content-Type", "application/manifest+json")
		}
	default:
		h.Set("Cache-Control", "public, max-age=3600")
	}
}

func isFile(p string) bool {
	info, err := os.Stat(p)
	return err == nil && !info.IsDir()
}
