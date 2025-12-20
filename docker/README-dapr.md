# Dapr Docker Compose Setup

This directory contains a complete Docker Compose setup for running [Dapr](https://dapr.io) (Distributed Application Runtime) with full observability integration.

## Overview

Dapr is a portable, event-driven runtime that simplifies building resilient, stateless and stateful applications. This setup includes:

- **Dapr Placement Service**: Actor placement and coordination
- **Redis**: State store and pub/sub backend
- **Full observability**: Integrated with Prometheus, Loki, and Tempo

## Quick Start

### Start Dapr Infrastructure

```bash
# Start observability stack + Dapr
make dapr-start

# Check status
make dapr-status

# View logs
make dapr-logs

# Stop everything
make dapr-stop
```

## Services

### Dapr Placement (`dapr-placement`)
- **Port**: 50006
- **Purpose**: Manages actor placement and distribution across services
- **Required for**: Actor-based applications

### Dapr Redis (`dapr-redis`)
- **Port**: 6380 (mapped to avoid conflicts with example Redis on 6379)
- **Purpose**: Backend for state store and pub/sub components
- **Persistent**: Data stored in `dapr-redis-data` volume

### Redis Exporter (`dapr-redis-exporter`)
- **Port**: 9122
- **Purpose**: Exposes Redis metrics for Prometheus
- **Metrics**: Memory, connections, commands, keys

## Configuration

All Dapr configurations are in [`../config/dapr/`](../config/dapr/):

### Main Configuration (`config.yaml`)
```yaml
spec:
  tracing:
    samplingRate: "1"
    otel:
      endpointAddress: "tempo:4317"
  metric:
    enabled: true
  mtls:
    enabled: false  # Disabled for development
```

### Components

#### State Store (`statestore.yaml`)
Redis-based state management for:
- Key-value storage
- Actor state persistence
- TTL support

#### Pub/Sub (`pubsub.yaml`)
Redis-based messaging for:
- Event-driven architectures
- Asynchronous communication
- Topic subscriptions

#### Secret Store (`secretstore.yaml`)
Local file-based secrets for development:
- Environment-specific secrets
- API keys
- Credentials

## Using Dapr with Your Applications

### Running an App with Dapr Sidecar

Add a Dapr sidecar to your application in the compose file:

```yaml
services:
  my-app:
    image: my-app:latest
    networks: [observability]
    
  my-app-dapr:
    image: daprio/daprd:1.14.4
    network_mode: "service:my-app"
    command: [
      "./daprd",
      "--app-id", "my-app",
      "--app-port", "8080",
      "--dapr-http-port", "3500",
      "--dapr-grpc-port", "50001",
      "--placement-host-address", "dapr-placement:50006",
      "--config", "/config/config.yaml",
      "--components-path", "/components",
      "--log-level", "info"
    ]
    volumes:
      - ../config/dapr/config.yaml:/config/config.yaml:ro
      - ../config/dapr:/components:ro
    depends_on:
      - my-app
      - dapr-placement
      - dapr-redis
```

### Dapr CLI Commands (in containers)

```bash
# Invoke a service
docker exec -it my-app-dapr wget -q -O- http://localhost:3500/v1.0/invoke/other-app/method/hello

# Save state
docker exec -it my-app-dapr wget -q -O- --post-data='[{"key":"mykey","value":"myvalue"}]' \
  --header='Content-Type: application/json' \
  http://localhost:3500/v1.0/state/statestore

# Publish event
docker exec -it my-app-dapr wget -q -O- --post-data='{"message":"hello"}' \
  --header='Content-Type: application/json' \
  http://localhost:3500/v1.0/publish/pubsub/orders
```

## Observability Integration

### Metrics
- Dapr exposes Prometheus metrics on port `9090` (per sidecar)
- Add scrape config to [`../config/prometheus/prometheus.yml`](../config/prometheus/prometheus.yml):

```yaml
scrape_configs:
  - job_name: 'dapr'
    dns_sd_configs:
      - names:
          - tasks.my-app-dapr
        type: 'A'
        port: 9090
```

### Traces
- Automatically sent to Tempo via OTLP at `tempo:4317` (configured in `config.yaml`)
- View distributed traces in Grafana at http://localhost:3000
- 100% sampling rate for development
- Full end-to-end visibility across Dapr sidecars and your services

### Logs
- Dapr logs collected by Alloy via Docker log driver
- Label: `service: dapr-*` or `service: <app-id>-dapr`
- Query in Grafana Loki

## Network

All services run on the `observability` network:
- Defined in [`observability.yml`](observability.yml)
- Shared with Prometheus, Loki, Tempo, Grafana
- Enables seamless service discovery

## Volumes

- **dapr-redis-data**: Persistent Redis storage for state and pub/sub

## Health Checks

All services include health checks:
- **dapr-placement**: HTTP `/healthz` endpoint
- **dapr-redis**: Redis `PING` command
- **dapr-zipkin**: HTTP `/health` endpoint

## Development vs Production

### Development (Current Setup)
- mTLS disabled
- No authentication
- Tempo integration for distributed tracing
- Exposed ports for debugging

### Production Recommendations
1. **Enable mTLS** in `config.yaml`
2. **Configure trust domains** and namespaces
3. **Use secret stores** (Azure Key Vault, AWS Secrets Manager)
4. **Enable access control policies**
5. **Use managed Redis** (Azure Cache, AWS ElastiCache)
6. **Configure rate limiting** and circuit breakers

## Troubleshooting

### Check Dapr Placement
```bash
docker logs dapr-placement
```

### Check Redis Connection
```bash
docker exec -it dapr-redis redis-cli ping
```

### View Sidecar Logs
```bash
docker logs my-app-dapr
```

### Test State Store
```bash
# Save state
curl -X POST http://localhost:3500/v1.0/state/statestore \
  -H "Content-Type: application/json" \
  -d '[{"key":"test","value":"hello"}]'

# Get state
curl http://localhost:3500/v1.0/state/statestore/test
```

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                 Observability Network                │
├─────────────────────────────────────────────────────┤
│                                                       │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐      │
│  │   App    │    │   App    │    │   App    │      │
│  │  :8080   │    │  :8081   │    │  :8082   │      │
│  └────┬─────┘    └────┬─────┘    └────┬─────┘      │
│       │               │               │             │
│  ┌────▼────┐     ┌────▼────┐    ┌────▼────┐       │
│  │  Dapr   │     │  Dapr   │    │  Dapr   │       │
│  │ Sidecar │◄────┤ Sidecar │───►│ Sidecar │       │
│  │ :3500   │     │ :3500   │    │ :3500   │       │
│  └────┬────┘     └────┬────┘    └────┬────┘       │
│       │               │               │             │
│       └───────────────┼───────────────┘             │
│                       │                             │
│         ┌─────────────┼─────────────┐               │
│         │             │             │               │
│    ┌────▼────┐   ┌────▼────┐                       │
│    │  Dapr   │   │  Redis  │                       │
│    │Placement│   │ :6380   │                       │
│    │ :50006  │   └────┬────┘                       │
│    └─────────┘        │                            │
│                       │                            │
│              ┌────────▼────────────────┐           │
│              │   Tempo, Prometheus,     │           │
│              │   Loki, Grafana          │           │
│              └──────────────────────────┘           │
└─────────────────────────────────────────────────────┘
```

## Resources

- [Dapr Documentation](https://docs.dapr.io/)
- [Dapr Components](https://docs.dapr.io/reference/components-reference/)
- [Dapr Best Practices](https://docs.dapr.io/operations/best-practices/)
- [Observability](https://docs.dapr.io/operations/observability/)

## Next Steps

1. **Add your application** with a Dapr sidecar
2. **Configure components** for your use case
3. **Set up monitoring** dashboards in Grafana
4. **Implement service-to-service** communication
5. **Add pub/sub** event handlers
6. **Enable state management** for persistence
