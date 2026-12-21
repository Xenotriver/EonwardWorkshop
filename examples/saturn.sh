#!/bin/sh
set -eu
base=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
app=${WORKSHOP_BIN:-"$base/Workshop"}
home=${1:-"$base/Workspace"}
if [ ! -f "$home/project.json" ]; then
    if [ -f "$home/project.json.bak" ]; then
        echo 'Restore existing project before continuing.' >&2
        exit 2
    fi
    "$app" init --workspace "$home" >/dev/null
fi
exec "$app" saturn --file "$base/saturn.json" --workspace "$home"
