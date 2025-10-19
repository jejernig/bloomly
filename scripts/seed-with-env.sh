#!/bin/bash

# Load environment variables from .env.local
export $(cat .env.local | grep -v '^#' | xargs)

# Run the seed script
npx tsx scripts/seed-test-data.ts
