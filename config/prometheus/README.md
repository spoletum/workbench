# Prometheus Configuration

This directory contains configuration for Prometheus, the metrics collection and monitoring system.

## What is Prometheus?

Prometheus is an open-source monitoring and alerting toolkit designed for reliability and scalability. It collects metrics from instrumented services via HTTP pull model and stores them as time-series data.

## Files

- **`prometheus.yml`** - Scrape configuration and global settings

## Configuration Overview

The `prometheus.yml` file defines metrics collection jobs and global settings:

### Global Settings
- **Scrape interval**: 15 seconds
- **Evaluation interval**: 15 seconds (for alerting rules)
- **External labels**: `cluster=dev`, `environment=development`

### Scrape Jobs

#### Redis Exporter
- **Target**: `redis-exporter:9121`
- **Metrics**: Redis performance metrics (memory, connections, keys, etc.)
- **Labels**: `service=redis`, `instance=redis-dev`

#### Prometheus Self-Monitoring
- **Target**: `localhost:9090`
- **Metrics**: Prometheus internal metrics
- **Labels**: `service=prometheus`

## Accessing Prometheus

Once the observability stack is running:

```bash
# Open Prometheus UI
open http://localhost:9090

# Query metrics via API
curl -s "http://localhost:9090/api/v1/query?query=up" | jq

# Get all available metrics
curl -s "http://localhost:9090/api/v1/label/__name__/values" | jq
```

## Adding New Scrape Targets

To scrape metrics from additional services, add a new job to `prometheus.yml`:

```yaml
scrape_configs:
  - job_name: 'my-service'
    static_configs:
      - targets: ['service-name:port']
        labels:
          service: 'my-service'
          instance: 'my-service-dev'
```

Then restart Prometheus:

```bash
docker compose -f docker/observability.yml restart prometheus
```

## Common Scrape Configurations

### Scraping Application Metrics

If your application exposes Prometheus metrics on `/metrics`:

```yaml
- job_name: 'app'
  static_configs:
    - targets: ['app:8080']
  metrics_path: /metrics  # Default, can be changed
```

### Scraping Multiple Instances

```yaml
- job_name: 'workers'
  static_configs:
    - targets:
        - 'worker-1:8080'
        - 'worker-2:8080'
        - 'worker-3:8080'
      labels:
        env: 'development'
```

### Adding Custom Labels

```yaml
- job_name: 'database'
  static_configs:
    - targets: ['postgres-exporter:9187']
      labels:
        database: 'postgres'
        version: '14'
        role: 'primary'
```

### Changing Scrape Interval

```yaml
- job_name: 'high-frequency'
  scrape_interval: 5s  # Override global interval
  static_configs:
    - targets: ['service:9090']
```

## Common PromQL Queries

PromQL is Prometheus's query language:

```promql
# Check service health
up{job="redis"}

# CPU usage percentage
rate(process_cpu_seconds_total[5m]) * 100

# Memory usage
process_resident_memory_bytes / 1024 / 1024

# Request rate
rate(http_requests_total[5m])

# 95th percentile latency
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
```

## Metric Types

Prometheus supports four metric types:

1. **Counter**: Cumulative value that only increases (e.g., total requests)
2. **Gauge**: Value that can go up or down (e.g., memory usage)
3. **Histogram**: Distribution of values (e.g., request duration)
4. **Summary**: Similar to histogram but calculated on client side

## Integrating with Tempo (Exemplars)

To link metrics to traces, your application should emit exemplars:

```yaml
# In scrape config
- job_name: 'app'
  static_configs:
    - targets: ['app:8080']
  # Exemplars are automatically scraped if the target supports them
```

Your application needs to attach trace IDs to metric observations. See Tempo README for details.

## Modifying Configuration

After editing `prometheus.yml`:

```bash
# Restart Prometheus
docker compose -f docker/observability.yml restart prometheus

# Check for errors
docker compose -f docker/observability.yml logs prometheus

# Verify config is valid
docker exec prometheus promtool check config /etc/prometheus/prometheus.yml
```

## Troubleshooting

### Targets Not Being Scraped

1. Check target status in Prometheus UI: http://localhost:9090/targets
2. Verify target is reachable: `docker exec prometheus wget -O- http://target:port/metrics`
3. Check Prometheus logs: `docker compose -f docker/observability.yml logs prometheus`

### Metrics Not Appearing

1. Verify the scrape job is configured correctly
2. Check the target is exposing metrics: `curl http://target:port/metrics`
3. Ensure the metrics path is correct (default is `/metrics`)
4. Look for scrape errors in Prometheus logs

### High Memory Usage

Prometheus stores all metrics in memory. To reduce usage:

```yaml
# Add storage retention settings in docker-compose.yml
command:
  - '--storage.tsdb.retention.time=6h'  # Keep 6 hours of data
  - '--storage.tsdb.retention.size=1GB' # Or limit by size
```

### Configuration Syntax Errors

```bash
# Validate config before restarting
docker exec prometheus promtool check config /etc/prometheus/prometheus.yml

# Common issues:
# - YAML indentation errors
# - Invalid label names (must match [a-zA-Z_][a-zA-Z0-9_]*)
# - Incorrect target format (must be host:port)
```

## Best Practices

1. **Use meaningful job names**: Match your service names
2. **Add consistent labels**: Makes queries easier (service, environment, instance)
3. **Don't over-scrape**: 15s interval is good for most use cases
4. **Keep cardinality low**: Avoid high-cardinality labels (e.g., user IDs, trace IDs)
5. **Use service discovery**: For dynamic environments (Kubernetes, Consul)

## Development Workspace Notes

This configuration is for **local development only**:

- Static targets (no service discovery)
- Short retention (default 15 days)
- No alerting rules
- Single instance (no HA)
- No remote write/read

**For production**, you need:
- Service discovery (Kubernetes, Consul, EC2, etc.)
- Longer retention or remote storage (Thanos, Cortex, Mimir)
- Alerting rules with Alertmanager
- High availability with multiple Prometheus instances
- Authentication and authorization
- Recording rules for complex queries

## Resources

- [Prometheus Documentation](https://prometheus.io/docs/)
- [PromQL Query Language](https://prometheus.io/docs/prometheus/latest/querying/basics/)
- [Configuration Reference](https://prometheus.io/docs/prometheus/latest/configuration/configuration/)
- [Best Practices](https://prometheus.io/docs/practices/)
- [Exporters and Integrations](https://prometheus.io/docs/instrumenting/exporters/)
