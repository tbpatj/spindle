// Package spotify implements the server side of Spotify's Authorization Code flow.
package spotify

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"
)

const (
	authorizeURL = "https://accounts.spotify.com/authorize"
	tokenURL     = "https://accounts.spotify.com/api/token"
)

// Scopes requested at login. "streaming" is required by the Web Playback SDK.
var Scopes = []string{
	"user-read-private",
	"user-library-read",
	"user-library-modify",
	"playlist-read-private",
	"playlist-read-collaborative",
	"playlist-modify-public",
	"playlist-modify-private",
	"user-follow-read",
	"user-follow-modify",
	"user-read-recently-played",
	"user-top-read",
	"user-read-playback-state",
	"user-modify-playback-state",
	"user-read-currently-playing",
	// Episode resume points: which podcast episodes are finished or in progress.
	"user-read-playback-position",
	"streaming",
}

// Token is the subset of Spotify's token response we keep.
type Token struct {
	AccessToken  string    `json:"access_token"`
	RefreshToken string    `json:"refresh_token"`
	ExpiresAt    time.Time `json:"expires_at"`
}

// Valid reports whether the access token is usable for at least `margin` more.
func (t Token) Valid(margin time.Duration) bool {
	return t.AccessToken != "" && time.Until(t.ExpiresAt) > margin
}

// Client talks to accounts.spotify.com.
type Client struct {
	ID, Secret, RedirectURL string
	HTTP                    *http.Client
}

// AuthorizeURL returns the URL to send the user to for consent.
func (c *Client) AuthorizeURL(state string) string {
	q := url.Values{
		"client_id":     {c.ID},
		"response_type": {"code"},
		"redirect_uri":  {c.RedirectURL},
		"scope":         {strings.Join(Scopes, " ")},
		"state":         {state},
	}
	return authorizeURL + "?" + q.Encode()
}

// Exchange trades an authorization code for tokens.
func (c *Client) Exchange(ctx context.Context, code string) (Token, error) {
	return c.token(ctx, url.Values{
		"grant_type":   {"authorization_code"},
		"code":         {code},
		"redirect_uri": {c.RedirectURL},
	}, "")
}

// Refresh gets a new access token. Spotify may or may not rotate the refresh token.
func (c *Client) Refresh(ctx context.Context, refreshToken string) (Token, error) {
	return c.token(ctx, url.Values{
		"grant_type":    {"refresh_token"},
		"refresh_token": {refreshToken},
	}, refreshToken)
}

func (c *Client) token(ctx context.Context, form url.Values, prevRefresh string) (Token, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, tokenURL, strings.NewReader(form.Encode()))
	if err != nil {
		return Token{}, err
	}
	req.SetBasicAuth(c.ID, c.Secret)
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	res, err := c.HTTP.Do(req)
	if err != nil {
		return Token{}, err
	}
	defer res.Body.Close()

	var body struct {
		AccessToken  string `json:"access_token"`
		RefreshToken string `json:"refresh_token"`
		ExpiresIn    int    `json:"expires_in"`
		Error        string `json:"error"`
		Description  string `json:"error_description"`
	}
	if err := json.NewDecoder(res.Body).Decode(&body); err != nil {
		return Token{}, fmt.Errorf("spotify token: decode: %w", err)
	}
	if res.StatusCode != http.StatusOK {
		return Token{}, fmt.Errorf("spotify token: %s: %s", body.Error, body.Description)
	}

	refresh := body.RefreshToken
	if refresh == "" {
		refresh = prevRefresh
	}
	return Token{
		AccessToken:  body.AccessToken,
		RefreshToken: refresh,
		ExpiresAt:    time.Now().Add(time.Duration(body.ExpiresIn) * time.Second),
	}, nil
}
