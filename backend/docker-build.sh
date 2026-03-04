#!/bin/bash
# VORTRIQ Python Sandbox Docker Image Build Script

set -e

echo "================================"
echo "VORTRIQ Docker Sandbox Builder"
echo "================================"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed or not in PATH"
    echo "Please install Docker Desktop and ensure it's running"
    exit 1
fi

echo "✓ Docker found: $(docker --version)"

# Build the image
echo ""
echo "Building Docker image 'vortriq-python-sandbox:latest'..."
docker build -t vortriq-python-sandbox:latest .

if [ $? -eq 0 ]; then
    echo "✓ Docker image built successfully!"
    echo ""
    echo "📝 Image Information:"
    docker images vortriq-python-sandbox
    echo ""
    echo "✓ Image is ready for code execution"
else
    echo "❌ Failed to build Docker image"
    exit 1
fi
