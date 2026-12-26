# Export ConfigDB clothes → json/ + lifehud (same shape as ClothesComponents.OnSaveJsonClothes)
$ErrorActionPreference = "Stop"
$mysql = "C:\Program Files\MariaDB 12.3\bin\mysql.exe"
$root = Resolve-Path (Join-Path $PSScriptRoot "..")
$outDirs = @(
  (Join-Path $root "json"),
  (Join-Path $root "client_packages\interface\lifehud\json\clothes")
)

$max = @{
  "Male|Tops" = 575; "Female|Tops" = 618
  "Male|Legs" = 216; "Female|Legs" = 229
  "Male|Shoes" = 156; "Female|Shoes" = 164
  "Male|Hats" = 238; "Female|Hats" = 237
  "Male|Masks" = 245; "Female|Masks" = 246
  "Male|Accessories" = 199; "Female|Accessories" = 169
  "Male|Glasses" = 59; "Female|Glasses" = 61
  "Male|Ears" = 42; "Female|Ears" = 23
  "Male|Watches" = 49; "Female|Watches" = 38
  "Male|Bracelets" = 16; "Female|Bracelets" = 23
  "Bugs|Bugs" = 111
}

function RealVar([int]$v, [int]$cv, [int]$ceiling) {
  if ($v -ne -1) { return $v }
  return ($ceiling + $cv) - 1
}

function ParseTextures([string]$raw) {
  $textures = New-Object System.Collections.Generic.List[int]
  $tname = ""
  try {
    $arr = $raw | ConvertFrom-Json
    foreach ($pair in $arr) {
      if ($pair.Count -lt 2) { continue }
      $label = [string]$pair[1]
      if ($label.Length -eq 0 -or $label -ne "NO_LABEL") {
        [void]$textures.Add([int]$pair[0])
      }
      if ($tname.Length -eq 0 -and $label.Length -ne 0 -and $label -ne "NO_LABEL") {
        $tname = $label.Substring(0, [Math]::Max(0, $label.Length - 1))
      }
    }
  } catch {}
  if ($textures.Count -eq 0) { [void]$textures.Add(0) }
  return @{ Textures = $textures; TName = $tname }
}

function Export-Table($table, $fileName, $genderKey, $compKey, $isTop, $topMode) {
  $ceiling = $max["$genderKey|$compKey"]
  if (-not $ceiling) { $ceiling = 0 }
  $cols = "id, variation, cvariation, textures, price, donate"
  if ($isTop) { $cols = "id, variation, cvariation, torso, textures, type, price, donate" }
  if ($compKey -eq "Masks" -or $fileName -match "Masks") { $cols = "id, variation, cvariation, textures, price, donate" }

  $tmp = Join-Path $env:TEMP "clothes_export_$fileName.tsv"
  & $mysql -uroot -proot nextconfig -N -B -e "SELECT $cols FROM $table ORDER BY id, donate DESC, price DESC;" 2>$null | Set-Content $tmp -Encoding UTF8

  $byId = @{}
  Get-Content $tmp | ForEach-Object {
    $p = $_ -split "`t"
    if ($p.Count -lt 6) { return }
    $id = [int]$p[0]
    if ($byId.ContainsKey($id)) { return } # first row wins (already sorted donate DESC)
    if ($isTop) {
      $variation = [int]$p[1]; $cvariation = [int]$p[2]; $torso = [int]$p[3]
      $texRaw = $p[4]; $type = [int]$p[5]
      if ($topMode -eq "Tops" -and $type -eq -1) { return }
      if ($topMode -eq "Undershort" -and $type -ne -1) { return }
      $tex = ParseTextures $texRaw
      $byId[$id] = @{
        Id = $id
        Variation = (RealVar $variation $cvariation $ceiling)
        TName = $tex.TName
        Textures = @($tex.Textures)
        Torso = $torso
      }
    } else {
      $variation = [int]$p[1]; $cvariation = [int]$p[2]
      $texRaw = $p[3]
      $tex = ParseTextures $texRaw
      $obj = @{
        Id = $id
        Variation = (RealVar $variation $cvariation $ceiling)
        TName = $tex.TName
        Textures = @($tex.Textures)
      }
      $byId[$id] = $obj
    }
  }

  $nl = [Environment]::NewLine
  $keys = @($byId.Keys | Sort-Object)
  $lines = New-Object System.Collections.Generic.List[string]
  for ($i = 0; $i -lt $keys.Count; $i++) {
    $k = $keys[$i]
    $json = ($byId[$k] | ConvertTo-Json -Compress -Depth 5)
    $comma = if ($i -lt $keys.Count - 1) { "," } else { "" }
    $lines.Add("`t`"$k`": $json$comma")
  }
  $text = "{" + $nl + ($lines -join $nl) + $nl + "}"
  foreach ($dir in $outDirs) {
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
    $path = Join-Path $dir "clothes_$fileName.json"
    [IO.File]::WriteAllText($path, $text, [Text.UTF8Encoding]::new($false))
  }
  Write-Host "clothes_$fileName.json → $($keys.Count) items"
}

Export-Table "clothes_male_tops" "Male_Tops" "Male" "Tops" $true "Tops"
Export-Table "clothes_male_tops" "Male_Undershort" "Male" "Tops" $true "Undershort"
Export-Table "clothes_female_tops" "Female_Tops" "Female" "Tops" $true "Tops"
Export-Table "clothes_female_tops" "Female_Undershort" "Female" "Tops" $true "Undershort"
Export-Table "clothes_male_legs" "Male_Legs" "Male" "Legs" $false $null
Export-Table "clothes_female_legs" "Female_Legs" "Female" "Legs" $false $null
Export-Table "clothes_male_shoes" "Male_Shoes" "Male" "Shoes" $false $null
Export-Table "clothes_female_shoes" "Female_Shoes" "Female" "Shoes" $false $null
Export-Table "clothes_male_hats" "Male_Hats" "Male" "Hats" $false $null
Export-Table "clothes_female_hats" "Female_Hats" "Female" "Hats" $false $null
Export-Table "clothes_male_masks" "Male_Masks" "Male" "Masks" $false $null
Export-Table "clothes_female_masks" "Female_Masks" "Female" "Masks" $false $null
Export-Table "clothes_male_accessories" "Male_Accessories" "Male" "Accessories" $false $null
Export-Table "clothes_female_accessories" "Female_Accessories" "Female" "Accessories" $false $null
Export-Table "clothes_male_glasses" "Male_Glasses" "Male" "Glasses" $false $null
Export-Table "clothes_female_glasses" "Female_Glasses" "Female" "Glasses" $false $null
Export-Table "clothes_male_ears" "Male_Ears" "Male" "Ears" $false $null
Export-Table "clothes_female_ears" "Female_Ears" "Female" "Ears" $false $null
Export-Table "clothes_male_watches" "Male_Watches" "Male" "Watches" $false $null
Export-Table "clothes_female_watches" "Female_Watches" "Female" "Watches" $false $null
Export-Table "clothes_male_bracelets" "Male_Bracelets" "Male" "Bracelets" $false $null
Export-Table "clothes_female_bracelets" "Female_Bracelets" "Female" "Bracelets" $false $null
Export-Table "clothes_bugs" "Bugs" "Bugs" "Bugs" $false $null

Write-Host "Done."
