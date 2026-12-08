#!/bin/zsh
# Startet den lokalen Server, wartet bis er antwortet und öffnet dann erst den Browser.
cd "$(dirname "$0")"
PORT=8124
URL="http://localhost:$PORT"

if curl -s -o /dev/null "$URL"; then
  echo "Server läuft bereits auf Port $PORT"
else
  python3 -m http.server $PORT >/dev/null 2>&1 &
  SERVER=$!
  trap 'kill $SERVER 2>/dev/null' EXIT INT TERM
  for i in {1..50}; do
    curl -s -o /dev/null "$URL" && break
    kill -0 $SERVER 2>/dev/null || { echo "Server konnte nicht starten (Port $PORT belegt?)"; exit 1; }
    sleep 0.1
  done
fi

echo "Öffne $URL (Chrome/Edge für Bluetooth) – Beenden mit Strg+C"
open "$URL" 2>/dev/null
[ -n "$SERVER" ] && wait $SERVER
