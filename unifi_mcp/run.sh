#!/bin/sh
# Starts the UniFi Network MCP server on loopback, then the relay that connects it to the Worker.
set -e
O=/data/options.json
opt() { jq -r --arg k "$1" '.[$k] // "" | tostring' "$O"; }

export UNIFI_NETWORK_HOST="$(opt unifi_host)"
export UNIFI_NETWORK_USERNAME="$(opt unifi_username)"
export UNIFI_NETWORK_PASSWORD="$(opt unifi_password)"
[ -n "$(opt unifi_api_key)" ] && export UNIFI_NETWORK_API_KEY="$(opt unifi_api_key)"
export UNIFI_NETWORK_SITE="$(opt unifi_site)"
export UNIFI_NETWORK_VERIFY_SSL="$(opt verify_ssl)"
export UNIFI_NETWORK_TOOL_PERMISSION_MODE="$(opt permission_mode)"
export UNIFI_MCP_HTTP_ENABLED=true UNIFI_MCP_HTTP_TRANSPORT=streamable-http UNIFI_MCP_HOST=127.0.0.1 UNIFI_MCP_PORT=3000

export UNIFI_RELAY_URL="$(opt relay_url)"
export UNIFI_RELAY_TOKEN="$(opt relay_token)"
export UNIFI_RELAY_LOCATION_NAME="$(opt location_name)"
export UNIFI_RELAY_SERVERS=http://127.0.0.1:3000

unifi-network-mcp &
MCP=$!
sleep 8
unifi-mcp-relay &
RELAY=$!
# Exit (and let Supervisor restart) if either process stops.
while kill -0 $MCP 2>/dev/null && kill -0 $RELAY 2>/dev/null; do sleep 5; done
echo "a process exited; stopping"; exit 1
