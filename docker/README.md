# Docker Configuration

This directory contains Docker-related files for the project.

## Files

- **`Dockerfile`** - Multi-stage build for Node.js Express application
- **`observability.yml`** - Reusable observability infrastructure compose file
- **`example.yml`** - Example application services (Express.js app with Redis)
- **`Makefile`** - Convenience commands for managing Docker stacks

## Quick Start

```bash
cd docker

# Start everything
make start

# Start with live reload (watch mode)
make dev

# View logs
make logs

# Stop everything
make stop

# Check service status
make status

# Build services
make build
```

## Observability Stack

The `observability.yml` file defines a complete observability platform with:

- **Loki** (port 3100) - Log aggregation
- **Alloy** (port 12345) - Modern observability agent for Docker log collection
- **Tempo** (ports 4317, 3200) - Distributed tracing
- **Prometheus** (port 9090) - Metrics collection
- **Grafana** (port 3000) - Unified visualization dashboard

### Running the Observability Stack

**Using Make (recommended):**
```bash
cd docker
make start          # Start observability stack + example app
make dev            # Start with live reload (watch mode)
make logs           # View logs
make status         # Check service status
make stop           # Stop stack
make build          # Build services
```

**Using Docker Compose directly:**
```bash
# One-time setup: Create the shared network
docker network create observability

# Start the observability stack and example app
docker compose -f observability.yml -f example.yml up -d

# View logs
docker compose -f observability.yml -f example.yml logs -f

# Stop everything
docker compose -f observability.yml -f example.yml down
```

### Accessing Services

Once running, you can access:

- **Grafana**: http://localhost:3000 (admin/admin)
- **Prometheus**: http://localhost:9090
- **Loki**: http://localhost:3100
- **Tempo**: http://localhost:3200

## Example Application

The `example.yml` file defines example services that demonstrate how to integrate with the observability stack:

- **Redis** (port 6379) - Example data store
- **Redis Exporter** (port 9121) - Metrics exporter for Redis
- **App** (port 8080) - Express.js application with OpenTelemetry instrumentation

The example application shows:
- How to connect services to the observability network
- Distributed tracing with OpenTelemetry (sends traces to Tempo)
- Structured JSON logging for Loki (collected by Alloy)
- Redis integration with automatic tracing
- Prometheus metrics collection from Redis

## Reusability

The observability stack is designed to be reusable across multiple projects:

1. All services connect to the `observability` Docker network
2. Other projects can reference this network as `external: true`
3. Services can communicate via container names (e.g., `tempo:4317`, `loki:3100`)

### Example: Using from Another Project

```yaml
# other-project/docker-compose.yml
services:
  my-app:
    image: my-app:latest
    networks:
      - observability  # Connect to shared network
    environment:
      - OTEL_ENDPOINT=tempo:4317

networks:
  observability:
    external: true  # Reference the shared network
```

## Configuration Files

Configuration files for the observability stack are located in `../config/`:

- `config/loki/config.yaml` - Loki configuration
- `config/alloy/config.alloy` - Alloy log collection pipeline
- `config/tempo/tempo.yaml` - Tempo configuration
- `config/prometheus/prometheus.yml` - Prometheus scrape configs
- `config/grafana/datasources.yml` - Grafana datasource definitions
