.PHONY: start stop status logs dev

start:
	docker compose -f observability.yml -f example.yml up -d

stop:
	docker compose -f observability.yml -f example.yml down

status:
	docker compose -f observability.yml -f example.yml ps

logs:
	docker compose -f observability.yml -f example.yml logs -f

dev:
	docker compose -f observability.yml -f example.yml up --build --watch