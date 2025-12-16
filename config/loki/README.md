# Loki Configuration

This directory contains configuration for Grafana Loki, the log aggregation system.

## What is Loki?

Loki is a horizontally-scalable, highly-available log aggregation system inspired by Prometheus. Unlike other logging systems, it doesn't index the contents of logs but rather labels for each log stream, making it cost-effective and performant.

## Files

- **`config.yaml`** - Loki server configuration

## Configuration Overview

The `config.yaml` file configures Loki for local development with minimal resource usage:

### Server Settings
- **Port**: 3100
- **Authentication**: Disabled (for development convenience)

### Storage
- **Backend**: Filesystem (local disk)
- **Chunks**: `/loki/chunks`
- **Index**: `/loki/index`
- **Rules**: `/loki/rules`

### Schema
- **Schema version**: v13 (TSDB-based)
- **Index period**: 24 hours
- **Store**: TSDB (Time Series Database)

### Deployment Mode
- **Replication factor**: 1 (single instance)
- **Key-value store**: In-memory

## How Logs Flow Into Loki

1. **Alloy** scrapes container logs via Docker socket
2. **Alloy** adds labels (job, container, service) to log streams
3. **Alloy** pushes logs to Loki at http://loki:3100/loki/api/v1/push
4. **Loki** indexes the labels and stores the log content
5. **Grafana** queries Loki to display logs

## Accessing Loki

Loki provides an HTTP API for querying logs:

```bash
# Query recent logs (requires LogQL)
curl -G -s "http://localhost:3100/loki/api/v1/query" \
  --data-urlencode 'query={job="redis"}' \
  | jq

# Get label values
curl -s "http://localhost:3100/loki/api/v1/label/job/values" | jq
```

**Preferred method**: Use Grafana's Explore view at http://localhost:3000

## Common Configuration Changes

### Increase Log Retention

By default, logs are retained for a very short time in this dev setup. To extend retention, add to `config.yaml`:

```yaml
limits_config:
  retention_period: 168h  # 7 days
```

Then add a compactor section:

```yaml
compactor:
  working_directory: /loki/compactor
  shared_store: filesystem
  retention_enabled: true
  retention_delete_delay: 2h
  retention_delete_worker_count: 150
```

### Adjust Ingestion Limits

To handle higher log volumes:

```yaml
limits_config:
  ingestion_rate_mb: 16
  ingestion_burst_size_mb: 32
  per_stream_rate_limit: 8MB
  per_stream_rate_limit_burst: 16MB
```

### Enable Multi-Tenancy

For separating logs by team or application:

```yaml
auth_enabled: true

# Then use X-Scope-OrgID header when pushing logs
```

## Storage Paths

Loki stores data in the container at:
- `/loki/chunks` - Actual log content
- `/loki/index` - Label indexes
- `/loki/rules` - Alerting/recording rules

These paths are typically mounted to Docker volumes to persist data.

## Querying Logs (LogQL)

LogQL is Loki's query language. Common patterns:

```logql
# All logs for a service
{service="redis"}

# Logs containing error
{job="app"} |= "error"

# Logs with regex match
{container="app"} |~ "status=[45]\\d{2}"

# Rate of log lines
rate({job="app"}[5m])
```

## Modifying Configuration

After editing `config.yaml`:

```bash
# Restart Loki
docker compose -f docker/observability.yml restart loki

# Check for errors
docker compose -f docker/observability.yml logs loki

# Verify Loki is ready
curl http://localhost:3100/ready
```

## Troubleshooting

### Logs Not Appearing

1. Check Alloy is pushing logs: `docker compose -f docker/observability.yml logs alloy`
2. Check Loki is receiving logs: `docker compose -f docker/observability.yml logs loki`
3. Verify Loki is ready: `curl http://localhost:3100/ready`
4. Query Loki directly: `curl -G "http://localhost:3100/loki/api/v1/label/job/values"`

### Configuration Errors

```bash
# View Loki logs for YAML parsing errors
docker compose -f docker/observability.yml logs loki | grep -i error

# Common issues:
# - YAML indentation (use spaces, not tabs)
# - Invalid paths (must be absolute)
# - Incompatible schema versions
```

### High Memory Usage

Loki can consume memory with high log volumes. To reduce:

```yaml
limits_config:
  max_streams_per_user: 10000
  max_entries_limit_per_query: 5000

ingester:
  chunk_target_size: 1048576  # 1MB
  max_chunk_age: 1h
```

## Development Workspace Notes

This configuration is for **local development only**:

- Filesystem storage (not scalable)
- No authentication
- Single instance (no HA)
- Short retention (no compaction)
- Small ingestion limits

**For production**, you need:
- Object storage backend (S3, GCS, Azure Blob)
- Authentication enabled
- Multi-instance deployment with read/write separation
- Proper retention policies with compaction
- Higher ingestion limits
- Monitoring and alerting

## Resources

- [Loki Documentation](https://grafana.com/docs/loki/latest/)
- [LogQL Query Language](https://grafana.com/docs/loki/latest/query/)
- [Configuration Reference](https://grafana.com/docs/loki/latest/configuration/)
- [Best Practices](https://grafana.com/docs/loki/latest/best-practices/)
