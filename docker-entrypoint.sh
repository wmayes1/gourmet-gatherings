#!/bin/sh
# Runs as root just long enough to make sure the app can write its data folder,
# then drops to the unprivileged "node" user to run the app.
set -e
mkdir -p /data /data/art/recipes /data/art/guests /data/art/chefs /data/art/themes
if [ "$(stat -c %u /data)" != "1000" ]; then
  echo "Giving the app ownership of /data (first start)…"
  chown -R 1000:1000 /data
fi
exec su-exec node "$@"
