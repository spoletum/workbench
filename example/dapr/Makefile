.PHONY: start stop logs build

DOCKER := docker compose -f ../../docker/observability.yml -f ../../docker/dapr.yml -f ../../docker/dapr-example.yml

start:
	$(DOCKER) up -d --build

stop:
	$(DOCKER) down

logs:
	$(DOCKER) logs -f

build:
	$(DOCKER) build --no-cache

ps:
	$(DOCKER) ps
