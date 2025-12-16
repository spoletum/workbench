# Example Express Application

A sample Node.js Express application with full observability instrumentation, demonstrating how to integrate with the Workbench observability stack.

## Features

- **Express.js** web framework with REST API endpoints
- **OpenTelemetry** automatic instrumentation for distributed tracing
- **Pino** structured JSON logging for Loki
- **Redis** integration with automatic tracing
- **Health checks** for Kubernetes-style readiness and liveness probes
- **Graceful shutdown** handling for SIGTERM/SIGINT signals

## Architecture

```
example/
├── package.json           # Dependencies and scripts
├── src/
│   ├── index.js          # Main Express application
│   └── tracing.js        # OpenTelemetry SDK configuration
└── README.md             # This file
```

## Observability Stack Integration

### Traces (via Tempo)

The application uses OpenTelemetry to send traces to Tempo:

- **Automatic instrumentation**: HTTP requests, Express routes, and Redis operations are traced automatically
- **Custom spans**: Additional manual spans can be created for specific operations
- **Endpoint**: Configured via `OTEL_ENDPOINT` environment variable (default: `tempo:4317`)

### Logs (via Loki + Alloy)

Logs are written to stdout in JSON format and collected by Alloy:

- **Structured logging**: All logs include timestamp, level, and contextual data
- **Automatic collection**: Container logs are scraped by Alloy and sent to Loki
- **Label**: Container must have `logging: "alloy"` label (already configured)

### Metrics (via Prometheus + Redis Exporter)

- **Redis metrics**: Redis Exporter collects Redis performance metrics
- **Application metrics**: Can be extended with Prometheus client for custom metrics

## API Endpoints

### Health & Readiness

- `GET /health` - Basic health check (always returns 200)
- `GET /ready` - Readiness check (checks Redis connection)

### Application Endpoints

- `GET /` - Welcome message with endpoint list
- `GET /api/hello?name=World` - Simple greeting with custom span
- `POST /api/counter` - Increment a Redis counter (demonstrates Redis tracing)
  - Body: `{ "key": "myCounter" }` (optional, defaults to "default")
- `GET /api/slow?delay=1000` - Simulate slow operation (demonstrates trace timing)
- `GET /api/error` - Deliberately throw an error (demonstrates error tracking)

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Node environment | `production` |
| `PORT` | HTTP server port | `8080` |
| `LOG_LEVEL` | Logging level (trace, debug, info, warn, error) | `info` |
| `OTEL_ENDPOINT` | OpenTelemetry collector endpoint | `tempo:4317` |

## Running Locally

### With Docker Compose (recommended)

```bash
cd docker
make start              # Start observability stack + example app
make logs               # View all service logs
make dev                # Start with live reload (watch mode)
```

### Without Docker (for development)

```bash
cd example

# Install dependencies
npm install

# Start Redis (required)
docker run -d -p 6379:6379 redis:7.4-alpine

# Run the application
npm start

# Or with live reload
npm run dev
```

Access the application at http://localhost:8080

## Testing the Observability Stack

### 1. Generate Some Traffic

```bash
# Basic hello endpoint
curl http://localhost:8080/api/hello?name=Alice

# Increment a counter (creates Redis traces)
curl -X POST http://localhost:8080/api/counter \
  -H "Content-Type: application/json" \
  -d '{"key": "test"}'

# Simulate slow operation
curl http://localhost:8080/api/slow?delay=2000

# Generate an error
curl http://localhost:8080/api/error
```

### 2. View Logs in Grafana

1. Open Grafana: http://localhost:3000 (admin/admin)
2. Go to **Explore** → Select **Loki** datasource
3. Query: `{service="app"}` to see all application logs
4. Filter by level: `{service="app"} | json | level="error"`

### 3. View Traces in Grafana

1. In Grafana **Explore** → Select **Tempo** datasource
2. Search for traces by service: `service.name="example-app"`
3. Click on any trace to see the full distributed trace
4. Notice Redis operations are automatically traced

### 4. View Metrics in Grafana

1. In Grafana **Explore** → Select **Prometheus** datasource
2. Query Redis metrics: `redis_connected_clients`
3. Or view Redis commands: `rate(redis_commands_total[1m])`

### 5. Explore Log-Trace Correlation

1. In Loki, find a log entry and click the **Tempo** button
2. It will jump to the corresponding trace in Tempo
3. From a trace span, click to view related logs

## Adding Custom Tracing

```javascript
const { trace } = require('@opentelemetry/api');

app.get('/api/custom', (req, res) => {
  const tracer = trace.getTracer('example-app');
  const span = tracer.startSpan('custom-operation');

  // Add custom attributes
  span.setAttributes({
    'user.id': '123',
    'operation.type': 'custom',
  });

  // Your logic here

  // Record exceptions if needed
  try {
    // risky operation
  } catch (error) {
    span.recordException(error);
  }

  span.end();
  res.json({ success: true });
});
```

## Adding Custom Logging

```javascript
app.get('/api/custom', (req, res) => {
  // Request logger is available on req.log
  req.log.info({ userId: 123 }, 'Processing custom request');

  // Or use the root logger
  logger.warn({ threshold: 100 }, 'Threshold exceeded');

  res.json({ success: true });
});
```

## Production Considerations

This is an **example application** for local development. For production:

- Add authentication and authorization
- Implement rate limiting
- Add input validation and sanitization
- Use connection pooling for Redis
- Configure proper error handling
- Add custom business metrics
- Implement circuit breakers for external dependencies
- Use secrets management for credentials
- Add comprehensive unit and integration tests
- Configure resource limits
- Implement proper CORS policies

## Troubleshooting

### Application won't start

```bash
# Check logs
docker logs app

# Check if Redis is running
docker ps | grep redis
```

### Traces not appearing in Tempo

1. Check OpenTelemetry initialization logs: `docker logs app | grep OpenTelemetry`
2. Verify Tempo is running: `docker ps | grep tempo`
3. Check network connectivity: `docker exec app ping tempo`

### Logs not appearing in Loki

1. Check container has correct label: `docker inspect app | grep logging`
2. Verify Alloy is running: `docker ps | grep alloy`
3. Check Alloy UI: http://localhost:12345

## Learn More

- [OpenTelemetry Node.js Documentation](https://opentelemetry.io/docs/instrumentation/js/)
- [Express.js Documentation](https://expressjs.com/)
- [Pino Logger Documentation](https://getpino.io/)
- [Grafana Tempo Documentation](https://grafana.com/docs/tempo/latest/)
- [Grafana Loki Documentation](https://grafana.com/docs/loki/latest/)
