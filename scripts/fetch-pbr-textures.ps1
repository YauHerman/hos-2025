param(
  [ValidateSet('1k', '2k', '4k')]
  [string]$Resolution = '4k',
  [switch]$Force
)

$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$manifestPath = Join-Path $repoRoot 'blender\assets\manifest.json'
$texturesRoot = Join-Path $repoRoot 'blender\assets\textures'

if (-not (Test-Path $manifestPath)) {
  throw "Manifest not found: $manifestPath"
}

New-Item -ItemType Directory -Force -Path $texturesRoot | Out-Null
$manifest = Get-Content -Raw -Path $manifestPath | ConvertFrom-Json

function Pick-MapUrl($filesJson, [string[]]$mapKeys, [string]$res) {
  foreach ($key in $mapKeys) {
    $prop = $filesJson.PSObject.Properties[$key]
    if ($null -eq $prop) { continue }
    $resObj = $prop.Value.PSObject.Properties[$res]
    if ($null -eq $resObj) {
      # Fallback resolution order if exact resolution isn't available
      foreach ($fb in @('4k', '2k', '1k')) {
        $tryRes = $prop.Value.PSObject.Properties[$fb]
        if ($null -ne $tryRes) { $resObj = $tryRes; break }
      }
    }
    if ($null -eq $resObj) { continue }
    foreach ($fmt in @('jpg', 'png')) {
      $fmtObj = $resObj.Value.PSObject.Properties[$fmt]
      if ($null -ne $fmtObj -and $fmtObj.Value.url) {
        return @{ url = [string]$fmtObj.Value.url; ext = $fmt }
      }
    }
  }
  return $null
}

$slotNames = $manifest.textures.PSObject.Properties.Name
$okCount = 0
$failCount = 0

foreach ($slot in $slotNames) {
  $spec = $manifest.textures.$slot
  $slotDir = Join-Path $texturesRoot $slot
  New-Item -ItemType Directory -Force -Path $slotDir | Out-Null

  $diffExisting = Get-ChildItem -Path $slotDir -Filter "albedo.*" -ErrorAction SilentlyContinue
  $roughExisting = Get-ChildItem -Path $slotDir -Filter "roughness.*" -ErrorAction SilentlyContinue
  $norExisting = Get-ChildItem -Path $slotDir -Filter "normal.*" -ErrorAction SilentlyContinue

  if (-not $Force -and $diffExisting -and $roughExisting -and $norExisting) {
    Write-Host "[SKIP] $slot (already present)" -ForegroundColor DarkGray
    $okCount++
    continue
  }

  $downloaded = $false
  foreach ($assetId in $spec.polyhaven_candidates) {
    try {
      $apiUrl = "https://api.polyhaven.com/files/$assetId"
      $filesJson = Invoke-RestMethod -Uri $apiUrl -Headers @{ 'User-Agent' = 'WuiHeiFlat15-CyclesPipeline/1.0' } -TimeoutSec 20

      $diff = Pick-MapUrl $filesJson @('Diffuse', 'col', 'albedo', 'BaseColor') $Resolution
      $rough = Pick-MapUrl $filesJson @('Rough', 'roughness', 'rough') $Resolution
      $nor = Pick-MapUrl $filesJson @('nor_gl', 'Normal', 'normal') $Resolution

      if ($null -eq $diff -or $null -eq $nor) {
        continue
      }

      Write-Host "[FETCH] $slot <- Poly Haven '$assetId' ($Resolution)..." -ForegroundColor Cyan
      Invoke-WebRequest -Uri $diff.url -OutFile (Join-Path $slotDir "albedo.$($diff.ext)") -TimeoutSec 60 -UseBasicParsing
      if ($null -ne $rough) {
        Invoke-WebRequest -Uri $rough.url -OutFile (Join-Path $slotDir "roughness.$($rough.ext)") -TimeoutSec 60 -UseBasicParsing
      }
      Invoke-WebRequest -Uri $nor.url -OutFile (Join-Path $slotDir "normal.$($nor.ext)") -TimeoutSec 60 -UseBasicParsing

      Set-Content -Path (Join-Path $slotDir "source.txt") -Value "Poly Haven CC0 asset: $assetId ($Resolution)`n$apiUrl" -Encoding UTF8
      Write-Host "[OK]    $slot <- $assetId" -ForegroundColor Green
      $downloaded = $true
      $okCount++
      break
    } catch {
      Write-Host "  (fallback past '$assetId': $($_.Exception.Message))" -ForegroundColor DarkYellow
    }
  }

  if (-not $downloaded) {
    Write-Host "[WARN]  $slot failed for all candidates; Cycles will fall back to procedural PBR." -ForegroundColor Yellow
    $failCount++
  }
}

Write-Host ""
Write-Host "4K PBR fetch complete: $okCount/$($slotNames.Count) slots ready ($failCount fallback)." -ForegroundColor Green
if ($okCount -eq 0) {
  exit 1
}
