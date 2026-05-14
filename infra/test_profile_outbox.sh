#!/bin/bash

set -e

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}"
echo "==========================================="
echo " PROFILE SERVICE CDC PIPELINE TEST "
echo "==========================================="
echo -e "${NC}"

PASS=true

TEST_EMAIL="profile_test_$(date +%s)@example.com"

echo
echo "1. Checking profile-service container..."

if docker ps --format '{{.Names}}' | grep -q "^profile-service$"; then
  echo -e "${GREEN}[OK]${NC} profile-service running"
else
  echo -e "${RED}[FAIL]${NC} profile-service not running"
  PASS=false
fi

echo
echo "2. Checking Debezium connector..."

CONNECTOR_STATUS=$(curl -s \
  http://localhost:8083/connectors/postgres-connector/status || true)

if echo "$CONNECTOR_STATUS" | grep -q '"state":"RUNNING"'; then
  echo -e "${GREEN}[OK]${NC} Debezium connector running"
else
  echo -e "${RED}[FAIL]${NC} Debezium connector not running"
  PASS=false
fi

echo
echo "3. Inserting test user into PostgreSQL..."

docker exec postgres psql \
  -U postgres \
  -d jp-backend \
  -c "INSERT INTO users(email) VALUES ('$TEST_EMAIL');" \
  > /dev/null

echo -e "${GREEN}[OK]${NC} Test user inserted"

echo
echo "4. Waiting for CDC propagation..."

sleep 8

echo
echo "5. Checking MongoDB profile creation..."

MONGO_RESULT=$(docker exec mongodb mongosh \
  --quiet \
  "mongodb://root:root@localhost:27017/mydb?authSource=admin" \
  --eval "
    db.profiles.findOne(
      { email: '$TEST_EMAIL' }
    )
  ")

if echo "$MONGO_RESULT" | grep -q "$TEST_EMAIL"; then
  echo -e "${GREEN}[OK]${NC} MongoDB profile created"
else
  echo -e "${RED}[FAIL]${NC} MongoDB profile NOT created"
  PASS=false
fi

echo
echo "6. Checking profile-service logs..."

LOGS=$(docker logs profile-service 2>&1 | tail -n 20)

if echo "$LOGS" | grep -q "$TEST_EMAIL"; then
  echo -e "${GREEN}[OK]${NC} Consumer processed CDC event"
else
  echo -e "${YELLOW}[WARN]${NC} Email not found in recent logs"
fi

echo
echo "==========================================="

if [ "$PASS" = true ]; then
  echo -e "${GREEN}PROFILE CDC PIPELINE: SUCCESS${NC}"
else
  echo -e "${RED}PROFILE CDC PIPELINE: FAILURE${NC}"
fi

echo "==========================================="