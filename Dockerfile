# syntax=docker/dockerfile:1

# 1) Build the SvelteKit PWA into static files
FROM node:22-alpine AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# 2) Build the Go server as a static binary
FROM golang:1.24-alpine AS server
WORKDIR /src
COPY server/go.mod ./
RUN go mod download
COPY server/ ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /spindle ./cmd/server

# 3) Tiny runtime: one binary + the static app
FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=server /spindle /spindle
COPY --from=web /web/build /app
ENV ADDR=0.0.0.0:8080 \
    STATIC_DIR=/app
EXPOSE 8080
USER nonroot
ENTRYPOINT ["/spindle"]
