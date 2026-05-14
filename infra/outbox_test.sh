#!/bin/bash

set -e

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}=============================="
echo " OUTBOX / CDC SYSTEM TEST "
echo -e "==============================${NC}"

PASS=true

check_container() {
  local name=$1

  if docker ps --format '{{.Names}}' | grep -q "^${name}$"; then
    echo -e "${GREEN}[OK]${NC} Container '${name}' is running"
  else
    echo -e "${RED}[FAIL]${NC} Container '${name}' is NOT running"
    PASS=false
  fi
}

echo
echo "Checking containers..."

check_container postgres
check_container kafka
check_container debezium
check_container mongodb
check_container redis
check_container rabbitmq
check_container prometheus
check_container grafana

echo
echo "Checking Debezium connector..."

if ! curl -s http://localhost:8083/connectors | grep -q "postgres-connector"; then
  echo "[INFO] Recreating Debezium connector..."

  curl -s -X POST \
    http://localhost:8083/connectors \
    -H "Content-Type: application/json" \
    -d @connector.json > /dev/null

  sleep 5
fi

CONNECTOR_STATUS=$(curl -s http://localhost:8083/connectors/postgres-connector/status || true)

if echo "$CONNECTOR_STATUS" | grep -q '"state":"RUNNING"'; then
  echo -e "${GREEN}[OK]${NC} Debezium connector is RUNNING"
else
  echo -e "${RED}[FAIL]${NC} Debezium connector is NOT running"
  echo "$CONNECTOR_STATUS"
  PASS=false
fi


echo
echo "Checking PostgreSQL connection..."

if docker exec postgres pg_isready -U postgres > /dev/null 2>&1; then
  echo -e "${GREEN}[OK]${NC} PostgreSQL is accepting connections"
else
  echo -e "${RED}[FAIL]${NC} PostgreSQL connection failed"
  PASS=false
fi

echo
echo "Checking Kafka topics..."

TOPICS=$(docker exec kafka sh -c \
  "/opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list")

echo "$TOPICS"

if echo "$TOPICS" | grep -q "jpbackend.public.users"; then
  echo -e "${GREEN}[OK]${NC} CDC topic exists"
else
  echo -e "${RED}[FAIL]${NC} CDC topic missing"
  PASS=false
fi

echo
echo "Performing CDC insert test..."

TEST_EMAIL="test_$(date +%s)@example.com"

docker exec postgres psql -U postgres -d jp-backend -c \
"INSERT INTO users(email) VALUES ('$TEST_EMAIL');" \
> /dev/null

sleep 5

CDC_OUTPUT=$(timeout 10 docker exec kafka sh -c \
"/opt/kafka/bin/kafka-console-consumer.sh \
--bootstrap-server localhost:9092 \
--topic jpbackend.public.users \
--from-beginning \
--max-messages 20" 2>/dev/null || true)

if echo "$CDC_OUTPUT" | grep -q "$TEST_EMAIL"; then
  echo -e "${GREEN}[OK]${NC} CDC pipeline working"
else
  echo -e "${RED}[FAIL]${NC} CDC event not detected"
  PASS=false
fi

echo
echo "Checking Prometheus..."

if curl -s http://localhost:55000/-/healthy | grep -q "Prometheus"; then
  echo -e "${GREEN}[OK]${NC} Prometheus healthy"
else
  echo -e "${RED}[FAIL]${NC} Prometheus unhealthy"
  PASS=false
fi

echo
echo "Checking Grafana..."

if curl -s http://localhost:54999/api/health | grep -q "ok"; then
  echo -e "${GREEN}[OK]${NC} Grafana healthy"
else
  echo -e "${RED}[FAIL]${NC} Grafana unhealthy"
  PASS=false
fi

echo
echo "======================================"

if [ "$PASS" = true ]; then
  echo -e "${GREEN}SYSTEM STATUS: ALL CHECKS PASSED${NC}"
else
  echo -e "${RED}SYSTEM STATUS: FAILURES DETECTED${NC}"
fi

echo "======================================"