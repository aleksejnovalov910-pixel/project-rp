# Regenerate game_resources/dlclist.xml from folders that contain dlc.rpf.
# Keep total client_packages under ~9 GB or RageMP dies after "life5rp ready".
param([switch]$AllowOver8Gb)
$ErrorActionPreference = "Stop"
$packs = Join-Path $PSScriptRoot "..\client_packages\game_resources\dlcpacks" | Resolve-Path
$gameResources = Split-Path $packs -Parent
$out = Join-Path $gameResources "dlclist.xml"
$nestedOut = Join-Path $packs "dlclist.xml"
[xml]$existing = Get-Content $out
$clientPackages = Join-Path $PSScriptRoot "..\client_packages"
$clientGb = (Get-ChildItem $clientPackages -Recurse -File -EA SilentlyContinue | Measure-Object Length -Sum).Sum / 1GB
if ($clientGb -gt 8 -and -not $AllowOver8Gb) {
  throw "Refusing unsafe DLC list: client_packages is $([math]::Round($clientGb,2)) GB (limit 8 GB). Move extra DLC to _dlcpacks_hold_outside first."
}
# Official Rockstar DLC = platform:/ (local GTA). Server dlcpacks:/ only for packs that exist on disk.
$platform = @(
  $existing.SMandatoryPacksData.Paths.Item |
    ForEach-Object { [string]$_ } |
    Where-Object { $_ -like "platform:*" -or $_ -match '^dlcpacks:/(mp|patchday)' } |
    ForEach-Object {
      if ($_ -match '^dlcpacks:/([^/]+)/?$') { "platform:/dlcPacks/$($Matches[1])/" } else { $_ }
    } |
    Sort-Object -Unique
)
if ($platform.Count -eq 0) { throw "Existing dlclist.xml has no base GTA packs to preserve." }
$items = New-Object System.Collections.Generic.List[string]
foreach ($p in $platform) { $items.Add("    <Item>$p</Item>") }
Get-ChildItem $packs -Directory | Where-Object {
  (Test-Path (Join-Path $_.FullName "dlc.rpf")) -and ($_.Name -notmatch '^(mp|patchday)')
} | Sort-Object Name | ForEach-Object {
  $items.Add("    <Item>dlcpacks:/$($_.Name)/</Item>")
}
$xml = @"
<?xml version="1.0" encoding="UTF-8"?>
<SMandatoryPacksData>
  <Paths>
$($items -join "`n")
  </Paths>
</SMandatoryPacksData>
"@
[System.IO.File]::WriteAllText($out, $xml, [System.Text.UTF8Encoding]::new($false))
[System.IO.File]::WriteAllText($nestedOut, $xml, [System.Text.UTF8Encoding]::new($false))
$gb = (Get-ChildItem (Join-Path $PSScriptRoot "..\client_packages") -Recurse -File -EA SilentlyContinue | Measure-Object Length -Sum).Sum / 1GB
Write-Host "Wrote $out ($($items.Count) paths). client_packages ≈ $([math]::Round($gb,2)) GB (keep under ~9)."
# ponytail: do NOT write DISABLE_ENCRYPTION_LIST — with it Rage often skips client download and joins bare.
