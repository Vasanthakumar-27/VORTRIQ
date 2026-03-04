# VORTRIQ Python Sandbox Docker Image Build Script (Windows PowerShell)

Write-Host "================================"
Write-Host "VORTRIQ Docker Sandbox Builder"
Write-Host "================================"
Write-Host ""

# Check if Docker is installed
try {
    $dockerVersion = docker --version
    Write-Host "✓ Docker found: $dockerVersion"
} catch {
    Write-Host "❌ Docker is not installed or not in PATH"
    Write-Host "Please install Docker Desktop and ensure it's running"
    exit 1
}

# Build the image
Write-Host ""
Write-Host "Building Docker image 'vortriq-python-sandbox:latest'..."
Write-Host ""

docker build -t vortriq-python-sandbox:latest .

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✓ Docker image built successfully!"
    Write-Host ""
    Write-Host "📝 Image Information:"
    docker images vortriq-python-sandbox
    Write-Host ""
    Write-Host "✓ Image is ready for code execution"
} else {
    Write-Host ""
    Write-Host "❌ Failed to build Docker image"
    Write-Host "Make sure Docker Desktop is running"
    exit 1
}
