# Tempo Configuration

This directory contains configuration for Grafana Tempo, the distributed tracing backend.

## What is Tempo?

Tempo is a high-volume, minimal-dependency distributed tracing backend from Grafana Labs. It stores and queries traces efficiently without requiring separate indexing infrastructure.

## Files

- **`tempo.yaml`** - Tempo server configuration

## Configuration Overview

The `tempo.yaml` file configures Tempo for local development:

### Server Settings
- **HTTP Port**: 3200 (UI and API)
- **OTLP gRPC Port**: 4317 (trace ingestion)

### Components

#### Distributor
- Receives traces via OTLP (OpenTelemetry Protocol)
- Endpoint: `0.0.0.0:4317`
- Protocol: gRPC

#### Ingester
- Batches traces into blocks
- Max block duration: 5 minutes

#### Compactor
- Compacts trace blocks for storage efficiency
- Retention: 1 hour (very short for development)
- Cleanup delay: Applied after retention period

#### Metrics Generator
- Generates metrics from trace spans
- Storage: `/var/tempo/generator`
- Currently disabled (no processors configured)

### Storage
- **Backend**: Local filesystem
- **Write-ahead log**: `/var/tempo/wal`
- **Blocks**: `/var/tempo/blocks`

## How Traces Flow Into Tempo

1. **Application** instruments code with OpenTelemetry SDK
2. **Application** exports spans via OTLP to `tempo:4317`
3. **Tempo distributor** receives spans via gRPC
4. **Tempo ingester** batches spans into blocks
5. **Tempo compactor** compacts and retains blocks
6. **Grafana** queries Tempo to visualize traces

## Accessing Tempo

Once the observability stack is running:

```bash
# Tempo UI (limited functionality)
open http://localhost:3200

# Query for a trace by ID
curl "http://localhost:3200/api/traces/<trace-id>"

# Search for traces (requires TraceQL)
curl -G "http://localhost:3200/api/search" \
  --data-urlencode 'q={service.name="my-service"}'
```

**Preferred method**: Use Grafana's Explore view at http://localhost:3000 with the Tempo datasource.

## Instrumenting Your Application

To send traces to Tempo, instrument your application with OpenTelemetry:

### Go Example

```go
import (
    "go.opentelemetry.io/otel"
    "go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracegrpc"
    sdktrace "go.opentelemetry.io/otel/sdk/trace"
)

func main() {
    // Create OTLP exporter
    exporter, _ := otlptracegrpc.New(
        context.Background(),
        otlptracegrpc.WithEndpoint("tempo:4317"),
        otlptracegrpc.WithInsecure(),
    )

    // Create trace provider
    tp := sdktrace.NewTracerProvider(
        sdktrace.WithBatcher(exporter),
    )
    otel.SetTracerProvider(tp)

    // Use in your code
    tracer := otel.Tracer("my-service")
    ctx, span := tracer.Start(context.Background(), "operation")
    defer span.End()
}
```

### Python Example

```python
from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor

# Setup tracer
trace.set_tracer_provider(TracerProvider())
tracer = trace.get_tracer(__name__)

# Configure OTLP exporter
otlp_exporter = OTLPSpanExporter(endpoint="tempo:4317", insecure=True)
trace.get_tracer_provider().add_span_processor(
    BatchSpanProcessor(otlp_exporter)
)

# Use in your code
with tracer.start_as_current_span("operation"):
    # your code here
    pass
```

### Node.js Example

```javascript
const { NodeTracerProvider } = require('@opentelemetry/sdk-trace-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-grpc');
const { BatchSpanProcessor } = require('@opentelemetry/sdk-trace-base');

// Setup tracer
const provider = new NodeTracerProvider();
const exporter = new OTLPTraceExporter({
  url: 'tempo:4317',
});

provider.addSpanProcessor(new BatchSpanProcessor(exporter));
provider.register();

// Use in your code
const tracer = provider.getTracer('my-service');
const span = tracer.startSpan('operation');
// ... your code
span.end();
```

