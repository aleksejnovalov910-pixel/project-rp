# Safe RAGE boot. Refuses start if 22005/22006 already taken (avoids HTTP crash).
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$confPath = Join-Path $root "conf.json"

function Set-ConfBool([string]$key, [bool]$val) {
  $lit = if ($val) { "true" } else { "false" }
  $raw = [IO.File]::ReadAllText($confPath)
  $raw2 = [regex]::Replace($raw, ('("' + [regex]::Escape($key) + '"\s*:\s*)(true|false)'), ('${1}' + $lit))
  [IO.File]::WriteAllText($confPath, $raw2, (New-Object System.Text.UTF8Encoding $false))
}

$existing = Get-Process ragemp-server -ErrorAction SilentlyContinue
if ($existing) {
  Write-Host ("ALREADY RUNNING pid=" + (($existing | ForEach-Object { $_.Id }) -join ","))
  Write-Host "Stop it first: taskkill /F /IM ragemp-server.exe"
  exit 2
}
if (netstat -ano | Select-String "22005|22006") {
  Write-Host "PORTS 22005/22006 BUSY - kill the holder, then retry"
  netstat -ano | Select-String "22005|22006"
  exit 3
}

Set-ConfBool "announce" $true
Set-ConfBool "create-fastdl-snapshot" $false
Set-ConfBool "disable-client-packages-ram-cache" $false

Add-Type -TypeDefinition @"
using System; using System.Runtime.InteropServices;
public class RageStart {
  [StructLayout(LayoutKind.Sequential)] public struct SI { public int cb; public IntPtr a,b,c; public int d,e,f,g,h,i,j,k; public short l,m; public IntPtr n,o,p,q; }
  [StructLayout(LayoutKind.Sequential)] public struct PI { public IntPtr hProcess, hThread; public int dwProcessId, dwThreadId; }
  [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
  public static extern bool CreateProcess(string app, string cmd, IntPtr pa, IntPtr ta, bool inherit, uint flags, IntPtr env, string dir, ref SI si, out PI pi);
  [DllImport("kernel32.dll")] public static extern bool CloseHandle(IntPtr h);
  public static int Go(string exe, string dir) {
    var si = new SI(); si.cb = Marshal.SizeOf(si); PI pi;
    bool ok = CreateProcess(exe, null, IntPtr.Zero, IntPtr.Zero, false, 0x00000008u|0x00000200u, IntPtr.Zero, dir, ref si, out pi);
    if (!ok) return -Marshal.GetLastWin32Error();
    int id=pi.dwProcessId; CloseHandle(pi.hThread); CloseHandle(pi.hProcess); return id;
  }
}
"@

$exe = Join-Path $root "ragemp-server.exe"
$pidR = [RageStart]::Go($exe, $root)
Write-Host "started pid=$pidR"
$i = 0
while ($i -lt 48) {
  Start-Sleep -Seconds 5
  $i = $i + 1
  if (-not (Get-Process -Id $pidR -ErrorAction SilentlyContinue)) { throw "server died during boot" }
  $udp = [bool](netstat -ano | Select-String "22005")
  $http = [bool](netstat -ano | Select-String "22006")
  if ($udp -and $http) {
    Write-Host "UP pid=$pidR ports 22005+22006 OK"
    exit 0
  }
}
throw "timeout waiting for ports"