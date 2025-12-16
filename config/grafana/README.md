# Grafana Configuration

This directory contains configuration for Grafana, the visualization and dashboarding platform for the observability stack.

## What is Grafana?

Grafana provides a unified interface for visualizing and exploring metrics, logs, and traces. It connects to Loki, Prometheus, and Tempo to provide a complete observability solution.

## Files

- **`datasources.yml`** - Pre-configured datasource definitions

## Datasource Configuration

The `datasources.yml` file defines three pre-configured datasources with automatic correlation:

### Loki (Logs)
- **URL**: http://loki:3100
- **Default datasource**: Yes
- **Features**:
  - Automatic trace ID extraction from logs
  - Links to Tempo traces via `traceID` field

### Tempo (Traces)
- **URL**: http://tempo:3200
- **Features**:
  - Service graph visualization (node graph)
  - Automatic correlation to logs (via job and container labels)
  - Automatic correlation to metrics (via service label)
  - Links back to Loki logs for trace context

### Prometheus (Metrics)
- **URL**: http://prometheus:9090
- **Features**:
  - Exemplar support linking metrics to traces
  - Links to Tempo traces via TraceID exemplars

## Correlation Flow

The datasources are configured for seamless correlation:

1. **Logs → Traces**: Click on a `traceID` in Loki logs to view the full trace in Tempo
2. **Traces → Logs**: Click on a span in Tempo to see related logs in Loki
3. **Traces → Metrics**: View metrics associated with a trace in Prometheus
4. **Metrics → Traces**: Click on exemplars in Prometheus graphs to view traces in Tempo

## Accessing Grafana

Once the observability stack is running:

```bash
# Open Grafana
open http://localhost:3000
```

**Default credentials**: admin/admin (change on first login)

## Adding New Datasources

To add a new datasource, edit `datasources.yml` and restart Grafana:

```bash
docker compose -f docker/observability.yml restart grafana
```

Example datasource entry:

```yaml
- name: MyDataSource
  uid: mydatasource
  type: <datasource-type>
  access: proxy
  url: http://service:port
  jsonData:
    # datasource-specific options
```

## Common Datasource Types

- `loki` - Log aggregation
- `tempo` - Distributed tracing
- `prometheus` - Metrics collection
- `postgres` - PostgreSQL database
- `mysql` - MySQL database
- `elasticsearch` - Elasticsearch

## Modifying Correlation Settings

### Change Trace-to-Log Filters

Edit the Tempo datasource configuration:

```yaml
tracesToLogs:
  datasourceUid: loki
  filterByTraceID: true
  filterBySpanID: false
  tags: ['job', 'container']  # Labels to preserve in log queries
```

### Change Log-to-Trace Extraction

Edit the Loki datasource configuration:

```yaml
derivedFields:
  - datasourceUid: tempo
    matcherRegex: "traceID=(\\w+)"  # Regex to extract trace ID
    name: TraceID
    url: "$${__value.raw}"
```

## Troubleshooting

### Datasources Not Connecting

1. Check that services are running: `docker compose -f docker/observability.yml ps`
2. Verify network connectivity: `docker exec grafana ping loki`
3. Check Grafana logs: `docker compose -f docker/observability.yml logs grafana`
4. Test datasource in Grafana UI: Configuration > Data Sources > Test

### Correlation Not Working

1. Verify your application emits trace IDs in logs (format: `traceID=<id>`)
2. Check that traces include the correlation labels (job, container, service)
3. Verify the regex patterns match your log/trace format

## Development Workspace Notes

This configuration is for **local development only**:

- No authentication between services (trust-based)
- Anonymous access disabled (requires login)
- Short data retention (1h-24h)
- Single instance (no HA)

**For production**, you need:
- TLS for datasource connections
- Secrets management for datasource credentials
- RBAC and team/user permissions
- Long-term data retention policies
- High availability setup

## Resources

- [Grafana Documentation](https://grafana.com/docs/grafana/latest/)
- [Datasource Configuration](https://grafana.com/docs/grafana/latest/administration/provisioning/#datasources)
- [Trace-to-Logs Correlation](https://grafana.com/docs/grafana/latest/datasources/tempo/#trace-to-logs)
