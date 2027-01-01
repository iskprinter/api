#!/usr/bin/env bash

set -euo pipefail

# Compile once up front so that dist/app.js exists before node starts,
# then recompile on change; node --watch restarts when any loaded file in dist/ changes.
rm -rf dist/*
node_modules/.bin/tsc -p tsconfig.build.json
node_modules/.bin/tsc -p tsconfig.build.json --watch --preserveWatchOutput &
node --watch --enable-source-maps dist/app.js &
wait
