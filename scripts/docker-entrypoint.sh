#!/bin/sh
set -e

# Capture runtime UID/GID from environment variables, defaulting to 1000
PUID=${USER_UID:-1000}
PGID=${USER_GID:-1000}

# Adjust the node user's UID/GID if they differ from the runtime request
# and fix volume ownership only when a remap is needed
changed=0

if [ "$(id -u node)" -ne "$PUID" ]; then
    echo "Updating node UID to $PUID"
    usermod -o -u "$PUID" node
    changed=1
fi

if [ "$(id -g node)" -ne "$PGID" ]; then
    echo "Updating node GID to $PGID"
    groupmod -o -g "$PGID" node
    usermod -g "$PGID" node
    changed=1
fi

if [ "$changed" = "1" ]; then
    chown -R node:node /paperclip
fi

# Seed company packages on first boot
if [ -d "/paperclip/seed-packages" ] && [ ! -f "/paperclip/instances/default/.seed-complete" ]; then
    if ls /paperclip/seed-packages/*/COMPANY.md >/dev/null 2>&1; then
        echo "[entrypoint] First boot detected — running company seed..."
        gosu node sh /usr/local/bin/seed-companies.sh
    fi
fi

exec gosu node "$@"
