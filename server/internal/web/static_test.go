package web

import (
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestFallbackAndCache(t *testing.T) {
	dir := t.TempDir()
	os.WriteFile(filepath.Join(dir, shell), []byte("shell"), 0o644)
	os.MkdirAll(filepath.Join(dir, "_app/immutable"), 0o755)
	os.WriteFile(filepath.Join(dir, "_app/immutable/a.js"), []byte("js"), 0o644)
	h := Handler(dir)

	cases := map[string]struct{ body, cache string }{
		"/playlist/abc":        {"shell", "no-cache"},
		"/":                    {"shell", "no-cache"},
		"/_app/immutable/a.js": {"js", "immutable"},
	}
	for path, want := range cases {
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, httptest.NewRequest("GET", path, nil))
		if rec.Body.String() != want.body || !strings.Contains(rec.Header().Get("Cache-Control"), want.cache) {
			t.Errorf("%s: body=%q cache=%q", path, rec.Body.String(), rec.Header().Get("Cache-Control"))
		}
	}

	// Missing assets (e.g. a script from a previous deploy) must 404, not get the shell.
	for _, path := range []string{"/_app/immutable/old.js", "/_app/version.json", "/gone.png"} {
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, httptest.NewRequest("GET", path, nil))
		if rec.Code != 404 || rec.Body.String() == "shell" || rec.Header().Get("Cache-Control") != "no-store" {
			t.Errorf("%s: status=%d body=%q cache=%q", path, rec.Code, rec.Body.String(), rec.Header().Get("Cache-Control"))
		}
	}

	// Traversal attempts must never escape dir.
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("GET", "/../../etc/passwd", nil))
	if strings.Contains(rec.Body.String(), "root:") {
		t.Fatal("path traversal served a file outside dir")
	}
}
