!#/bin/bash

docker compose up -d

# Check if all services are running
services=("postgres" "redis" "mongodb" "rabbitmq" "grafana" "prometheus")
for service in "${services[@]}"; do
  if ! docker compose ps | grep -q "$service"; then
    echo "Error: $service is not running."
    exit 1
  fi
done

bun test tests/infra.compose.test.ts