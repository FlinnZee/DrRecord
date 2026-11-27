#Requires -Version 5.1
<#
.SYNOPSIS
  Read-only check of the development environment for DrRecord. Changes nothing.

.DESCRIPTION
  Lists what is installed and what is missing for the toolchain described in
  docs/04-TECH-STACK.md and docs/13-ROADMAP.md (spike S0). Prints install hints
  but never installs anything. Exit code 1 if a required tool is missing.
#>

$ErrorActionPreference = 'Continue'
$results = New-Object System.Collections.Generic.List[object]

function Add-Result([string]$Check, [string]$Status, [string]$Detail, [string]$Hint) {
  $results.Add([pscustomobject]@{ Check = $Check; Status = $Status; Detail = $Detail; Hint = $Hint })
}

function Test-Tool([string]$Check, [string]$Command, [string[]]$VersionArgs, [bool]$Required, [string]$Hint) {
  $found = Get-Command $Command -ErrorAction SilentlyContinue
  if ($found) {
    $version = ''
    try { $version = (& $Command @VersionArgs 2>$null | Select-Object -First 1) } catch { }
    Add-Result $Check 'ok' ([string]$version) ''
  } else {
    $status = if ($Required) { 'MISSING' } else { 'optional' }
    Add-Result $Check $status '' $Hint
  }
}

# Operating system
$os = [System.Environment]::OSVersion.Version
$osOk = ($os.Major -ge 10 -and $os.Build -ge 19041)
$osStatus = if ($osOk) { 'ok' } else { 'MISSING' }
Add-Result 'Windows 10 build 19041+ or Windows 11' $osStatus ("{0}.{1}.{2}" -f $os.Major, $os.Minor, $os.Build) 'Windows Graphics Capture features need build 19041 or later'

# General tools
Test-Tool 'git'    'git'    @('--version') $true  'winget install Git.Git'
Test-Tool 'node'   'node'   @('-v')        $true  'winget install OpenJS.NodeJS.LTS'
Test-Tool 'pnpm'   'pnpm'   @('-v')        $true  'npm install -g pnpm'
Test-Tool 'cmake'  'cmake'  @('--version') $true  'winget install Kitware.CMake'

# Rust
Test-Tool 'rustup' 'rustup' @('--version') $true  'winget install Rustlang.Rustup'
Test-Tool 'rustc'  'rustc'  @('--version') $true  'Installed by rustup'
Test-Tool 'cargo'  'cargo'  @('--version') $true  'Installed by rustup'
Test-Tool 'cargo-deny'  'cargo-deny'  @('--version') $false 'cargo install cargo-deny'
Test-Tool 'cargo-nextest' 'cargo-nextest' @('--version') $false 'cargo install cargo-nextest'

# MSVC build tools and Windows SDK
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
if (Test-Path $vswhere) {
  $vsPath = & $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath 2>$null
  if ($vsPath) { Add-Result 'MSVC C++ build tools' 'ok' ([string]$vsPath) '' }
  else { Add-Result 'MSVC C++ build tools' 'MISSING' '' 'Install Visual Studio 2022 Build Tools with the "Desktop development with C++" workload' }
} else {
  Add-Result 'MSVC C++ build tools' 'MISSING' '' 'Install Visual Studio 2022 Build Tools with the "Desktop development with C++" workload'
}

$sdkRoot = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10\Include'
if (Test-Path $sdkRoot) {
  $sdk = Get-ChildItem $sdkRoot -Directory | Where-Object { $_.Name -match '^10\.' } | Sort-Object Name | Select-Object -Last 1
  if ($sdk) { Add-Result 'Windows 10/11 SDK' 'ok' $sdk.Name '' }
  else { Add-Result 'Windows 10/11 SDK' 'MISSING' '' 'Add the Windows 11 SDK in the Visual Studio installer' }
} else {
  Add-Result 'Windows 10/11 SDK' 'MISSING' '' 'Add the Windows 11 SDK in the Visual Studio installer'
}

# LLVM (needed by some binding generators)
$clang = Get-Command clang -ErrorAction SilentlyContinue
if (-not $clang -and (Test-Path 'C:\Program Files\LLVM\bin\clang.exe')) { $clang = 'C:\Program Files\LLVM\bin\clang.exe' }
if ($clang) { Add-Result 'LLVM (clang)' 'ok' '' '' } else { Add-Result 'LLVM (clang)' 'optional' '' 'winget install LLVM.LLVM' }

# WebView2 runtime (needed by the shell)
$wv2Keys = @(
  'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}',
  'HKLM:\SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}',
  'HKCU:\SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
)
$wv2 = $null
foreach ($key in $wv2Keys) {
  $p = Get-ItemProperty -Path $key -ErrorAction SilentlyContinue
  if ($p -and $p.pv) { $wv2 = $p.pv; break }
}
if ($wv2) { Add-Result 'WebView2 runtime' 'ok' ([string]$wv2) '' } else { Add-Result 'WebView2 runtime' 'MISSING' '' 'Install the Evergreen WebView2 Runtime' }

# FFmpeg (LGPL, shared) for the media library
if ($env:FFMPEG_DIR -and (Test-Path $env:FFMPEG_DIR)) {
  Add-Result 'FFMPEG_DIR' 'ok' $env:FFMPEG_DIR ''
} else {
  Add-Result 'FFMPEG_DIR' 'optional' '' 'Set FFMPEG_DIR to an LGPL-only shared FFmpeg build with headers (spike S0). It must not be built with the GPL or non-free options'
}
$ffmpeg = Get-Command ffmpeg -ErrorAction SilentlyContinue
if ($ffmpeg) {
  $conf = ''
  try { $conf = (& ffmpeg -hide_banner -buildconf 2>$null) -join ' ' } catch { }
  if ($conf -match '--enable-gpl' -or $conf -match '--enable-nonfree') {
    Add-Result 'ffmpeg build licence' 'WARNING' 'This ffmpeg on PATH is a GPL or non-free build. Do not ship it' 'Use an LGPL-only build for the product'
  } else {
    Add-Result 'ffmpeg build licence' 'ok' 'No GPL or non-free flags seen' ''
  }
}

# Hardware (informational)
try {
  $gpus = Get-CimInstance Win32_VideoController | ForEach-Object { $_.Name }
  Add-Result 'GPUs' 'info' ($gpus -join '; ') 'Hybrid GPU machines are a mandatory test case (spike S2)'
} catch { }

$results | Format-Table Check, Status, Detail -AutoSize -Wrap | Out-String -Width 200 | Write-Host

$hints = $results | Where-Object { $_.Hint -and $_.Status -ne 'ok' }
if ($hints) {
  Write-Host 'Hints' -ForegroundColor Cyan
  foreach ($h in $hints) { Write-Host ("  {0}: {1}" -f $h.Check, $h.Hint) }
}

$missing = @($results | Where-Object { $_.Status -eq 'MISSING' })
Write-Host ''
if ($missing.Count -gt 0) {
  Write-Host ("{0} required item(s) missing." -f $missing.Count) -ForegroundColor Yellow
  exit 1
} else {
  Write-Host 'All required items present.' -ForegroundColor Green
  exit 0
}
