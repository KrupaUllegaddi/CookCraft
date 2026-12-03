# Generates the CookCraft app icon, PWA icons, Android launcher icons and splashes.
# Usage: powershell -ExecutionPolicy Bypass -File scripts/make-icons.ps1
# Requires Windows PowerShell (System.Drawing). No external tools.

Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$cream = [System.Drawing.ColorTranslator]::FromHtml('#F5E6D3')
$green = [System.Drawing.ColorTranslator]::FromHtml('#6BAF5D')
$greenDark = [System.Drawing.ColorTranslator]::FromHtml('#437A39')
$ink = [System.Drawing.ColorTranslator]::FromHtml('#2C241E')
$white = [System.Drawing.ColorTranslator]::FromHtml('#FFFDF5')
$red = [System.Drawing.ColorTranslator]::FromHtml('#E4574F')

function New-Bitmap([int]$w, [int]$h) {
  return New-Object -TypeName System.Drawing.Bitmap -ArgumentList $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
}

function New-Graphics($bmp) {
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::None
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
  return $g
}

# Draws the pixel fridge + chef hat. 32x32 virtual grid starting at (x, y).
function Draw-Art($g, [double]$x, [double]$y, [double]$cell) {
  $r = {
    param($cx, $cy, $cw, $ch, $color)
    $brush = New-Object System.Drawing.SolidBrush($color)
    $g.FillRectangle($brush, [single]($x + $cx * $cell), [single]($y + $cy * $cell), [single]($cw * $cell), [single]($ch * $cell))
    $brush.Dispose()
  }

  # Fridge body + outline
  & $r 7 10 18 18 $ink
  & $r 8 11 16 16 $green
  # Freezer divider
  & $r 8 15 16 1 $ink
  # Handles
  & $r 21 12 2 2 $ink
  & $r 21 17 2 3 $ink
  # Feet
  & $r 8 27 3 1 $ink
  & $r 21 27 3 1 $ink
  # Chef hat (dark silhouette, then white puffs)
  & $r 10 8 12 2 $ink
  & $r 10 5 4 4 $ink
  & $r 13 3 6 6 $ink
  & $r 19 5 4 4 $ink
  & $r 11 8 10 1 $white
  & $r 11 6 2 2 $white
  & $r 14 4 4 4 $white
  & $r 20 6 2 2 $white
  & $r 13 7 6 1 $white
  # Little red heart on the fridge door
  & $r 13 18 1 1 $red
  & $r 16 18 1 1 $red
  & $r 13 19 4 2 $red
  & $r 14 21 2 1 $red
}

function Save-Resized($source, [int]$size, [string]$path) {
  $bmp = New-Bitmap $size $size
  $g = New-Graphics $bmp
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.DrawImage($source, 0, 0, $size, $size)
  $g.Dispose()
  $dir = Split-Path -Parent $path
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

function Save-Round($source, [int]$size, [string]$path) {
  $bmp = New-Bitmap $size $size
  $g = New-Graphics $bmp
  $g.Clear([System.Drawing.Color]::Transparent)
  $pathObj = New-Object System.Drawing.Drawing2D.GraphicsPath
  $pathObj.AddEllipse(0, 0, $size, $size)
  $g.SetClip($pathObj)
  $g.DrawImage($source, 0, 0, $size, $size)
  $g.Dispose()
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

# --- Master icon -----------------------------------------------------------
$master = New-Bitmap 1024 1024
$g = New-Graphics $master
$g.Clear($cream)
Draw-Art $g 0 0 32
$g.Dispose()

# Art-only version for the Android adaptive foreground (transparent, smaller
# art inside the 66% safe zone).
$foreground = New-Bitmap 1024 1024
$gf = New-Graphics $foreground
$gf.Clear([System.Drawing.Color]::Transparent)
$inner = 620.0
$offset = (1024 - $inner) / 2.0
$scale = $inner / 1024.0
Draw-Art $gf $offset $offset (32 * $scale)
$gf.Dispose()

$iconDir = Join-Path $root 'public/icons'
Save-Resized $master 192 (Join-Path $iconDir 'icon-192.png')
Save-Resized $master 512 (Join-Path $iconDir 'icon-512.png')
Save-Resized $master 180 (Join-Path $iconDir 'apple-touch-icon.png')
Save-Resized $master 64 (Join-Path $iconDir 'favicon-64.png')
Save-Resized $master 32 (Join-Path $iconDir 'favicon-32.png')

# --- Android launcher icons ------------------------------------------------
$res = Join-Path $root 'android/app/src/main/res'
$legacy = @{ 'mipmap-mdpi' = 48; 'mipmap-hdpi' = 72; 'mipmap-xhdpi' = 96; 'mipmap-xxhdpi' = 144; 'mipmap-xxxhdpi' = 192 }
foreach ($folder in $legacy.Keys) {
  $size = $legacy[$folder]
  Save-Resized $master $size (Join-Path $res "$folder/ic_launcher.png")
  Save-Round $master $size (Join-Path $res "$folder/ic_launcher_round.png")
}

$fg = @{ 'mipmap-mdpi' = 108; 'mipmap-hdpi' = 162; 'mipmap-xhdpi' = 216; 'mipmap-xxhdpi' = 324; 'mipmap-xxxhdpi' = 432 }
foreach ($folder in $fg.Keys) {
  Save-Resized $foreground $fg[$folder] (Join-Path $res "$folder/ic_launcher_foreground.png")
}

# Adaptive icon background -> cream instead of white.
$bgXml = @"
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#F5E6D3</color>
</resources>
"@
Set-Content -Encoding ascii (Join-Path $res 'values/ic_launcher_background.xml') $bgXml

# --- Splashes --------------------------------------------------------------
$splashes = @(
  @{ Path = 'drawable/splash.png'; W = 480; H = 320 },
  @{ Path = 'drawable-land-mdpi/splash.png'; W = 480; H = 320 },
  @{ Path = 'drawable-land-hdpi/splash.png'; W = 800; H = 480 },
  @{ Path = 'drawable-land-xhdpi/splash.png'; W = 1280; H = 720 },
  @{ Path = 'drawable-land-xxhdpi/splash.png'; W = 1600; H = 960 },
  @{ Path = 'drawable-land-xxxhdpi/splash.png'; W = 1920; H = 1280 },
  @{ Path = 'drawable-port-mdpi/splash.png'; W = 320; H = 480 },
  @{ Path = 'drawable-port-hdpi/splash.png'; W = 480; H = 800 },
  @{ Path = 'drawable-port-xhdpi/splash.png'; W = 720; H = 1280 },
  @{ Path = 'drawable-port-xxhdpi/splash.png'; W = 960; H = 1600 },
  @{ Path = 'drawable-port-xxxhdpi/splash.png'; W = 1280; H = 1920 }
)
foreach ($s in $splashes) {
  $bmp = New-Bitmap $s.W $s.H
  $g = New-Graphics $bmp
  $g.Clear($cream)
  $logical = [Math]::Min($s.W, $s.H) * 0.42
  $g.DrawImage($master, [single](($s.W - $logical) / 2), [single](($s.H - $logical) / 2), [single]$logical, [single]$logical)
  $g.Dispose()
  $out = Join-Path $res $s.Path
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

$master.Dispose()
$foreground.Dispose()
Write-Host "Icons and splashes generated."
