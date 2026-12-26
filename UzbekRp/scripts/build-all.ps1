$ErrorActionPreference = "Continue"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)

Write-Host "==> src_client" -ForegroundColor Cyan
Push-Location (Join-Path $root "src_client")
npm run build
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "src_client build failed" }
Pop-Location

Write-Host "==> src_cef" -ForegroundColor Cyan
Push-Location (Join-Path $root "src_cef")
$env:NODE_ENV = "production"
npm run build
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "src_cef build failed" }
Pop-Location
$ErrorActionPreference = "Stop"

Write-Host "==> sync lifehud loader.js" -ForegroundColor Cyan
Copy-Item (Join-Path $root "src_cef\src\lifehud\loader.js") (Join-Path $root "client_packages\interface\lifehud\loader.js") -Force

Write-Host "==> NeptuneEvo (server)" -ForegroundColor Cyan
$dotnetCmd = "dotnet"
if (-not (Get-Command dotnet -ErrorAction SilentlyContinue)) {
    $localSdk = Join-Path $root "tools\dotnet-sdk-3.1\dotnet.exe"
    if (Test-Path $localSdk) { $dotnetCmd = $localSdk }
}
# There is no .sln here — pointing at one made this step fail with MSB1009 while the
# script kept going, so the server DLL silently stayed at its previous build.
& $dotnetCmd build (Join-Path $root "dotnet\resources\NeptuneEvo\NeptuneEvo.csproj") -c Debug /p:Platform=x64 /p:WarningLevel=4
if ($LASTEXITCODE -ne 0) { throw "NeptuneEvo build failed" }

Write-Host ""
Write-Host "==> verify artifacts" -ForegroundColor Cyan
$checks = @(
    @{ Path = "client_packages\main.js"; Pattern = "holsterHands" },
    @{ Path = "client_packages\interface\build\bundle.js"; Pattern = "furniture_shop" },
    @{ Path = "client_packages\interface\lifehud\Inventory\inventory.js"; Pattern = "lifehud118" },
    @{ Path = "client_packages\interface\local.html"; Pattern = "portbox7" },
    @{ Path = "dotnet\resources\NeptuneEvo\bin\x64\Debug\netcoreapp3.1\NeptuneEvo.dll"; Pattern = "holsterHands" }
)
foreach ($c in $checks) {
    $full = Join-Path $root $c.Path
    if (-not (Test-Path $full)) {
        Write-Host "  MISSING: $($c.Path)" -ForegroundColor Red
        continue
    }
    $hit = Select-String -Path $full -Pattern $c.Pattern -Quiet -ErrorAction SilentlyContinue
    $ts = (Get-Item $full).LastWriteTime.ToString("yyyy-MM-dd HH:mm:ss")
    if ($hit) {
        Write-Host "  OK [$ts] $($c.Path) -> $($c.Pattern)" -ForegroundColor Green
    } else {
        Write-Host "  FAIL [$ts] $($c.Path) -> $($c.Pattern)" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Done. Restart RAGE server from: $root" -ForegroundColor Green
Write-Host "After client_packages changes: restart the server and use the new CDN deployment process." -ForegroundColor Yellow
Write-Host "CEF: client_packages\interface\local.html (portbox7, inventory lifehud118)" -ForegroundColor Yellow
Write-Host "In-game check: open inventory, F8 -> window.__lifeHudInventoryBuild" -ForegroundColor Yellow
