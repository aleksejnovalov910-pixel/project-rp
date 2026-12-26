param(
  [string]$SourceDlcRoot = "C:\Users\Admin\Desktop\GOVNO",
  [double]$MaxClientPackagesGb = 11.5,
  [bool]$IncludeAllSourceVehicles = $false,
  [double]$AdditionalPopularVehicleGb = 0.65,
  [bool]$IncludeAllSupportingDlc = $true
)

# Builds the known-good DLC set from settings/dlclist.safe.xml.
# Packs outside that set are kept in _dlcpacks_hold_outside, not discarded.
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$gameResources = Join-Path $root "client_packages\game_resources"
$dlc = Join-Path $gameResources "dlcpacks"
$hold = Join-Path $root "_dlcpacks_hold_outside"
$duplicateHold = Join-Path $root "_dlcpacks_hold_duplicates"
$safeXml = Join-Path $root "settings\dlclist.safe.xml"
$popularVehiclesFile = Join-Path $root "settings\dlclist.popular-vehicles.txt"
$rootDlcList = Join-Path $gameResources "dlclist.xml"
$nestedDlcList = Join-Path $dlc "dlclist.xml"

# These packs are known to break the freemode drawable chain or conflict with
# the currently stable content set. Their files remain recoverable in hold.
$conflictNever = @(
  "GTA5RP_SKINS2AA",
  "GTA5RP_SKINS2AB",
  "GTA5RP_props2",
  "gta5rp_dragongun"
)

$requiredGovernmentVehicles = @(
  "gta5rp_veh_ambusprinter",
  "gta5rp_veh_fbiford",
  "gta5rp_veh_polcharger",
  "gta5rp_veh_polexplorer",
  "gta5rp_veh_polgallardo",
  "gta5rp_veh_polsvr",
  "gta5rp_veh_poltahoe",
  "gta5rp_veh_poltaurus"
)

if (Get-Process ragemp-server -ErrorAction SilentlyContinue) {
  throw "Stop ragemp-server before composing DLC packs."
}
if (-not (Test-Path -LiteralPath $safeXml)) {
  throw "Safe DLC list is missing: $safeXml"
}
if (-not (Test-Path -LiteralPath $SourceDlcRoot)) {
  throw "Source DLC directory is missing: $SourceDlcRoot"
}

New-Item -ItemType Directory -Path $dlc -Force | Out-Null
New-Item -ItemType Directory -Path $hold -Force | Out-Null
New-Item -ItemType Directory -Path $duplicateHold -Force | Out-Null

[xml]$safe = Get-Content -LiteralPath $safeXml
$safePacks = @(
  $safe.SMandatoryPacksData.Paths.Item |
    ForEach-Object { [string]$_ } |
    Where-Object { $_ -like "dlcpacks:/*" -and $_ -notmatch "^dlcpacks:/(mp|patchday)" } |
    ForEach-Object { $_ -replace "^dlcpacks:/", "" -replace "/$", "" } |
    Where-Object { $conflictNever -notcontains $_ } |
    Sort-Object -Unique
)

