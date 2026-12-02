# Seed a remote (Neon) database from scratch.
#
#   powershell -NoProfile -File scripts/seed-remote.ps1 -DatabaseUrl "postgresql://...neon.tech/lumora?sslmode=require"
#
# Applies Drizzle migrations then runs the seed against the remote DATABASE_URL.
# Lumora's dataset is small (3 vendors, 13 products, 2 orders) so a direct
# cross-region seed is fine here. For larger datasets, seed locally then
# pg_dump/pg_restore instead (see docs/10-deploy-guide.md).
param(
    [Parameter(Mandatory = $true)][string]$DatabaseUrl
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    $env:DATABASE_URL = $DatabaseUrl
    Write-Host "==> migrate (remote)" -ForegroundColor Cyan
    pnpm db:migrate
    if ($LASTEXITCODE -ne 0) { throw "migrate failed" }

    Write-Host "==> seed (remote)" -ForegroundColor Cyan
    pnpm db:seed
    if ($LASTEXITCODE -ne 0) { throw "seed failed" }

    Write-Host "remote seeded." -ForegroundColor Green
} finally {
    Pop-Location
}
