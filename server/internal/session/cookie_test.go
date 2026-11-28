package session

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestRoundTrip(t *testing.T) {
	s, err := New(make([]byte, 32), false)
	if err != nil {
		t.Fatal(err)
	}
	rec := httptest.NewRecorder()
	if err := s.Write(rec, "c", map[string]string{"a": "b"}, time.Hour); err != nil {
		t.Fatal(err)
	}
	req := httptest.NewRequest(http.MethodGet, "/api/x", nil)
	for _, c := range rec.Result().Cookies() {
		req.AddCookie(c)
	}
	var got map[string]string
	if err := s.Read(req, "c", &got); err != nil || got["a"] != "b" {
		t.Fatalf("got %v, err %v", got, err)
	}
	// A cookie sealed under one name must not decrypt under another.
	req2 := httptest.NewRequest(http.MethodGet, "/api/x", nil)
	req2.AddCookie(&http.Cookie{Name: "other", Value: rec.Result().Cookies()[0].Value})
	if err := s.Read(req2, "other", &got); err == nil {
		t.Fatal("expected error for renamed cookie")
	}
}
