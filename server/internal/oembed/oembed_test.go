package oembed

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestPlaylist(t *testing.T) {
	const id = "37i9dQZF1DXcBWIGoYBM5M"
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !strings.HasSuffix(r.URL.Query().Get("url"), "/playlist/"+id) {
			http.NotFound(w, r)
			return
		}
		w.Write([]byte(`{"title":"Workout Mix","html":"<iframe>"}`))
	}))
	defer upstream.Close()

	mux := http.NewServeMux()
	(&Handler{HTTP: upstream.Client(), Base: upstream.URL}).Routes(mux)

	cases := map[string]struct {
		status int
		body   string
	}{
		"?id=" + id:                  {http.StatusOK, `"title":"Workout Mix"`},
		"?id=0000000000000000000000": {http.StatusNotFound, "not found"},
		"?id=https://evil.example/x": {http.StatusBadRequest, "invalid"},
		"?id=" + id + "&x=1":         {http.StatusOK, "Workout Mix"},
		"?id=short":                  {http.StatusBadRequest, "invalid"},
	}
	for q, want := range cases {
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, httptest.NewRequest("GET", "/api/oembed/playlist"+q, nil))
		if rec.Code != want.status || !strings.Contains(rec.Body.String(), want.body) {
			t.Errorf("%s: %d %s", q, rec.Code, rec.Body.String())
		}
	}
}