$extraVehiclePacks = @()
$supportingPacks = @()
if (Test-Path -LiteralPath $popularVehiclesFile) {
  $extraVehiclePacks = @(
    Get-Content -LiteralPath $popularVehiclesFile |
      ForEach-Object { $_.Trim() } |
      Where-Object { $_ -and -not $_.StartsWith("#") } |
      Sort-Object -Unique
  )
  $invalidPopularNames = @($extraVehiclePacks | Where-Object { $_ -notlike "gta5rp_veh_*" })
  if ($invalidPopularNames.Count) {
    throw "Popular vehicle list contains invalid pack names: $($invalidPopularNames -join ', ')"
  }
}
if ($IncludeAllSupportingDlc) {
  $optionalCosmeticPattern = "^gta5rp_(hw_2024|jbells|newyear2025|weapon_)"
  $supportingPacks = @(
    Get-ChildItem -LiteralPath $SourceDlcRoot -Directory |
      Where-Object {
        $_.Name -notlike "gta5rp_veh_*" -and
        $_.Name -notlike "GTA5RP_SKINS*" -and
        $_.Name -notmatch "^(mp|patchday)" -and
        $_.Name -notmatch $optionalCosmeticPattern -and
        $conflictNever -notcontains $_.Name -and
        (Test-Path -LiteralPath (Join-Path $_.FullName "dlc.rpf"))
      } |
      Select-Object -ExpandProperty Name |
      Sort-Object -Unique
  )
}
if ($IncludeAllSourceVehicles) {
  $sourceVehiclePacks = @(
    Get-ChildItem -LiteralPath $SourceDlcRoot -Directory |
      Where-Object { $_.Name -like "gta5rp_veh_*" -and (Test-Path -LiteralPath (Join-Path $_.FullName "dlc.rpf")) } |
      Select-Object -ExpandProperty Name
  )
  $extraVehiclePacks = @($extraVehiclePacks + $sourceVehiclePacks | Sort-Object -Unique)
}
elseif ($AdditionalPopularVehicleGb -gt 0) {
  # Fill the remaining budget with real road vehicles while rejecting novelty,
  # utility, event, and boat packs. Small packs win ties so the server gets the
  # largest useful model count for the configured resource budget.
  $lowPopularityPattern = "banana|camper5rp|carry|chirontaxi|christ|coach2|combine|eli$|ghostbusters|hollow|international|kabluk|metropol|minibug|minicar|models|niniette|oppressor3|pounder24|quadra|regalia|school|scooby|seashark|smalljoe|snowmobile|snowquad|technical23|tecnomar|transit|yacht1"
  $alreadySelected = @($safePacks + $extraVehiclePacks | Sort-Object -Unique)
  $popularCandidates = @(
    Get-ChildItem -LiteralPath $SourceDlcRoot -Directory |
      Where-Object {
        $_.Name -like "gta5rp_veh_*" -and
        $_.Name -notmatch $lowPopularityPattern -and
        $alreadySelected -notcontains $_.Name -and
        (Test-Path -LiteralPath (Join-Path $_.FullName "dlc.rpf"))
      } |
      ForEach-Object {
        [pscustomobject]@{
          Name = $_.Name
          Bytes = (Get-Item -LiteralPath (Join-Path $_.FullName "dlc.rpf")).Length
        }
      } |
      Sort-Object Bytes, Name
  )
  $budgetBytes = $AdditionalPopularVehicleGb * 1GB
  $selectedBytes = 0L
  $budgetVehiclePacks = New-Object System.Collections.Generic.List[string]
  foreach ($candidate in $popularCandidates) {
    if (($selectedBytes + $candidate.Bytes) -gt $budgetBytes) { continue }
    $budgetVehiclePacks.Add($candidate.Name)
    $selectedBytes += $candidate.Bytes
  }
  $extraVehiclePacks = @($extraVehiclePacks + $budgetVehiclePacks | Sort-Object -Unique)
}
$additionalPacks = @($extraVehiclePacks + $supportingPacks | Sort-Object -Unique)
$safePacks = @($safePacks + $additionalPacks | Sort-Object -Unique)

$missingGovernmentVehicles = @(
  $requiredGovernmentVehicles | Where-Object { $safePacks -notcontains $_ }
)
if ($missingGovernmentVehicles.Count) {
  throw "Safe list omits government vehicle packs: $($missingGovernmentVehicles -join ', ')"
}

function Move-ToHold([System.IO.DirectoryInfo]$directory) {
  $destination = Join-Path $hold $directory.Name
  if (-not (Test-Path -LiteralPath $destination)) {
    Move-Item -LiteralPath $directory.FullName -Destination $destination
    return
  }

  # Never delete a duplicate automatically. Preserve it under a timestamped
  # directory so a previous/manual version can always be recovered.
  $stamp = Get-Date -Format "yyyyMMdd-HHmmssfff"
  $duplicateDestination = Join-Path $duplicateHold "$($directory.Name)-$stamp"
  Move-Item -LiteralPath $directory.FullName -Destination $duplicateDestination
}

