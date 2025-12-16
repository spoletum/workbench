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

# Start everything (one command)
make start

# View logs
make logs

# Stop everything
make stop

# See all available commands
make help
```

## Observability Stack

The `observability.yml` file defines a complete observability platform with:

- **Loki** (port 3100) - Log aggregation
- **Alloy** (port 12345) - Modern observability agent for Docker log collection
- **Tempo** (ports 4317, 3200) - Distributed tracing
- **Prometheus** (port 9090) - Metrics collection
- **Grafana** (port 3000) - Unified visualization dashboard
- **Redis Exporter** (port 9121) - Redis metrics for Prometheus

### Running the Observability Stack

**Using Make (recommended):**
```bash
cd docker
make obs-start      # Start observability stack
make obs-logs       # View logs
make obs-stop       # Stop stack
```

**Using Docker Compose directly:**
```bash
# One-time setup: Create the shared network
docker network create observability

# Start the observability stack
docker compose -f docker/observability.yml up -d

# View logs
docker compose -f docker/observability.yml logs -f

# Stop the stack
docker compose -f docker/observability.yml down
```

### Accessing Services

Once running, you can access:

- **Grafana**: http://localhost:3000 (admin/admin)
- **Prometheus**: http://localhost:9090
- **Loki**: http://localhost:3100
- **Tempo**: http://localhost:3200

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
