# Alloy Configuration

This directory contains the configuration for Grafana Alloy, the modern observability agent that replaced Promtail for log collection.

## What is Alloy?

Grafana Alloy is the next-generation observability agent from Grafana Labs. It replaces Promtail (which is in maintenance mode) and provides:

- More flexible pipeline-based configuration
- Better performance and resource efficiency
- Support for metrics, logs, and traces in a single agent
- Active development and modern features
- Built-in UI for debugging and monitoring (port 12345)

## Migration from Promtail

This project was migrated from Promtail to Alloy:

- **Labels updated**: Containers now use `logging: "alloy"` labels for clarity
- **Same functionality**: Alloy performs identical log collection to what Promtail did
- **Configuration format**: Changed from YAML to Alloy's HCL-like syntax (more powerful)
- **Added UI**: Alloy provides a web UI at http://localhost:12345 for monitoring and debugging

## Configuration Overview

The `config.alloy` file defines a pipeline for collecting Docker logs:

1. **discovery.docker** - Discovers running Docker containers via the Docker socket
2. **discovery.relabel** - Filters containers by label and extracts metadata
   - Only scrapes containers with `logging: "alloy"` label
   - Extracts job name from `service` label
   - Captures container name and ID
3. **loki.source.docker** - Reads logs from filtered containers
4. **loki.write** - Forwards logs to Loki at http://loki:3100

## Accessing the Alloy UI

Alloy provides a built-in web UI for monitoring the pipeline:

```bash
# Open the Alloy UI
open http://localhost:12345
```

The UI shows:
- Component graph and status
- Active targets being scraped
- Pipeline metrics and throughput
- Configuration validation

## Modifying the Configuration

If you need to change the log collection behavior:

1. Edit `config.alloy` with your changes
2. Restart the Alloy container:
   ```bash
   docker compose -f docker/observability.yml restart alloy
   ```
3. Check the Alloy logs for any errors:
   ```bash
   docker compose -f docker/observability.yml logs alloy
   ```
4. Verify in the Alloy UI that your changes are working

## Common Modifications

### Scraping Additional Containers

To scrape containers without the `logging: "alloy"` label, modify the filter rule:

```alloy
// Remove or modify this rule in discovery.relabel
rule {
  source_labels = ["__meta_docker_container_label_logging"]
  regex = "alloy"
  action = "keep"
}
```

### Adding Custom Labels

To extract additional labels from containers:

```alloy
// Add new relabeling rules
rule {
  source_labels = ["__meta_docker_container_label_your_label"]
  target_label = "your_label"
}
```

### Changing the Loki Endpoint

To send logs to a different Loki instance:

```alloy
loki.write "endpoint" {
  endpoint {
    url = "http://your-loki-host:3100/loki/api/v1/push"
  }
}
```

## Troubleshooting

### Logs not appearing in Loki

1. Check Alloy is running: `docker ps | grep alloy`
2. Check Alloy logs: `docker compose -f docker/observability.yml logs alloy`
3. Verify containers have the correct label: `docker inspect <container> | grep logging`
4. Check the Alloy UI: http://localhost:12345

### Configuration errors

If Alloy fails to start, check the logs for syntax errors:

```bash
docker compose -f docker/observability.yml logs alloy
```

Common issues:
- Missing quotes around URLs
- Incorrect component references
- Invalid label selectors

## Resources

- [Alloy Documentation](https://grafana.com/docs/alloy/latest/)
- [Alloy Configuration Reference](https://grafana.com/docs/alloy/latest/reference/)
- [Migrating from Promtail](https://grafana.com/docs/alloy/latest/tasks/migrate/from-promtail/)
