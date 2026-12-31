<#
.SYNOPSIS
  Converts the 4K Poly Haven CC0 PBR texture sets in blender/assets/textures/
  into compact, color-calibrated WebP textures under public/textures/ for Three.js.

.DESCRIPTION
  Raw Poly Haven albedos vary widely in brightness and hue (for example linen_cloth
  has a denim-blue cast and plaster_wall is mid-grey). Because Three.js multiplies
  material.color * material.map, each web albedo is normalized toward a bright,
  calibrated base so existing Modern Wood / Japandi colors remain accurate while
  preserving micro-detail, plank seams, veins, and weave texture.

  Roughness maps for fabrics/linens are lifted into authentic matte ranges so
  glTF-compliant material.roughness = 1.0 stays soft and non-plastic.
#>
param(
  [string]$SourceDir = "blender/assets/textures",
  [string]$OutDir = "public/textures"
)

$ErrorActionPreference = "Stop"

function Resolve-Ffmpeg {
  $cmd = Get-Command ffmpeg -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $found = Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\Gyan.FFmpeg*" -Recurse -Filter ffmpeg.exe -ErrorAction SilentlyContinue |
    Select-Object -First 1 -ExpandProperty FullName
  if ($found) { return $found }
  throw "ffmpeg not found in PATH or WinGet packages."
}

$ffmpeg = Resolve-Ffmpeg
Write-Host "[web-pbr] Using ffmpeg: $ffmpeg"

$repoRoot = (Get-Location).Path
$srcRoot = Join-Path $repoRoot $SourceDir
$dstRoot = Join-Path $repoRoot $OutDir

# Per-slot conversion recipe.
# Albedo filters operate on sRGB 0..255 with lutrgb / hue so grain & seams stay crisp.
# Roughness filters output grayscale WebP calibrated to physically accurate ranges.
$slots = @(
  @{
    Name = "oak_floor"
    AlbSize = 1024; NrmSize = 1024; RghSize = 1024
    AlbQ = 82; NrmQ = 88; RghQ = 80
    # Raw avg ~(155,128,99) -> target ~(218,204,182) warm pale sandy oak
    AlbVf = "scale=1024:1024:flags=lanczos,hue=s=0.68,lutrgb=r='clip(218+(val-155)*0.85,150,252)':g='clip(204+(val-128)*0.85,135,244)':b='clip(182+(val-99)*0.85,115,232)'"
    RghVf = "scale=1024:1024:flags=lanczos,format=gray"
  },
  @{
    Name = "honey_oak"
    AlbSize = 1024; NrmSize = 1024; RghSize = 512
    AlbQ = 82; NrmQ = 88; RghQ = 80
    # Raw avg ~(162,126,87) -> target ~(226,212,194) light warm base so tinting yields honey oak
    AlbVf = "scale=1024:1024:flags=lanczos,hue=s=0.45,lutrgb=r='clip(226+(val-146)*0.75,160,253)':g='clip(212+(val-131)*0.75,148,246)':b='clip(194+(val-113)*0.75,132,236)'"
    RghVf = "scale=512:512:flags=lanczos,format=gray,lut=y='clip(val*0.95,0,255)'"
  },
  @{
    Name = "walnut_wood"
    AlbSize = 1024; NrmSize = 1024; RghSize = 512
    AlbQ = 82; NrmQ = 88; RghQ = 80
    # Raw avg ~(94,43,24) -> target ~(190,165,145) medium-light warm wood base preserving dark grain
    AlbVf = "scale=1024:1024:flags=lanczos,hue=s=0.38,lutrgb=r='clip(190+(val-70)*1.10,105,245)':g='clip(165+(val-52)*1.10,85,230)':b='clip(145+(val-45)*1.10,70,218)'"
    RghVf = "scale=512:512:flags=lanczos,format=gray,lut=y='clip(val*0.92,0,255)'"
  },
  @{
    Name = "plaster_wall"
    AlbSize = 512; NrmSize = 512; RghSize = 512
    AlbQ = 80; NrmQ = 88; RghQ = 80
    # Raw avg ~(142,135,122) -> target ~(242,240,236) high-key off-white with trowel variation
    AlbVf = "scale=512:512:flags=lanczos,hue=s=0.10,lutrgb=r='clip(242+(val-136)*0.55,205,254)':g='clip(240+(val-136)*0.55,203,253)':b='clip(236+(val-135)*0.55,199,252)'"
    RghVf = "scale=512:512:flags=lanczos,format=gray"
  },
  @{
    Name = "sofa_fabric"
    AlbSize = 512; NrmSize = 512; RghSize = 512
    AlbQ = 80; NrmQ = 88; RghQ = 80
    # Raw avg ~(140,120,89) -> target ~(232,228,222) high-key neutral fabric weave
    AlbVf = "scale=512:512:flags=lanczos,hue=s=0.12,lutrgb=r='clip(232+(val-125)*0.55,175,252)':g='clip(228+(val-122)*0.55,170,250)':b='clip(222+(val-116)*0.55,164,246)'"
    # Lift roughness into matte upholstery range [0.78..0.95] (avg ~0.86)
    RghVf = "scale=512:512:flags=lanczos,format=gray,lut=y='clip(220+(val-148)*0.50,199,243)'"
  },
  @{
    Name = "linen_cloth"
    AlbSize = 512; NrmSize = 512; RghSize = 512
    AlbQ = 80; NrmQ = 88; RghQ = 80
    # Raw avg ~(145,171,206) BLUE -> full desaturate & lift to ~(236,235,233)
    AlbVf = "scale=512:512:flags=lanczos,hue=s=0,lutrgb=r='clip(236+(val-167)*0.50,180,254)':g='clip(235+(val-167)*0.50,179,253)':b='clip(233+(val-167)*0.50,177,252)'"
    # Lift roughness into matte linen range [0.82..0.96] (avg ~0.88)
    RghVf = "scale=512:512:flags=lanczos,format=gray,lut=y='clip(224+(val-183)*0.65,209,245)'"
  },
  @{
    Name = "marble_tile"
    AlbSize = 1024; NrmSize = 1024; RghSize = 512
    AlbQ = 82; NrmQ = 88; RghQ = 80
    # Raw avg ~(177,157,121) -> target ~(238,235,229) crisp satin white marble w/ warm-grey veins
    AlbVf = "scale=1024:1024:flags=lanczos,hue=s=0.18,lutrgb=r='clip(238+(val-165)*0.55,175,253)':g='clip(235+(val-161)*0.55,172,251)':b='clip(229+(val-154)*0.55,166,248)'"
    RghVf = "scale=512:512:flags=lanczos,format=gray,lut=y='clip(val*0.94,0,255)'"
  },
  @{
    Name = "ceramic_tile"
    AlbSize = 1024; NrmSize = 1024; RghSize = 512
    AlbQ = 82; NrmQ = 88; RghQ = 80
    # Raw avg ~(114,92,74) -> target ~(228,224,218) bright neutral stone tile
    AlbVf = "scale=1024:1024:flags=lanczos,hue=s=0.16,lutrgb=r='clip(228+(val-98)*0.60,150,252)':g='clip(224+(val-95)*0.60,146,250)':b='clip(218+(val-91)*0.60,140,246)'"
    RghVf = "scale=512:512:flags=lanczos,format=gray"
  }
)

