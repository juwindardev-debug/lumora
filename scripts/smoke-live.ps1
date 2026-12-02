# Live smoke test for a deployed Lumora site.
#
#   powershell -NoProfile -File scripts/smoke-live.ps1 -BaseUrl "https://lumora-xxxx.netlify.app"
#
# Checks public pages, security headers, the search API, and authenticated
# flows (buyer / vendor / admin) using the seeded demo accounts.
param(
    [Parameter(Mandatory = $true)][string]$BaseUrl,
    [string]$BuyerEmail = "buyer@lumora.test",
    [string]$VendorEmail = "vendor.atelier@lumora.test",
    [string]$AdminEmail = "admin@lumora.test",
    [string]$Password = "Password123!"
)
$ErrorActionPreference = "Stop"
$base = $BaseUrl.TrimEnd("/")

function Status($sess, $path) {
    try {
        $r = if ($sess) { Invoke-WebRequest -Uri "$base$path" -WebSession $sess -MaximumRedirection 0 -UseBasicParsing -TimeoutSec 30 }
        else { Invoke-WebRequest -Uri "$base$path" -MaximumRedirection 0 -UseBasicParsing -TimeoutSec 30 }
        return [int]$r.StatusCode
    } catch { $resp = $_.Exception.Response; if ($resp) { return [int]$resp.StatusCode } else { return "ERR:$($_.Exception.Message)" } }
}
function Login($email, $password, $cb) {
    $s = New-Object Microsoft.PowerShell.Commands.WebRequestSession
    $c = (Invoke-WebRequest -Uri "$base/api/auth/csrf" -WebSession $s -UseBasicParsing -TimeoutSec 30).Content | ConvertFrom-Json
    $null = Invoke-WebRequest -Uri "$base/api/auth/callback/credentials" -Method Post -Body @{ csrfToken = $c.csrfToken; email = $email; password = $password; callbackUrl = $cb } -WebSession $s -UseBasicParsing -ContentType "application/x-www-form-urlencoded" -TimeoutSec 30
    return $s
}

$fail = 0
function Check($label, $cond) { if ($cond) { Write-Host ("  OK   " + $label) -ForegroundColor Green } else { Write-Host ("  FAIL " + $label) -ForegroundColor Red; $script:fail++ } }

Write-Host "== Public pages ==" -ForegroundColor Cyan
Check "/ (200)" ((Status $null "/") -eq 200)
Check "/shop (200)" ((Status $null "/shop") -eq 200)
Check "/login (200)" ((Status $null "/login") -eq 200)
Check "/admin anon (307)" ((Status $null "/admin") -eq 307)

Write-Host "== Security headers ==" -ForegroundColor Cyan
$h = (Invoke-WebRequest -Uri "$base/" -UseBasicParsing -TimeoutSec 30).Headers
Check "CSP present" ([bool]$h["Content-Security-Policy"])
Check "X-Frame-Options DENY" ($h["X-Frame-Options"] -eq "DENY")

Write-Host "== Search API ==" -ForegroundColor Cyan
$sr = (Invoke-WebRequest -Uri "$base/api/products/search?q=kalung" -UseBasicParsing -TimeoutSec 30).Content | ConvertFrom-Json
Check "search returns >=1" ($sr.items.Count -ge 1)

Write-Host "== Auth flows ==" -ForegroundColor Cyan
$buyer = Login $BuyerEmail $Password "/account/orders"
Check "buyer /account/orders (200)" ((Status $buyer "/account/orders") -eq 200)
$vendor = Login $VendorEmail $Password "/vendor"
Check "vendor /vendor (200)" ((Status $vendor "/vendor") -eq 200)
$admin = Login $AdminEmail $Password "/admin"
Check "admin /admin (200)" ((Status $admin "/admin") -eq 200)

Write-Host ""
if ($fail -eq 0) { Write-Host "SMOKE PASSED" -ForegroundColor Green; exit 0 }
else { Write-Host "SMOKE FAILED ($fail)" -ForegroundColor Red; exit 1 }
