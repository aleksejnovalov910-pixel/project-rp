# Shrink CasinoMenu roulette PNGs so CEF does not choke (max edge 512px).
# Run: powershell -File scripts/resize-roulette-assets.ps1
param(
    [int]$MaxEdge = 512,
    [string]$Dir = ""
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

if (-not $Dir) {
    $Dir = Join-Path $PSScriptRoot "..\client_packages\interface\lifehud\CasinoMenu\assets\vehicles"
}
$Dir = (Resolve-Path $Dir).Path

$resized = 0
$skipped = 0
foreach ($f in Get-ChildItem $Dir -Filter *.png -File) {
    $img = [System.Drawing.Image]::FromFile($f.FullName)
    try {
        if ($img.Width -le $MaxEdge -and $img.Height -le $MaxEdge) {
            $skipped++
            continue
        }
        $scale = [Math]::Min($MaxEdge / $img.Width, $MaxEdge / $img.Height)
        $nw = [Math]::Max(1, [int][Math]::Round($img.Width * $scale))
        $nh = [Math]::Max(1, [int][Math]::Round($img.Height * $scale))
        $bmp = New-Object System.Drawing.Bitmap $nw, $nh
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.DrawImage($img, 0, 0, $nw, $nh)
        $g.Dispose()
        $img.Dispose(); $img = $null
        $tmp = $f.FullName + ".tmp.png"
        $bmp.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png)
        $bmp.Dispose()
        Move-Item -Force $tmp $f.FullName
        $resized++
    } finally {
        if ($img) { $img.Dispose() }
    }
}

Write-Host "resized=$resized skipped=$skipped dir=$Dir"