## Correlating Traces with Logs

To enable trace-to-log correlation in Grafana:

1. **Emit trace IDs in logs**: Your application should log the trace ID
   ```
   level=info msg="Processing request" traceID=abc123def456
   ```

2. **Grafana extracts trace IDs**: The Loki datasource is configured to extract `traceID` from logs

3. **Click to navigate**: Click a trace ID in logs to view the full trace in Tempo

See [config/grafana/README.md](../grafana/README.md) for correlation configuration.

## Common Configuration Changes

### Increase Trace Retention

```yaml
compactor:
  compaction:
    block_retention: 168h  # 7 days instead of 1 hour
```

### Enable Metrics Generation

To generate metrics from trace data:

```yaml
metrics_generator:
  registry:
    external_labels:
      source: tempo
  storage:
    path: /var/tempo/generator/wal
  traces_storage:
    path: /var/tempo/generator/traces
  processor:
    service_graphs:
      dimensions:
        - service
        - cluster
    span_metrics:
      dimensions:
        - service
        - http.method
        - http.status_code
```

### Adjust Ingestion Limits

For higher trace volumes:

```yaml
overrides:
  defaults:
    max_bytes_per_trace: 50000000  # 50MB
    max_traces_per_user: 100000
```

## Modifying Configuration

After editing `tempo.yaml`:

```bash
# Restart Tempo
docker compose -f docker/observability.yml restart tempo

# Check for errors
docker compose -f docker/observability.yml logs tempo

# Verify Tempo is ready
curl http://localhost:3200/ready
```

## Troubleshooting

### Traces Not Appearing

1. Verify application is sending to correct endpoint: `tempo:4317`
2. Check Tempo is receiving traces: `docker compose -f docker/observability.yml logs tempo`
3. Ensure OTLP receiver is enabled: Check `tempo.yaml` has `distributor.receivers.otlp`
4. Test connectivity: `docker exec app nc -zv tempo 4317`

### Configuration Errors

```bash
# View Tempo logs for errors
docker compose -f docker/observability.yml logs tempo | grep -i error

# Common issues:
# - YAML syntax errors
# - Invalid storage paths
# - Port conflicts
# - Insufficient disk space for retention
```

### High Storage Usage

Tempo stores complete traces which can consume disk space:

```yaml
# Reduce retention
compactor:
  compaction:
    block_retention: 1h  # Shorter retention

# Or reduce trace size in your application
# - Sample traces (trace 10% of requests)
# - Limit span attributes
# - Avoid huge payloads in span events
```

### Slow Queries

1. Traces are stored by ID, so ID lookups are fast
2. Search queries can be slow without backend indexes
3. Use specific search criteria (service name, time range)
4. Consider backend storage (S3) with caching for production

## TraceQL (Trace Query Language)

TraceQL is Tempo's query language for searching traces:

```traceql
# Find traces for a specific service
{ service.name = "my-service" }

# Find slow traces
{ duration > 1s }

# Find traces with errors
{ status = error }

# Combine conditions
{ service.name = "api" && duration > 500ms && status = error }
```

## Development Workspace Notes

This configuration is for **local development only**:

- Filesystem storage (not scalable)
- Very short retention (1 hour)
- Single instance (no HA)
- No metrics generation
- No authentication

**For production**, you need:
- Object storage backend (S3, GCS, Azure Blob)
- Longer retention (days to weeks)
- Multi-instance deployment (distributor, ingester, compactor, querier)
- Metrics generation enabled
- Authentication and authorization
- Query caching and indexes

## Resources

- [Tempo Documentation](https://grafana.com/docs/tempo/latest/)
- [OpenTelemetry Documentation](https://opentelemetry.io/docs/)
- [TraceQL Query Language](https://grafana.com/docs/tempo/latest/traceql/)
- [OTLP Specification](https://opentelemetry.io/docs/specs/otlp/)
- [Instrumentation Examples](https://opentelemetry.io/docs/instrumentation/)
