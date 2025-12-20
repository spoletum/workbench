# Documentation Assets

## Tempo Trace Example

The `tempo-trace-example.png` screenshot shows an example of a distributed trace in Grafana Tempo for the Dapr microservices example.

### What the trace shows:

- **Total duration**: ~128ms for the complete request
- **service-a**: Initial HTTP GET request to `/api/call-service-b`
  - Middleware processing (query, expressInit, result, jsonParser)
  - Request handler span
  - **Dapr SDK invocation**: `call-service-b` span showing the service-to-service call

- **service-b**: Processing the invoked request
  - `CallLocal/service-b/api/process` span from Dapr sidecar
  - POST to `/api/process` endpoint
  - Middleware processing
  - Business logic execution

### Key observations:

1. **Automatic trace propagation**: Dapr sidecars automatically propagate trace context
2. **Complete visibility**: Every step from HTTP request to service invocation is traced
3. **Timing breakdown**: Each middleware and handler has its own span with precise timing
4. **Service correlation**: Both services appear in the same trace with proper parent-child relationships

To save the screenshot here, run:
```bash
# Save your screenshot as:
# example/dapr/docs/tempo-trace-example.png
```
