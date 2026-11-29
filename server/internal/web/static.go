// Package web serves the built SvelteKit PWA.
//
// Routing rules:
//   - real files are served as-is (hashed assets under /_app/immutable get a
//     one-year immutable cache);
//   - the service worker and manifest are never cached by HTTP, so updates
//     roll out immediately;
//   - a missing asset (anything under /_app/ or with a file extension) is a
//     real 404, never the shell: serving HTML for a stale script URL after a
//     deploy breaks module loading and can poison the service worker cache;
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
		if isAsset(clean) {
			w.Header().Set("Cache-Control", "no-store")
			http.NotFound(w, r)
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

// isAsset reports whether p names a static file rather than a client route.
func isAsset(p string) bool {
	return strings.HasPrefix(p, "/_app/") || path.Ext(p) != ""
}

func isFile(p string) bool {
	info, err := os.Stat(p)
	return err == nil && !info.IsDir()
}
