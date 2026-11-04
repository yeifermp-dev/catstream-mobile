#!/bin/sh
# Create the web publish directory for the CI deploy job.
# Usage: sudo deploy/setup-server.sh <runner-user>
set -eu

if [ "$#" -ne 1 ] || [ -z "$1" ]; then
  echo "Usage: sudo deploy/setup-server.sh <runner-user>" >&2
  exit 1
fi

runner_user=$1

case $runner_user in
  -*|*:*)
    echo "Invalid user." >&2
    exit 1
    ;;
esac

if ! id "$runner_user" >/dev/null 2>&1; then
  echo "User does not exist." >&2
  exit 1
fi

if [ "$(id -u)" -ne 0 ]; then
  echo "Run once with sudo: deploy/setup-server.sh <runner-user>" >&2
  exit 1
fi

web_root=/opt/catstream-web
mkdir -p "$web_root"
chown "$runner_user:" "$web_root"
chmod 755 "$web_root"
