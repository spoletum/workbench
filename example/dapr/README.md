# Dapr Example Application

Two microservices demonstrating Dapr service-to-service invocation with full observability integration using the official Dapr SDK.

## Overview

This example shows how to build distributed applications using Dapr with complete telemetry:

- **Service A**: Frontend service that calls Service B via Dapr SDK
- **Service B**: Backend service that processes requests
- **Distributed Tracing**: End-to-end traces in Tempo with automatic context propagation
- **Structured Logging**: All logs collected in Loki via Alloy
- **Service Invocation**: Using Dapr SDK (`@dapr/dapr`) for resilient communication
- **Telemetry Integration**: Built-in OpenTelemetry support through Dapr sidecars

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    Observability Network                     │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌─────────────┐                      ┌─────────────┐        │
│  │  Service A  │                      │  Service B  │        │
│  │   :8080     │                      │   :8081     │        │
│  └──────┬──────┘                      └──────┬──────┘        │
│         │                                    │               │
│    ┌────▼────┐                          ┌────▼────┐          │
│    │  Dapr   │───────invoke────────────►│  Dapr   │          │
│    │ Sidecar │                          │ Sidecar │          │
│    │  :3500  │                          │  :3501  │          │
│    └────┬────┘                          └────┬────┘          │
│         │                                    │               │
│         │         ┌──────────────┐           │               │
│         ├────────►│Dapr Placement│◄──────────┤               │
│         │         │    :50006    │           │               │
│         │         └──────────────┘           │               │
│         │                                    │               │
│         │   traces (OTLP gRPC)               │               │
│         └──────────────┬─────────────────────┘               │
│                        │                                     │
│                   ┌────▼────┐          ┌─────────┐           │
│                   │  Tempo  │          │  Loki   │           │
│                   │  :4317  │          │  :3100  │           │
│                   └─────────┘          └────▲────┘           │
│                                             │                │
│                                        ┌────┴────┐           │
│                                        │  Alloy  │           │
│                                        │ (logs)  │           │
│                                        └─────────┘           │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

## Request Flow

1. **Client** → `GET /api/call-service-b` → **Service A**
2. **Service A** → Dapr Sidecar (localhost:3500)
3. **Dapr Sidecar A** → Dapr service invocation → **Dapr Sidecar B**
4. **Dapr Sidecar B** → `POST /api/process` → **Service B**
5. **Service B** processes request and responds
6. Response flows back through Dapr to Service A
7. **Telemetry**: Both services send traces to Tempo and logs to Loki

## Services

### Service A (Frontend)

**Port**: 8080  
**App ID**: `service-a`  
**Purpose**: Demonstrates calling another service via Dapr

**Endpoints**:
- `GET /health` - Health check
- `GET /` - Service info
- `GET /api/call-service-b?message=Hello` - Simple call to Service B
- `POST /api/process-order` - Complex multi-step order processing
  ```json
  {
    "orderId": "order-123",
    "items": ["item1", "item2", "item3"]
  }
  ```

### Service B (Backend)

**Port**: 8081  
**App ID**: `service-b`  
**Purpose**: Processes requests from Service A

**Endpoints**:
- `GET /health` - Health check
- `GET /` - Service info
- `POST /api/process` - Process generic requests
- `POST /api/validate` - Validate orders

## Running the Example

### Quick Start

From the `example/dapr` directory:

```bash
# Start all services (observability + Dapr + microservices)
make start

# View logs
make logs

# Stop everything
make stop
```

This automatically runs the consolidated compose configuration that includes:
- **Observability stack**: Loki, Tempo, Prometheus, Grafana, Alloy
- **Dapr infrastructure**: Placement service, Redis (state/pubsub)
- **Microservices**: Service A, Service B with their Dapr sidecars

### Alternative: From docker/ directory

```bash
cd ../../docker

# Start everything at once
make dapr-example-start

# Or start infrastructure first, then services
make dapr-start
# (services start separately if needed)

# View logs
make dapr-example-logs

# Stop everything
make dapr-example-stop
```

### Test the Services

```bash
# Simple service invocation
curl "http://localhost:8080/api/call-service-b?message=Hello%20Dapr"

# Complex order processing
curl -X POST http://localhost:8080/api/process-order \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "order-12345",
    "items": ["laptop", "mouse", "keyboard"]
  }'

# Test validation failure (too many items)
curl -X POST http://localhost:8080/api/process-order \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "order-99999",
    "items": ['$(printf '"%s",' {1..101} | sed 's/,$//')']
  }'
```

## Observability

**Expected Output:**

You'll see complete distributed traces showing:
- Service-to-service invocation through Dapr
- Automatic trace context propagation
- HTTP middleware spans
- Custom business logic spans
- Timing breakdown of each operation

![Tempo Trace Example](./docs/tempo-trace-example.png)

