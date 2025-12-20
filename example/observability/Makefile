.PHONY: start stop logs build

DOCKER := docker compose -f ../../docker/observability.yml -f ../../docker/example.yml

start:
	$(DOCKER) up -d

stop:
	$(DOCKER) down

logs:
	$(DOCKER) logs -f app

build:
	$(DOCKER) build app
