# Dapr Configuration

This directory contains Dapr configuration files for the distributed application runtime.

## Files

### config.yaml
Main Dapr configuration file that controls:
- **Tracing**: OpenTelemetry integration with Tempo
- **Metrics**: Prometheus metrics endpoint
- **mTLS**: Mutual TLS settings (disabled for development)
- **Access Control**: Service-to-service invocation policies

### Components

Dapr components define the building blocks for your distributed applications:

- **statestore.yaml**: Redis-based state management
- **pubsub.yaml**: Redis-based pub/sub messaging
- **secretstore.yaml**: Local file-based secrets (development only)

## Configuration Details

### Tracing
- **Sampling Rate**: 100% (1.0) for development
- **Endpoint**: `tempo:4317` (OTLP gRPC)
- Traces are sent to Tempo for distributed tracing

### Metrics
- Dapr exposes Prometheus metrics on port `9090` (default)
- Metrics include:
  - HTTP request/response stats
  - Actor invocations
  - Component operations
  - Runtime performance

### Security
- **mTLS**: Disabled for local development
- **Trust Domain**: `public` (no isolation between apps)
- For production, enable mTLS and configure proper trust domains

## Usage

These configurations are automatically mounted into Dapr sidecars when using the Docker Compose setup:

```bash
make dapr-start
```

## Environment-Specific Configurations

For different environments, you can:
1. Create environment-specific config files (e.g., `config.prod.yaml`)
2. Override settings using environment variables
3. Use different component configurations per environment

## References

- [Dapr Configuration](https://docs.dapr.io/reference/configuration/)
- [Dapr Components](https://docs.dapr.io/reference/components-reference/)
- [Observability](https://docs.dapr.io/operations/observability/)