foreach ($s in $slots) {
  $inDir = Join-Path $srcRoot $s.Name
  $outSlotDir = Join-Path $dstRoot $s.Name
  if (-not (Test-Path $inDir)) {
    throw "Missing source texture directory: $inDir"
  }
  New-Item -ItemType Directory -Force -Path $outSlotDir | Out-Null

  $albIn = Join-Path $inDir "albedo.jpg"
  $nrmIn = Join-Path $inDir "normal.jpg"
  $rghIn = Join-Path $inDir "roughness.jpg"

  $albOut = Join-Path $outSlotDir "albedo.webp"
  $nrmOut = Join-Path $outSlotDir "normal.webp"
  $rghOut = Join-Path $outSlotDir "roughness.webp"

  Write-Host "[web-pbr] Processing $($s.Name)..."

  & $ffmpeg -y -hide_banner -loglevel error -i $albIn -vf $s.AlbVf -c:v libwebp -lossless 0 -q:v $s.AlbQ -compression_level 6 $albOut
  if ($LASTEXITCODE -ne 0) { throw "ffmpeg albedo failed for $($s.Name)" }

  $nrmVf = "scale=$($s.NrmSize):$($s.NrmSize):flags=lanczos"
  & $ffmpeg -y -hide_banner -loglevel error -i $nrmIn -vf $nrmVf -c:v libwebp -lossless 0 -q:v $s.NrmQ -compression_level 6 $nrmOut
  if ($LASTEXITCODE -ne 0) { throw "ffmpeg normal failed for $($s.Name)" }

  & $ffmpeg -y -hide_banner -loglevel error -i $rghIn -vf $s.RghVf -c:v libwebp -lossless 0 -q:v $s.RghQ -compression_level 6 $rghOut
  if ($LASTEXITCODE -ne 0) { throw "ffmpeg roughness failed for $($s.Name)" }
}

$files = Get-ChildItem $dstRoot -Recurse -Filter *.webp
$totalBytes = ($files | Measure-Object -Property Length -Sum).Sum
$totalMb = [math]::Round($totalBytes / 1MB, 2)
Write-Host "[web-pbr] Done: $($files.Count) WebP files, total size: $totalMb MB"
