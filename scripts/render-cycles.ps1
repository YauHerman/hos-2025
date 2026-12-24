$ErrorActionPreference = 'Stop'

function Find-Blender {
  $cmd = Get-Command blender -ErrorAction SilentlyContinue
  if ($cmd) {
    return $cmd.Source
  }

  $roots = @(
    "$env:ProgramFiles\Blender Foundation",
    "${env:ProgramFiles(x86)}\Blender Foundation",
    "$env:LOCALAPPDATA\Programs\Blender Foundation"
  )

  $candidates = @()
  foreach ($root in $roots) {
    if ($root -and (Test-Path $root)) {
      $candidates += Get-ChildItem -Path $root -Filter "blender.exe" -Recurse -ErrorAction SilentlyContinue
    }
  }

  if ($candidates.Count -gt 0) {
    return ($candidates | Sort-Object FullName -Descending | Select-Object -First 1).FullName
  }

  return $null
}

$blender = Find-Blender
if (-not $blender) {
  Write-Host ""
  Write-Host "Blender is not installed (or not found in Program Files / PATH)." -ForegroundColor Yellow
  Write-Host "Install Blender 4.x with:" -ForegroundColor Cyan
  Write-Host "  winget install BlenderFoundation.Blender" -ForegroundColor White
  Write-Host ""
  Write-Host "After installing, re-run:" -ForegroundColor Cyan
  Write-Host "  npm run render:cycles:draft" -ForegroundColor White
  Write-Host "  npm run render:cycles" -ForegroundColor White
  exit 1
}

$scriptPath = Join-Path $PSScriptRoot "..\blender\render_cycles.py"
Write-Host "Using Blender: $blender" -ForegroundColor Green
& $blender -b --python-exit-code 1 --python $scriptPath -- @args
exit $LASTEXITCODE
