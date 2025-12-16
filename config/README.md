# Config Directory

This directory contains configuration files for the observability stack and infrastructure services.

## Purpose

All external service configurations are centralized here and mounted into their respective Docker containers via volume mounts defined in `docker-compose.yml`. This approach keeps infrastructure configuration separate from application code while maintaining version control.

**IMPORTANT**: These configurations are designed for the **developer workspace** only. They simulate a production-like observability environment with a minimal footprint suitable for local development. These are **not production-grade** configurations and should not be used in production environments without significant hardening, security enhancements, and operational adjustments.

## Directory Structure

```
config/
├── alloy/           # Alloy observability agent pipeline configuration
├── grafana/         # Grafana datasource configurations
├── loki/            # Loki log aggregation settings
├── prometheus/      # Prometheus metrics scraping configuration
└── tempo/           # Tempo distributed tracing backend settings
```

## Standards and Guidelines

### File Naming
- Use lowercase filenames with hyphens for multi-word names
- Configuration files should use appropriate extensions: `.yml`, `.yaml`, `.json`, `.conf`
- Primary configuration files should be named descriptively: `prometheus.yml`, `config.yaml`, `datasources.yml`

### Configuration Organization
- Each service gets its own subdirectory
- Keep configuration files minimal and well-commented
- Use YAML for new configurations (preferred format for observability stack)
- Include inline comments explaining non-obvious settings

### Adding New Services
When adding a new infrastructure service:

1. Create a subdirectory: `config/<service-name>/`
2. Add configuration files with clear, descriptive names
3. Update `docker-compose.yml` to mount the config as a volume
4. Document any required environment variables or secrets
5. Update this README with the new service directory

### Modifying Existing Configurations

**Before modifying:**
- Read the existing configuration to understand current settings
- Check if the service is running: `docker compose ps`
- Note any dependencies between services (e.g., Prometheus scraping Redis Exporter)

**After modifying:**
- Restart the affected service: `docker compose restart <service-name>`
- Verify the service started correctly: `docker compose logs <service-name>`
- Test the configuration change (e.g., check Grafana dashboards, query Prometheus)

### Common Configuration Patterns

**Service Discovery:**
- Use Docker Compose service names for internal networking (e.g., `tempo:4317`, `redis:6379`)
- The `observability` network connects all services

**Observability Integration:**
- Prometheus scrapes endpoints every 15s (configurable in `prometheus/prometheus.yml`)
- Alloy scrapes containers with `logging: "alloy"` labels
- Tempo receives OTLP traces on port 4317
- Grafana datasources are pre-configured in `grafana/datasources.yml`

**Development Workspace Philosophy:**
- Configurations simulate a production environment with minimal resource overhead
- Services run with relaxed security for ease of local development (e.g., Grafana admin/admin)
- Retention policies are short to conserve disk space
- No authentication/TLS to simplify local testing
- Single-instance deployments (no HA/clustering)

**For production deployment, these configs require:**
- Secrets management (replace hardcoded credentials)
- Extended retention policies for logs/traces/metrics based on compliance needs
- Persistent storage with backup strategies
- Authentication and authorization (RBAC)
- TLS/mTLS for service communication
- High availability and clustering configurations
- Resource limits and auto-scaling policies
- Proper monitoring and alerting rules

## Service Configuration Reference

### Prometheus (`prometheus/prometheus.yml`)
- Scrape interval and evaluation settings
- Job definitions for metrics collection
- Currently scraping: Redis Exporter, Prometheus itself
- Add new scrape targets here when exposing metrics endpoints

### Loki (`loki/config.yaml`)
- Log retention and storage settings
- Ingestion limits and performance tuning
- Schema configuration

### Tempo (`tempo/tempo.yaml`)
- Trace retention and storage
- Distributor and ingester configuration
- OTLP receiver settings

### Alloy (`alloy/config.alloy`)
- Docker log scraping pipeline
- Service discovery and filtering rules
- Label extraction and processing
- Loki push endpoint configuration

### Grafana (`grafana/datasources.yml`)
- Datasource definitions (Loki, Tempo, Prometheus)
- Default dashboard settings
- Trace-to-log correlation configuration

## Best Practices

1. **Version Control**: All configuration changes should be committed to git
2. **Documentation**: Add comments for complex or non-obvious settings
3. **Validation**: Test configuration changes locally before deploying
4. **Security**: Never commit secrets or credentials (use environment variables)
5. **Consistency**: Follow existing patterns when adding new configurations
6. **Minimal Changes**: Only modify what's necessary; avoid over-engineering

## Troubleshooting

If a service fails to start after config changes:

```bash
# Check service logs
docker compose logs <service-name>

# Validate YAML syntax
yamllint config/<service-name>/*.yml

# Restart with fresh config
docker compose down && docker compose up -d
```

Common issues:
- YAML indentation errors (use spaces, not tabs)
- Invalid service names (must match docker-compose.yml)
- Port conflicts (check if ports are already in use)
- Mount path mismatches (verify volume mounts in docker-compose.yml)
