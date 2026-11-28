SHELL := /bin/bash
-include .env
export

.PHONY: dev api web build run test check deploy

## dev: run the Go API and the Vite dev server together (open http://127.0.0.1:5173)
dev:
	@trap 'kill 0' EXIT; $(MAKE) api & $(MAKE) web & wait

api:
	cd server && STATIC_DIR= go run ./cmd/server

web:
	cd web && npm run dev

## build: build the PWA, then a single Go binary that serves it
build:
	cd web && npm ci && npm run build
	cd server && go build -o ../bin/spindle ./cmd/server

## run: production-style run — one server on $(ADDR)
run: build
	STATIC_DIR=$(CURDIR)/web/build ./bin/spindle

test:
	cd server && go test ./...

check:
	cd server && go vet ./...
	cd web && npm run check

## deploy: ship to Fly.io (see DEPLOY.md for first-time setup)
deploy:
	fly deploy
