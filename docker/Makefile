.PHONY: start stop status logs dev build

DOCKER := docker compose -f observability.yml -f example.yml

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