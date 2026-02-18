#!/usr/bin/env bash
# Quick runner — no global install needed
DIR="$(cd "$(dirname "$0")" && pwd)"
exec npx ts-node "$DIR/src/cli.ts" "$@"
