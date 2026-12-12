#!/usr/bin/env bash
set -euo pipefail

# Search active B2B SaaS & AI startup podcasts with verified host emails
: "${APIFY_TOKEN:?Set APIFY_TOKEN before running this script}"

node "$(dirname "$0")/../bin/cli.mjs" \
  --search "B2B SaaS,AI startup" \
  --country us \
  --only-with-email \
  --only-accepts-guests \
  --max-items 10