The trace visualization shows:
- **service-a**: Receives HTTP request, calls service-b via Dapr SDK
- **Dapr invocation**: `CallLocal/service-b/api/process` span from Dapr sidecar
- **service-b**: Processes the request
- All spans connected with proper parent-child relationships
- Total request duration and timing breakdown per spanervice-a` or `service-b`
   - Operation: `call-service-b` or `process-request`

You'll see:
- Complete request flow across both services
- Dapr invocation spans
- HTTP request/response timing
- Custom business logic spans
- Error tracking

### View Logs in Grafana

1. Open Grafana: http://localhost:3000
2. Navigate to **Explore** → **Loki**
3. Query logs:
   ```logql
   {service="service-a"} | json
   ```
   ```logql
   {service="service-b"} | json
   ```
   ```logql
   {service=~"service-a|service-b"} | json | line_format "{{.service}}: {{.msg}}"
   ```

### CorrelateDK for Service Invocation

Service A uses the official Dapr SDK to call Service B:

```javascript
const { DaprClient } = require('@dapr/dapr');

const daprClient = new DaprClient({ 
  daprHost: 'localhost', 
  daprPort: '3500' 
});

// Invoke service-b
const response = await daprClient.invoker.invoke(
  'service-b',           // Target app ID
  'api/process',         // Method name
  'POSTAutomatic OpenTelemetry Integration

Dapr sidecars automatically:
- Inject trace context into service invocations
- Create spans for all service-to-service calls
- Export traces to Tempo via OTLP gRPC (configured in `config/dapr/config.yaml`)
- Propagate trace context across the entire request chain

Application code uses OpenTelemetry for custom spans:

```javascript
const { trace } = require('@opentelemetry/api');

const tracer = trace.getTracer('service-a');
const span = tracer.startSpan('operation-name');
try {
  // ... do work ...
  span.setAttributes({ 'custom.attribute': 'value' });
} finally {
  span.end();
}
```

**Dapr Configuration** (`config/dapr/config.yaml`):
```yaml
spec:
  tracing:
    samplingRate: "1"
    otel:
      endpointAddress: "tempo:4317"
      isSecure: false
      protocol: grpc
```
const serviceBUrl = `http://localhost:${daprPort}/v1.0/invoke/service-b/method/api/process`;
const response = await axios.post(serviceBUrl, { message });
```

**Benefits**:
- Service discovery (no hardcoded URLs)
- Automatic retries
- Circuit breaking
- mTLS (when enabled)
- Distributed tracing

### 2. OpenTelemetry Integration

Both services use OpenTelemetry for tracing:

```javascript
const tracer = trace.getTracer('service-a');
const span = tracer.startSpan('operation-name');
// ... do work ...
span.setAttributes({ 'custom.attribute': 'value' });
span.end();
```

Traces automatically flow through Dapr and connect spans across services.

### 3. Structured Logging

All logs are JSON-formatted for easy parsing in Loki:

```javascript
req.log.info({ 
  orderId,
  itemCount: items.length,
  action: 'validate'
}, 'Validating order');
```

### 4. Multi-Step Operations

The `process-order` endpoint demonstrates complex workflows:
1. Validate order with Service B
2. Process order with Service B
3. Each step creates a span
4. Errors are properly tracked

### 5. Error Handling

Errors are captured in both traces and logs:

```javascript
try {
  // ... operation ...
} catch (error) {
  req.log.error({ err: error }, 'Operation failed');
  span.recordException(error);
  span.setAttributes({ 'error': true });
  span.end();
}
```

## Development

### Install Dependencies

```bash
# Service A
cd example/dapr/service-a
npm install

# Service B
cd example/dapr/service-b
npm install
```

### Run Locally (without Docker)

**Terminal 1** - Dapr infrastructure:
```bash
cd docker
make dapr-start
```

**Terminal 2** - Service B:
```bash
cd example/dapr/service-b
dapr run --app-id service-b --app-port 8081 --dapr-http-port 3501 \
  --config ../../../config/dapr/config.yaml \
  --resources-path ../../../config/dapr \
  npm start
```

**Terminal 3** - Service A:
```bash
cd example/dapr/service-a
dapr run --app-id service-a --app-port 8080 --dapr-http-port 3500 \
  --config ../../../config/dapr/config.yaml \
  --resources-path ../../../config/dapr \
  npm start
```

**Terminal 4** - Test:
```bash
curl "http://localhost:8080/api/call-service-b?message=Hello"
```

## Troubleshooting

### Check Service Health

```bash
# Service A
curl http://localhost:8080/health

# Service B
curl http://localhost:8081/health
```

### View Dapr Sidecar Logs

```bash
docker logs service-a-dapr
docker logs service-b-dapr
```

### Test Direct Service Call (bypass Dapr)

```bash
# Call Service B directly
curl -X POST http://localhost:8081/api/process \
  -H "Content-Type: application/json" \
  -d '{"message": "test", "from": "curl"}'
```

### Check Dapr Placement

```bash
docker logs dapr-placement
```

## Next Steps

1. **Add State Management**: Use Dapr state store to persist data
2. **Add Pub/Sub**: Implement event-driven communication
3. **Add Secrets**: Use Dapr secret store for credentials
4. **Add Bindings**: Connect to external systems (databases, queues)
5. **Add Actors**: Implement stateful actors for complex logic
6. **Enable mTLS**: Secure service-to-service communication

## References

- [Dapr Service Invocation](https://docs.dapr.io/developing-applications/building-blocks/service-invocation/)
- [OpenTelemetry Node.js](https://opentelemetry.io/docs/instrumentation/js/)
- [Grafana Tempo](https://grafana.com/docs/tempo/latest/)
- [Grafana Loki](https://grafana.com/docs/loki/latest/)
