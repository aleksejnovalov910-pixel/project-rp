#Requires -RunAsAdministrator
$ErrorActionPreference = 'Stop'

$exePath = 'C:\Users\sanak\Desktop\Liferp\ragemp-server.exe'

$portRules = @(
    @{ DisplayName = 'LIFE5RP RAGE Port 22005 TCP'; Port = 22005; Protocol = 'TCP' },
    @{ DisplayName = 'LIFE5RP RAGE Port 22005 UDP'; Port = 22005; Protocol = 'UDP' },
    @{ DisplayName = 'LIFE5RP RAGE Port 22006 TCP'; Port = 22006; Protocol = 'TCP' }
)

foreach ($rule in $portRules) {
    $existing = Get-NetFirewallRule -DisplayName $rule.DisplayName -ErrorAction SilentlyContinue
    if ($existing) {
        Set-NetFirewallRule -DisplayName $rule.DisplayName -Enabled True -Action Allow -Profile Any
    } else {
        New-NetFirewallRule `
            -DisplayName $rule.DisplayName `
            -Direction Inbound `
            -Action Allow `
            -Protocol $rule.Protocol `
            -LocalPort $rule.Port `
            -Profile Any `
            -Enabled True | Out-Null
    }
}

$exeRuleName = 'LIFE5RP ragemp-server.exe'
$existingExe = Get-NetFirewallRule -DisplayName $exeRuleName -ErrorAction SilentlyContinue
if ($existingExe) {
    Set-NetFirewallRule -DisplayName $exeRuleName -Enabled True -Action Allow -Profile Any
} else {
    New-NetFirewallRule `
        -DisplayName $exeRuleName `
        -Direction Inbound `
        -Action Allow `
        -Program $exePath `
        -Profile Any `
        -Enabled True | Out-Null
}

Write-Host 'Firewall rules applied:'
Get-NetFirewallRule -DisplayName 'LIFE5RP*' |
    Select-Object DisplayName, Enabled, Direction, Action |
    Format-Table -AutoSize

Write-Host ''
Write-Host 'Listening ports:'
netstat -ano | findstr "22005 22006"
