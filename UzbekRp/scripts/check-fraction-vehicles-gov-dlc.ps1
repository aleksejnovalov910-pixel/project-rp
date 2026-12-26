# Fail if gov faction vehicles reference a custom model without gta5rp_veh_* pack / dlclist entry.
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$mysql = @(
  "C:\Program Files\MariaDB 12.3\bin\mysql.exe",
  "C:\Program Files\MariaDB 11.4\bin\mysql.exe",
  "mysql.exe"
) | Where-Object { $_ -eq "mysql.exe" -or (Test-Path $_) } | Select-Object -First 1
if (-not $mysql) { throw "mysql.exe not found" }

$dlcRoot = Join-Path $root "client_packages\game_resources\dlcpacks"
$dlclist = Get-Content (Join-Path (Split-Path $dlcRoot -Parent) "dlclist.xml") -Raw
$vanilla = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
@(
  "ambulance","barracks","barracks3","brickade","burrito3","buzzard2","cargobob","cargobob4","coach","crusader",
  "dinghy","firetruk","flatbed","frogger","frogger2","insurgent2","lguard","luxor2","outlaw","policeb",
  "policet","polmav","predator","riot","seasparrow","stockade","stretch","supervolito","supervolito2",
  "titan","tourbus","bmx","buccaneer","buccaneer2","chino2","impaler","impaler2","picador","yosemite",
  "deviant","vamos","hermes","stalion","blade","bodhi2","fq2","glendale2","greenwood","btype","btype3",
  "cheburek","club","casco","retinue","turismo2","zion3","dukes",
  "fbi","fbi2","xls2","cognoscenti","cognoscenti2","cogcabrio","revolter","dilettante","mesa","contender",
  "towtruck","superd","annihilator","havok","rumpo","stanier","premier","baller2","baller5","schafter2",
  "pbus","vetir","granger","police4","blade","primo","primo2","seminole","tampa","peyote","tornado",
  "tornado2","tornado3","emperor","faction","picador","buccaneer","buccaneer2","yosemite","impaler",
  "pigalle","baller3","baller4","oracle","dynasty","stafford","schwarzer","dubsta2","schafter2",
  "cheburek","exemplar","felon","fugitive","kuruma","alpha","windsor2","zion","fq2"
) | ForEach-Object { [void]$vanilla.Add($_) }

$models = & $mysql -uroot -proot -N -e "SELECT DISTINCT model FROM next.fractionvehicles WHERE fraction IN (6,7,8,9,14,15,17,18);"
$bad = @()
foreach ($m in $models) {
  if ($vanilla.Contains($m)) { continue }
  $pack = "gta5rp_veh_$m"
  if (-not (Test-Path (Join-Path $dlcRoot $pack))) { $bad += "no-pack:$m"; continue }
  if ($dlclist -notmatch [regex]::Escape("dlcpacks:/$pack/")) { $bad += "no-dlclist:$m" }
}
$counts = & $mysql -uroot -proot -N -e "SELECT COUNT(*) FROM next.fractionvehicles; SELECT COUNT(DISTINCT fraction) FROM next.fractionvehicles;"
if ([int]$counts[0] -lt 360) { $bad += "too-few-vehicles:$($counts[0])" }
if ([int]$counts[1] -lt 17) { $bad += "too-few-fractions:$($counts[1])" }
if ($bad.Count) { Write-Host "FAIL $($bad -join ', ')"; exit 1 }
Write-Host "OK fraction vehicles ($($counts[0]) rows, $($counts[1]) fractions) + gov DLC packs"