function Restore-Pack([string]$name) {
  $destination = Join-Path $dlc $name
  if (Test-Path -LiteralPath (Join-Path $destination "dlc.rpf")) {
    return $true
  }

  if (Test-Path -LiteralPath $destination) {
    Move-ToHold (Get-Item -LiteralPath $destination)
  }

  $heldPack = Join-Path $hold $name
  if (Test-Path -LiteralPath (Join-Path $heldPack "dlc.rpf")) {
    Move-Item -LiteralPath $heldPack -Destination $destination
    return $true
  }

  $sourcePack = Join-Path $SourceDlcRoot $name
  if (Test-Path -LiteralPath (Join-Path $sourcePack "dlc.rpf")) {
    Copy-Item -LiteralPath $sourcePack -Destination $destination -Recurse
    return $true
  }

  # The supplied archive contains at least one valid DLC accidentally nested
  # one directory too deep (2022c63 inside harleystreet). Recover such packs
  # by exact folder name without scanning arbitrary deeper content.
  $nestedSourcePack = Get-ChildItem -LiteralPath $SourceDlcRoot -Directory |
    ForEach-Object { Join-Path $_.FullName $name } |
    Where-Object { Test-Path -LiteralPath (Join-Path $_ "dlc.rpf") } |
    Select-Object -First 1
  if ($nestedSourcePack) {
    Copy-Item -LiteralPath $nestedSourcePack -Destination $destination -Recurse
    return $true
  }

  return $false
}

# RAGE:MP scans everything under client_packages. Keep only the selected set in
# the live dlcpacks directory; all other folders are moved out intact.
Get-ChildItem -LiteralPath $dlc -Directory | ForEach-Object {
  if ($safePacks -notcontains $_.Name) {
    Move-ToHold $_
  }
}

$missing = New-Object System.Collections.Generic.List[string]
foreach ($name in $safePacks) {
  if (-not (Restore-Pack $name)) {
    $missing.Add($name)
  }
}
if ($missing.Count) {
  throw "Missing DLC packs in live, hold, and source directories: $($missing -join ', ')"
}

# game_resources/dlclist.xml is the list RAGE:MP actually mounts. Keep the
# nested mirror too because repository diagnostics and older tooling use it.
$xmlText = [System.IO.File]::ReadAllText($safeXml)
foreach ($bad in $conflictNever) {
  $escaped = [regex]::Escape($bad)
  $xmlText = $xmlText -replace "(?mi)^\s*<Item>dlcpacks:/$escaped/</Item>\r?\n", ""
}
foreach ($name in $additionalPacks) {
  if ($xmlText -notmatch [regex]::Escape("dlcpacks:/$name/")) {
    $item = "    <Item>dlcpacks:/$name/</Item>`r`n"
    $xmlText = $xmlText -replace "(?i)(\s*</Paths>)", "$item`$1"
  }
}
[System.IO.File]::WriteAllText($rootDlcList, $xmlText, [System.Text.UTF8Encoding]::new($false))
[System.IO.File]::WriteAllText($nestedDlcList, $xmlText, [System.Text.UTF8Encoding]::new($false))

Get-ChildItem -LiteralPath $hold -Directory |
  Select-Object -ExpandProperty Name |
  Sort-Object |
  Set-Content -LiteralPath (Join-Path $dlc "held_packs.txt") -Encoding UTF8

Remove-Item -LiteralPath (Join-Path $root "client_packages\.listcache") -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath (Join-Path $root "client_packages\DISABLE_ENCRYPTION_LIST") -Force -ErrorAction SilentlyContinue

$clientBytes = (
  Get-ChildItem -LiteralPath (Join-Path $root "client_packages") -Recurse -File -ErrorAction SilentlyContinue |
    Measure-Object Length -Sum
).Sum
$clientGb = $clientBytes / 1GB
if ($clientGb -gt $MaxClientPackagesGb) {
  throw "client_packages is $([math]::Round($clientGb, 2)) GB; configured limit is $MaxClientPackagesGb GB."
}

$liveCount = @(Get-ChildItem -LiteralPath $dlc -Directory).Count
$vehicleCount = @(
  Get-ChildItem -LiteralPath $dlc -Directory | Where-Object { $_.Name -like "gta5rp_veh_*" }
).Count
$holdCount = @(Get-ChildItem -LiteralPath $hold -Directory).Count
Write-Host "OK live=$liveCount vehicles=$vehicleCount gov=$($requiredGovernmentVehicles.Count) hold=$holdCount client_gb=$([math]::Round($clientGb, 2))"
