$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$dlcRoot = Join-Path $root "client_packages\game_resources\dlcpacks"
$dlclist = Get-Content (Join-Path $dlcRoot "dlclist.xml") -Raw
$catalog = Get-Content (Join-Path $root "settings\dlc_vehicles.json") -Raw | ConvertFrom-Json
$vehFolders = Get-ChildItem $dlcRoot -Directory | Where-Object { $_.Name -like "gta5rp_veh_*" -and $_.Name -notlike "*share*" }
$catNames = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
foreach ($c in $catalog) { [void]$catNames.Add($c.name) }
$missingList = @(); $missingCat = @()
foreach ($f in $vehFolders) {
  if ($dlclist -notmatch [regex]::Escape("dlcpacks:/$($f.Name)/")) { $missingList += $f.Name }
  if (-not $catNames.Contains($f.Name.Substring(11))) { $missingCat += $f.Name.Substring(11) }
}
if ($missingList.Count -or $missingCat.Count) { Write-Host FAIL; exit 1 }
Write-Host "OK dlc vehicle wiring ($($vehFolders.Count) packs)"
