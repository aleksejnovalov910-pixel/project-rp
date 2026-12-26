param(
    [Parameter(Mandatory = $true)]
    [string]$InputPath,
    [string]$OutputPath = "dotnet/resources/NeptuneEvo/Fractions/Models/GovFactionLockerClothesData.cs"
)

$factionNames = @{
    "EMS" = "EMS"
    "FIB" = "FIB"
    "LSSD (SHERIFF)" = "SHERIFF"
    "LSPD (POLICE)" = "POLICE"
    "SASPA (PRISON)" = "PRISON"
    "ARMY" = "ARMY"
}
$docCategories = @("Accessories", "BodyArmors", "Decals", "Glasses", "Hat", "Legs", "Masks", "None", "Shoes", "Tops", "Undershort")
$data = @{}
$fraction = ""
$gender = ""
$category = ""

foreach ($rawLine in Get-Content -LiteralPath $InputPath) {
    $line = $rawLine.Trim().TrimStart([char]0xFEFF)
    if ($factionNames.ContainsKey($line)) {
        $fraction = $factionNames[$line]
        $gender = ""
        continue
    }
    if (!$fraction) { continue }
    if ($docCategories -contains $line) {
        $category = $line
        continue
    }
    if ($line -match '^\* Drawable:\s*(\d+)\s*\|\s*Textures:\s*(.+)$') {
        $key = "$fraction/$gender/$category"
        if (!$data.ContainsKey($key)) {
            $data[$key] = [System.Collections.Generic.List[object]]::new()
        }
        $textures = [int[]]([regex]::Matches($matches[2], '\d+') | ForEach-Object { [int]$_.Value })
        $data[$key].Add([pscustomobject]@{ Drawable = [int]$matches[1]; Textures = $textures })
        continue
    }
    if ($line -and $gender -eq "") { $gender = "M"; continue }
    if ($line -and $gender -eq "M") { $gender = "F" }
}

$categorySpecs = @(
    [pscustomobject]@{ Doc = "Tops"; Component = "Tops"; DumpType = 11 }
    [pscustomobject]@{ Doc = "Undershort"; Component = "Undershort"; DumpType = 8 }
    [pscustomobject]@{ Doc = "Legs"; Component = "Legs"; DumpType = 4 }
    [pscustomobject]@{ Doc = "Shoes"; Component = "Shoes"; DumpType = 6 }
    [pscustomobject]@{ Doc = "None"; Component = "Torsos"; DumpType = 3 }
    [pscustomobject]@{ Doc = "BodyArmors"; Component = "BodyArmors"; DumpType = 9 }
    [pscustomobject]@{ Doc = "Decals"; Component = "Decals"; DumpType = 10 }
    [pscustomobject]@{ Doc = "Masks"; Component = "Masks"; DumpType = 1 }
    [pscustomobject]@{ Doc = "Hat"; Component = "Hat"; DumpType = 0 }
    [pscustomobject]@{ Doc = "Accessories"; Component = "Accessories"; DumpType = 7 }
    [pscustomobject]@{ Doc = "Glasses"; Component = "Glasses"; DumpType = -1 }
)

$lines = [System.Collections.Generic.List[string]]::new()
@(
    "using System.Collections.Generic;"
    "using NeptuneEvo.Chars;"
    ""
    "namespace NeptuneEvo.Fractions.Models"
    "{"
    "    // Generated from the government faction clothing document on 2026-07-14."
    "    // Source: https://docs.google.com/document/d/1AmSAZXgSJsAzfyQXS_ZuzjRLur7K6m1bKlWSJyW7w8M/"
    "    public static class GovFactionLockerClothesData"
    "    {"
    "        public class VariantDef"
    "        {"
    "            public int Drawable;"
    "            public int[] Textures;"
    ""
    "            public VariantDef(int drawable, params int[] textures)"
    "            {"
    "                Drawable = drawable;"
    "                Textures = textures != null && textures.Length > 0 ? textures : new[] { 0 };"
    "            }"
    "        }"
    ""
    "        public class CategoryDef"
    "        {"
    "            public ClothesComponent Component;"
    "            public int DumpType;"
    "            public VariantDef[] Variants;"
    "        }"
    ""
    "        private static readonly Dictionary<(Fractions Fraction, bool Gender), CategoryDef[]> Catalog = BuildCatalog();"
    ""
    "        public static bool TryGetCategories(Fractions fraction, bool gender, out CategoryDef[] categories)"
    "        {"
    "            categories = null;"
    "            if (!Catalog.TryGetValue((fraction, gender), out var cats) || cats == null || cats.Length == 0)"
    "                return false;"
    ""
    "            categories = cats;"
    "            return true;"
    "        }"
    ""
    "        private static Dictionary<(Fractions Fraction, bool Gender), CategoryDef[]> BuildCatalog()"
    "        {"
    "            var map = new Dictionary<(Fractions Fraction, bool Gender), CategoryDef[]>();"
    ""
) | ForEach-Object { $lines.Add($_) }

foreach ($factionName in @("EMS", "FIB", "SHERIFF", "POLICE", "PRISON", "ARMY")) {
    foreach ($genderName in @("M", "F")) {
        $genderValue = if ($genderName -eq "M") { "true" } else { "false" }
        $lines.Add("            map[(Fractions.$factionName, $genderValue)] = new[]")
        $lines.Add("            {")
        foreach ($spec in $categorySpecs) {
            $key = "$factionName/$genderName/$($spec.Doc)"
            if (!$data.ContainsKey($key)) { continue }
            $variants = $data[$key]
            $lines.Add("                Cat(ClothesComponent.$($spec.Component), $($spec.DumpType),")
            for ($index = 0; $index -lt $variants.Count; $index++) {
                $variant = $variants[$index]
                $textures = $variant.Textures -join ", "
                $ending = if ($index -lt $variants.Count - 1) { "," } else { ")," }
                $lines.Add("                    V($($variant.Drawable), $textures)$ending")
            }
        }
        $lines.Add("            };")
        $lines.Add("")
    }
}

@(
    "            return map;"
    "        }"
    ""
    "        private static CategoryDef Cat(ClothesComponent component, int dumpType, params VariantDef[] variants) =>"
    "            new CategoryDef { Component = component, DumpType = dumpType, Variants = variants };"
    ""
    "        private static VariantDef V(int drawable, params int[] textures) => new VariantDef(drawable, textures);"
    "    }"
    "}"
) | ForEach-Object { $lines.Add($_) }

$absoluteOutput = Join-Path (Get-Location) $OutputPath
[System.IO.File]::WriteAllLines($absoluteOutput, $lines, [System.Text.UTF8Encoding]::new($false))
Write-Output "Generated $($lines.Count) lines from $($data.Count) faction/gender/category groups."
