# Workbench

A Docker-based development environment that provides a complete observability stack for local development. Get metrics, logs, and traces working in minutes.

## What is Workbench?

Workbench is a pre-configured observability stack using Docker Compose that makes it easy to:

- Monitor application metrics with **Prometheus**
- Collect and search logs with **Loki** and **Alloy**
- Trace requests across services with **Tempo**
- Visualize everything in **Grafana**
- Get a production-like observability setup running locally

Perfect for developers who want to instrument their applications with observability from day one without spending hours on configuration.

## Quick Start

```bash
# Clone this repository
git clone <repository-url>
cd workbench

# Start the observability stack
cd docker
make start

# Access services
# Grafana:    http://localhost:3000 (admin/admin)
# Prometheus: http://localhost:9090
# Tempo:      http://localhost:3200
# Loki:       http://localhost:3100
```

That's it! You now have a complete observability stack running.

## What's Included

### Observability Stack ([docker/observability.yml](docker/observability.yml))

- **Grafana** (port 3000) - Unified visualization dashboard
- **Prometheus** (port 9090) - Metrics collection and monitoring
- **Loki** (port 3100) - Log aggregation and querying
- **Tempo** (port 4317, 3200) - Distributed tracing backend
- **Alloy** (port 12345) - Modern observability agent for log collection
- **Redis Exporter** (port 9121) - Example metrics exporter

### Example Application ([docker/example.yml](docker/example.yml))

- **Redis** (port 6379) - Example data store with metrics exporter
- **App** (port 8080) - Express.js application with OpenTelemetry instrumentation

The example app demonstrates:
- Distributed tracing with OpenTelemetry (sends traces to Tempo)
- Structured JSON logging for Loki (collected by Alloy)
- Redis integration with automatic tracing
- Health check endpoints for container orchestration
- Manual span creation and error tracking

See [app/README.md](app/README.md) for detailed documentation and API endpoints.

All services are connected via the `observability` Docker network and pre-configured to work together.

## Project Structure

```
workbench/
├── README.md                    # This file
├── LICENSE                      # Apache License 2.0
├── app/                         # Example Express.js application
│   ├── README.md               # Application documentation
│   ├── package.json            # Node.js dependencies
│   └── src/                    # Application source code
│       ├── index.js            # Main Express server
│       └── tracing.js          # OpenTelemetry configuration
├── docker/                      # Docker Compose files and build configs
│   ├── README.md               # Docker setup documentation
│   ├── Makefile                # Convenience commands
│   ├── Dockerfile              # Multi-stage Node.js application build
│   ├── observability.yml       # Observability stack (Grafana, Loki, Tempo, Prometheus)
│   └── example.yml            # Example application services
└── config/                      # Configuration files for all services
    ├── README.md               # Configuration overview
    ├── alloy/                  # Alloy log collection pipeline
    │   ├── README.md
    │   └── config.alloy
    ├── grafana/                # Grafana datasources
    │   ├── README.md
    │   └── datasources.yml
    ├── loki/                   # Loki log aggregation
    │   ├── README.md
    │   └── config.yaml
    ├── prometheus/             # Prometheus metrics collection
    │   ├── README.md
    │   └── prometheus.yml
    └── tempo/                  # Tempo distributed tracing
        ├── README.md
        └── tempo.yaml
```

## Common Tasks

### Start Everything

```bash
cd docker
make start
```

### Start Only Observability Stack

```bash
cd docker
make obs-start
```

### View Logs

```bash
cd docker
make logs              # All services
make obs-logs          # Observability stack only
make app-logs          # Application stack only
```

### Stop Everything

```bash
cd docker
make stop
```

### Check Service Status

```bash
cd docker
make status
```

### Clean Up

```bash
cd docker
make clean      # Stop and remove containers
make teardown   # Stop, remove containers and volumes
```

## Using with Your Application

### Option 1: Connect to the Observability Network

Add this to your application's `docker-compose.yml`:

```yaml
services:
  my-app:
    image: my-app:latest
    networks:
      - observability
    environment:
      - OTEL_ENDPOINT=tempo:4317           # For traces
      - LOKI_URL=http://loki:3100          # For logs
      - PROMETHEUS_URL=http://prometheus:9090  # For metrics
    labels:
      logging: "alloy"  # Enable log collection
      service: "my-app"

networks:
  observability:
    external: true  # Use the shared network
```

### Option 2: Instrument Your Code

