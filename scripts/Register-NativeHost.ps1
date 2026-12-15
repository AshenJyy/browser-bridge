[CmdletBinding()]
param(
    [string]$DataDirectory = $(if ($env:BROWSER_BRIDGE_DATA_DIR) { $env:BROWSER_BRIDGE_DATA_DIR } else { Join-Path $env:USERPROFILE '.browser-bridge' }),
    [ValidateRange(1024,65535)][int]$Port = $(if ($env:BROWSER_BRIDGE_PORT) { [int]$env:BROWSER_BRIDGE_PORT } else { 9224 }),
    [switch]$Uninstall,
    [ValidateNotNullOrEmpty()][string]$DryRunDirectory
)
$ErrorActionPreference = 'Stop'
$hostName = 'com.ashenjyy.browser_bridge'
$hostDir = if ($DryRunDirectory) { [IO.Path]::GetFullPath($DryRunDirectory) } else { Join-Path $env:USERPROFILE '.browser-bridge\native' }
$manifestPath = Join-Path $hostDir "$hostName.json"
$keys = @("Software\Microsoft\Edge\NativeMessagingHosts\$hostName", "Software\Google\Chrome\NativeMessagingHosts\$hostName")

if ($Uninstall) {
    if ($DryRunDirectory) { return }
    foreach ($key in $keys) {
        $registered = [Microsoft.Win32.Registry]::GetValue("HKEY_CURRENT_USER\$key", '', $null)
        if ($registered -eq $manifestPath) { [Microsoft.Win32.Registry]::CurrentUser.DeleteSubKey($key, $false) }
    }
    return
}

# Publish complete configuration files only. Do not rewrite unchanged settings at every host startup.
function Write-BridgeJson([string]$Path, $Value) {
    $json = ConvertTo-Json -InputObject $Value -Compress
    if ([IO.File]::Exists($Path) -and [IO.File]::ReadAllText($Path) -ceq $json) { return }
    $temp = "$Path.$PID.tmp"
    [IO.File]::WriteAllText($temp, $json, [Text.UTF8Encoding]::new($false))
    if ([IO.File]::Exists($Path)) { [IO.File]::Replace($temp, $Path, [NullString]::Value) }
    else { [IO.File]::Move($temp, $Path) }
}

$DataDirectory = [IO.Path]::GetFullPath($DataDirectory)
if ($DataDirectory -notmatch '^[a-z]:\\') { throw 'Automatic pairing requires a local data directory.' }
$source = Join-Path $PSScriptRoot 'NativeHost.cs'
$sha = [Security.Cryptography.SHA256]::Create()
try { $version = [BitConverter]::ToString($sha.ComputeHash([IO.File]::ReadAllBytes($source)), 0, 8).Replace('-', '') }
finally { $sha.Dispose() }
$exe = Join-Path $hostDir "browser-bridge-$version.exe"

# DSH and Antigravity may start together. A source-specific name also avoids replacing an in-use executable.
$mutex = [Threading.Mutex]::new($false, "Local\$hostName-$([Security.Principal.WindowsIdentity]::GetCurrent().User.Value)")
$locked = $false
try {
    try { $locked = $mutex.WaitOne(15000) } catch [Threading.AbandonedMutexException] { $locked = $true }
    if (-not $locked) { throw 'Timed out waiting for Browser Bridge registration.' }
    [IO.Directory]::CreateDirectory($hostDir) | Out-Null
    if (-not [IO.File]::Exists($exe)) {
        $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe'
        if (-not [IO.File]::Exists($compiler)) { throw 'Install .NET Framework 4 to enable automatic pairing.' }
        $buildPath = Join-Path $hostDir "build-$PID.exe"
        & $compiler /nologo /target:exe /optimize+ /reference:System.Web.Extensions.dll "/out:$buildPath" $source
        if ($LASTEXITCODE -ne 0) { throw 'Failed to compile Browser Bridge native messaging host.' }
        [IO.File]::Move($buildPath, $exe)
    }
    Write-BridgeJson (Join-Path $hostDir 'native-settings.json') ([ordered]@{ dataDir = $DataDirectory; port = $Port })
    Write-BridgeJson $manifestPath ([ordered]@{
        name = $hostName
        description = 'Browser Bridge local pairing'
        path = $exe
        type = 'stdio'
        allowed_origins = @('chrome-extension://foimmcmclfbdhiiahjkdmmdnmmpnnbio/')
    })
    if ($DryRunDirectory) { return }
    foreach ($key in $keys) {
        $registered = [Microsoft.Win32.Registry]::GetValue("HKEY_CURRENT_USER\$key", '', $null)
        if ($registered -ne $manifestPath) {
            [Microsoft.Win32.Registry]::SetValue("HKEY_CURRENT_USER\$key", '', $manifestPath, [Microsoft.Win32.RegistryValueKind]::String)
        }
    }
} finally {
    if ($locked) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
