#!/bin/bash
# Seed demo data for PrahariFlow
# Usage: ./scripts/seed_demo.sh

set -e

echo "Seeding demo data..."
cd "$(dirname "$0")/.."

if [ -f "server/package.json" ]; then
    # Check if node_modules exists, if not install dependencies
    if [ ! -d "server/node_modules" ]; then
        echo "Installing server dependencies..."
        cd server && npm install && cd ..
    fi
    npm run seed --prefix server
else
    echo "Error: server directory not found"
    exit 1
fi

echo "Demo data seeded successfully!"
echo ""
echo "Demo credentials:"
echo "  Citizen: test1@gmail.com / Test1@07s"
echo "  Police: testofficer@gmail.com / Testofficer1@07s"
echo "  Admin: Admin@gmail.com / Admin@07s"