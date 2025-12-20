.PHONY: start stop status logs dev build dapr-start dapr-stop dapr-status dapr-logs dapr-example-start dapr-example-stop dapr-example-logs

DOCKER := docker compose -f observability.yml -f example.yml
DAPR := docker compose -f observability.yml -f dapr.yml
DAPR_EXAMPLE := docker compose -f observability.yml -f dapr.yml -f dapr-example.yml

start:
	$(DOCKER) up -d

stop:
	$(DOCKER) down

status:
	$(DOCKER) ps

logs:
	$(DOCKER) logs -f

build:
	$(DOCKER) build

dev:
	$(DOCKER) up --build --watch

# Dapr infrastructure commands
dapr-start:
	$(DAPR) up -d

dapr-stop:
	$(DAPR) down

dapr-status:
	$(DAPR) ps

dapr-logs:
	$(DAPR) logs -f

# Dapr example application commands
dapr-example-start:
	$(DAPR_EXAMPLE) up -d --build

dapr-example-stop:
	$(DAPR_EXAMPLE) down

dapr-example-logs:
	$(DAPR_EXAMPLE) logs -f