// Package oembed looks up a playlist's title from Spotify's public oEmbed
// endpoint, so the app can name a playlist added by link without the
// browser contacting Spotify and without spending Web API quota.
package oembed

import (
	"encoding/json"
	"io"
	"net/http"
	"net/url"
	"regexp"

	"spindle/server/internal/httpx"
)

// Spotify IDs are 22 base-62 characters. Only an ID is accepted, never a
// URL, so this can't be used to fetch arbitrary pages.
var idPattern = regexp.MustCompile(`^[0-9A-Za-z]{22}$`)

// Handler serves GET /api/oembed/playlist?id=<playlist ID> → {"title": "..."}.
type Handler struct {
	HTTP *http.Client
	// Base is the oEmbed endpoint; tests point it elsewhere.
	Base string
}

func (h *Handler) Routes(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/oembed/playlist", h.playlist)
}

func (h *Handler) playlist(w http.ResponseWriter, r *http.Request) {
	id := r.URL.Query().Get("id")
	if !idPattern.MatchString(id) {
		httpx.Error(w, http.StatusBadRequest, "invalid playlist id")
		return
	}
	base := h.Base
	if base == "" {
		base = "https://open.spotify.com/oembed"
	}
	target := base + "?url=" + url.QueryEscape("https://open.spotify.com/playlist/"+id)

	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, target, nil)
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "lookup failed")
		return
	}
	res, err := h.HTTP.Do(req)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, "lookup failed")
		return
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		httpx.Error(w, http.StatusNotFound, "playlist not found")
		return
	}
	var body struct {
		Title string `json:"title"`
	}
	if err := json.NewDecoder(io.LimitReader(res.Body, 64<<10)).Decode(&body); err != nil || body.Title == "" {
		httpx.Error(w, http.StatusNotFound, "playlist not found")
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]string{"title": body.Title})
}
