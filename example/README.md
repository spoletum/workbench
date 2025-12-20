# Examples

This directory contains example applications demonstrating different aspects of the Workbench observability stack.

## Available Examples

### [Observability](observability/)

A single Express application demonstrating basic observability patterns:
- OpenTelemetry tracing
- Structured logging with Pino
- Redis integration
- Health checks

**Best for**: Learning the basics of observability instrumentation

### [Dapr](dapr/)

Two microservices demonstrating Dapr service invocation with full observability:
- Service-to-service communication via Dapr
- Distributed tracing across services
- Multi-step workflows
- Error propagation

**Best for**: Understanding distributed systems and service mesh patterns

## Quick Start

### Run the Observability Example

```bash
cd docker
make start
```

Access at: http://localhost:8080

### Run the Dapr Example

```bash
cd docker
docker compose -f observability.yml -f dapr.yml -f ../example/dapr/docker-compose.yml up -d
```

Test Service A → Service B invocation:
```bash
curl "http://localhost:8080/api/call-service-b?message=Hello"
```

## Viewing Telemetry

All examples send telemetry to the observability stack:

- **Grafana**: http://localhost:3000
- **Prometheus**: http://localhost:9090
- **Tempo**: http://localhost:3200
- **Loki**: http://localhost:3100

## Architecture

Both examples follow the same observability patterns:
- Traces sent to Tempo via OTLP (port 4317)
- Logs collected by Alloy from Docker containers
- Logs stored in Loki
- Visualization in Grafana

See each example's README for detailed architecture diagrams and usage instructions.
