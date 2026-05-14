#!/bin/sh

set -e

echo "Waiting for Debezium Connect..."

until curl -s http://debezium:8083/connectors > /dev/null
do
  sleep 2
done

echo "Debezium ready"

if curl -s http://debezium:8083/connectors \
  | grep -q "postgres-connector"
then
  echo "Connector already exists"
else
  echo "Registering connector..."

  curl -X POST \
    http://debezium:8083/connectors \
    -H "Content-Type: application/json" \
    -d @/connector.json

  echo
  echo "Connector registered"
fi