#### For Traces (OpenTelemetry + Tempo)

Send traces to `tempo:4317` using the OTLP gRPC protocol. See [config/tempo/README.md](config/tempo/README.md) for language-specific examples.

#### For Logs (Loki via Alloy)

Your container logs are automatically collected if you add the `logging: "alloy"` label. See [config/alloy/README.md](config/alloy/README.md) for details.

#### For Metrics (Prometheus)

Expose metrics on `/metrics` endpoint and add a scrape config to [config/prometheus/prometheus.yml](config/prometheus/prometheus.yml). See [config/prometheus/README.md](config/prometheus/README.md) for examples.

## Service URLs

Once running, access these services:

| Service | URL | Credentials |
|---------|-----|-------------|
| Grafana | http://localhost:3000 | admin/admin |
| Prometheus | http://localhost:9090 | None |
| Loki | http://localhost:3100 | None |
| Tempo | http://localhost:3200 | None |
| Alloy UI | http://localhost:12345 | None |
| Redis | localhost:6379 | None |
| App (example) | http://localhost:8080 | None |

## Grafana Dashboards

Grafana comes pre-configured with datasources for Loki, Tempo, and Prometheus. The datasources are automatically correlated:

- Click a trace ID in logs → view trace in Tempo
- Click a span in a trace → view related logs in Loki
- Click an exemplar in metrics → view trace in Tempo

Explore these correlations in Grafana Explore: http://localhost:3000/explore

## Documentation

Each component has detailed documentation:

- [Example Application](app/README.md) - Express.js app with OpenTelemetry, API endpoints, and testing guide
- [Docker Setup](docker/README.md) - Docker Compose files and Makefile commands
- [Configuration Guide](config/README.md) - Overview of all configuration files
- [Alloy (Log Collection)](config/alloy/README.md) - How logs are collected from containers
- [Grafana (Visualization)](config/grafana/README.md) - Datasource configuration and correlation
- [Loki (Logs)](config/loki/README.md) - Log aggregation and querying with LogQL
- [Prometheus (Metrics)](config/prometheus/README.md) - Metrics collection and PromQL
- [Tempo (Traces)](config/tempo/README.md) - Distributed tracing with OpenTelemetry

## Philosophy

This project is designed as a **developer workbench**, not a production deployment:

- **Fast setup**: One command to start everything
- **Minimal resources**: Optimized for local development
- **No security**: Services trust each other, no authentication between components
- **Short retention**: Logs/traces/metrics are kept for hours, not days
- **Easy configuration**: All config files are in version control and well-documented

**For production use**, you would need:
- Object storage backends (S3, GCS, Azure Blob)
- Authentication and authorization
- TLS/mTLS for service communication
- High availability and horizontal scaling
- Long-term retention policies
- Proper secrets management
- Resource limits and monitoring

## Requirements

- Docker 20.10+
- Docker Compose 2.0+
- 4GB+ available RAM
- 10GB+ available disk space

## Troubleshooting

### Services Won't Start

```bash
# Check Docker is running
docker info

# Check for port conflicts
docker compose -f docker/observability.yml ps
netstat -an | grep -E "3000|3100|3200|4317|9090|12345"

# View service logs
cd docker
make logs
```

### Out of Disk Space

```bash
# Remove old Docker resources
docker system prune -a --volumes

# Reduce retention in configs
# See individual service README files in config/
```

### Services Can't Communicate

```bash
# Verify network exists
docker network ls | grep observability

# Check service connectivity
docker exec grafana ping loki
docker exec app nc -zv tempo 4317
```

### Configuration Changes Not Applied

```bash
# Restart services after config changes
cd docker
make restart

# Or restart individual services
docker compose -f docker/observability.yml restart <service-name>
```

## Contributing

This is an open-source project. Contributions are welcome!

- Report issues on GitHub
- Submit pull requests for improvements
- Share your experience and use cases
- Add example applications or integrations

## License

This project is licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.

## Resources

- [Grafana Documentation](https://grafana.com/docs/)
- [Prometheus Documentation](https://prometheus.io/docs/)
- [Loki Documentation](https://grafana.com/docs/loki/latest/)
- [Tempo Documentation](https://grafana.com/docs/tempo/latest/)
- [Alloy Documentation](https://grafana.com/docs/alloy/latest/)
- [OpenTelemetry Documentation](https://opentelemetry.io/docs/)
