SHELL := /bin/bash
BINARY := bin/api

.PHONY: build run test tidy db-up db-down db-logs admin-create admin-reset-password

build:
	go build -o $(BINARY) ./cmd/api

run:
	set -a; source .env; set +a; go run ./cmd/api serve

test:
	go test ./...

tidy:
	go mod tidy

db-up:
	docker compose up -d --wait

db-down:
	docker compose down

db-logs:
	docker compose logs -f mysql

admin-create:
	@test -n "$(USERNAME)" || (echo "Usage: make admin-create USERNAME=panitia ADMIN_PASSWORD='...'" && exit 1)
	set -a; source .env; set +a; go run ./cmd/api admin create -username "$(USERNAME)"

admin-reset-password:
	@test -n "$(USERNAME)" || (echo "Usage: make admin-reset-password USERNAME=panitia ADMIN_PASSWORD='...'" && exit 1)
	set -a; source .env; set +a; go run ./cmd/api admin reset-password -username "$(USERNAME)"
