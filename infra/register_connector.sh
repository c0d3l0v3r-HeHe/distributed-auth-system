#!/bin/sh

set -e

echo "Waiting for Debezium..."

until curl -s http://debezium:8083/connectors > /dev/null
do
  echo "Debezium not ready..."
  sleep 3
done

echo "Debezium ready"

while true
do
  if curl -s http://debezium:8083/connectors \
    | grep -q "postgres-connector"
  then
    echo "Connector already exists"
    exit 0
  fi

  echo "Attempting connector registration..."

  RESPONSE=$(curl -s -o /tmp/resp.txt -w "%{http_code}" \
    -X POST \
    http://debezium:8083/connectors \
    -H "Content-Type: application/json" \
    -d @/connector.json)

  cat /tmp/resp.txt

  if [ "$RESPONSE" = "201" ] || [ "$RESPONSE" = "409" ]
  then
    echo
    echo "Connector registered successfully"
    exit 0
  fi

  echo
  echo "Registration failed. Retrying in 5 seconds..."

  sleep 5
done