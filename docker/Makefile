.PHONY: help start stop restart logs status clean teardown obs-start obs-stop obs-logs app-start app-stop app-logs

# Default target
help:
	@echo "Docker Stack Management"
	@echo ""
	@echo "Full Stack:"
	@echo "  make start            Start observability stack + app"
	@echo "  make stop             Stop observability stack + app"
	@echo "  make restart          Restart observability stack + app"
	@echo "  make logs             Follow logs from all services"
	@echo "  make status           Show running containers"
	@echo ""
	@echo "Observability Stack:"
	@echo "  make obs-start        Start observability stack only"
	@echo "  make obs-stop         Stop observability stack only"
	@echo "  make obs-logs         Follow observability stack logs"
	@echo ""
	@echo "Application Stack:"
	@echo "  make app-start        Start application stack only"
	@echo "  make app-stop         Stop application stack only"
	@echo "  make app-logs         Follow application stack logs"
	@echo "  make app-watch        Start app with live reload"
	@echo ""
	@echo "Cleanup:"
	@echo "  make clean            Stop all services and remove containers"
	@echo "  make teardown         Stop all, remove containers, volumes, and network"

# Observability stack targets
obs-start:
	@echo "Starting observability stack..."
	@docker compose -f observability.yml up -d

obs-stop:
	@echo "Stopping observability stack..."
	@docker compose -f observability.yml down

obs-logs:
	@docker compose -f observability.yml logs -f

# Application stack targets
app-start:
	@echo "Starting application stack..."
	@docker compose -f nelcaso.yml up -d

app-stop:
	@echo "Stopping application stack..."
	@docker compose -f nelcaso.yml down

app-logs:
	@docker compose -f nelcaso.yml logs -f

app-watch:
	@echo "Starting application with live reload..."
	@docker compose -f nelcaso.yml watch

# Full stack targets
start: obs-start app-start
	@echo ""
	@echo "✓ All services started"
	@echo ""
	@echo "Access services at:"
	@echo "  - App:         http://localhost:8080"
	@echo "  - Grafana:     http://localhost:3000 (admin/admin)"
	@echo "  - Prometheus:  http://localhost:9090"
	@echo "  - Loki:        http://localhost:3100"
	@echo "  - Tempo:       http://localhost:3200"
	@echo "  - Redis:       localhost:6379"

stop: app-stop obs-stop
	@echo "✓ All services stopped"

restart: stop start

# Show status
status:
	@echo "=== Observability Stack ==="
	@docker compose -f observability.yml ps
	@echo ""
	@echo "=== Application Stack ==="
	@docker compose -f nelcaso.yml ps

# Follow all logs
logs:
	@docker compose -f observability.yml -f nelcaso.yml logs -f

# Clean up containers
clean: stop
	@echo "Removing stopped containers..."
	@docker compose -f nelcaso.yml down -v
	@docker compose -f observability.yml down -v
	@echo "✓ Cleanup complete"

# Full teardown (including network - managed by observability.yml)
teardown: clean
	@echo "✓ Full teardown complete"
	@echo "Note: The observability network is managed by observability.yml"
