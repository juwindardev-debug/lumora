# Lumora quality gates (replica-skill tools, used manually).
# Run from the project root:  powershell -NoProfile -File replica/run-gates.ps1
#
#   1. contrast  - HARD gate. Every text colour must pass WCAG AA. Exit 1 on fail.
#   2. parity    - feature-matrix tracker vs the PRD spec. Prints score; pass
#                  -FailUnder N to gate (e.g. before a milestone release).
#
# imgdiff.py is used ad-hoc during M6/M9 to compare landing screenshots; see
# replica/recon/README for the workflow.

param(
    [double]$FailUnder = 0,
    [switch]$ParityMarkdown
)

$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
$py = "py"

Write-Host "==> [1/2] Contrast gate (WCAG AA)" -ForegroundColor Cyan
& $py "$root\replica\tools\contrast.py" "$root\replica\design\tokens.json"
$contrastExit = $LASTEXITCODE
if ($contrastExit -ne 0) {
    Write-Host "CONTRAST GATE FAILED (exit $contrastExit)" -ForegroundColor Red
} else {
    Write-Host "contrast: OK" -ForegroundColor Green
}

Write-Host "`n==> [2/2] Parity tracker (features vs PRD)" -ForegroundColor Cyan
$parityArgs = @("$root\replica\tools\parity.py", "$root\replica\recon\features.csv")
if ($FailUnder -gt 0) { $parityArgs += @("--fail-under", "$FailUnder") }
if ($ParityMarkdown)  { $parityArgs += "--markdown" }
& $py @parityArgs
$parityExit = $LASTEXITCODE

if ($contrastExit -ne 0) { exit $contrastExit }
if ($FailUnder -gt 0 -and $parityExit -ne 0) { exit $parityExit }
exit 0

