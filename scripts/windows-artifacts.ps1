$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$tauri = Join-Path $root 'apps/desktop/src-tauri'
$build = Join-Path $tauri 'target/release'
$config = Get-Content -LiteralPath (Join-Path $tauri 'tauri.conf.json') -Raw | ConvertFrom-Json
$version = $config.version
$base = "Z-Connect-$version-Windows-x64"
$output = Join-Path $root 'release-output'
if ($env:ZCONNECT_ARTIFACT_VARIANT) {
    if ($env:ZCONNECT_ARTIFACT_VARIANT -notmatch '^[a-z0-9-]+$') { throw 'Invalid artifact variant.' }
    $output = Join-Path $output $env:ZCONNECT_ARTIFACT_VARIANT
}
$installer = @(Get-ChildItem -LiteralPath (Join-Path $build 'bundle/nsis') -Filter "*_${version}_x64-setup.exe")
if ($installer.Count -ne 1) { throw 'Expected a single x64 NSIS installer.' }
$dependencyNotices = Join-Path $tauri 'license-assets/DEPENDENCY_LICENSES.txt'
if (!(Test-Path -LiteralPath $dependencyNotices -PathType Leaf)) { throw 'Build the native package to generate dependency license notices first.' }
$installPath = Join-Path $output "$base-Setup.exe"
$zipPath = Join-Path $output "$base-Portable.zip"
$tempRoot = (Resolve-Path -LiteralPath ([IO.Path]::GetTempPath())).Path.TrimEnd([IO.Path]::DirectorySeparatorChar, [IO.Path]::AltDirectorySeparatorChar)
$portable = Join-Path $tempRoot ("z-connect-portable-" + [Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $output, $portable -Force | Out-Null
try {
    Copy-Item -LiteralPath (Join-Path $build 'z-connect.exe') -Destination (Join-Path $portable 'Z-CONNECT.exe')
    foreach ($name in 'LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md', 'TRADEMARKS.md', 'ENGINE_SETUP.md') {
        Copy-Item -LiteralPath (Join-Path $root $name) -Destination $portable
    }
    $licenses = Join-Path $portable 'licenses'
    $dependencies = Join-Path $licenses 'dependencies'
    New-Item -ItemType Directory -Path $licenses, $dependencies | Out-Null
    Copy-Item -LiteralPath (Join-Path $root 'licenses/upstream') -Destination $licenses -Recurse
    Copy-Item -LiteralPath $dependencyNotices -Destination $dependencies
    Compress-Archive -Path (Join-Path $portable '*') -DestinationPath $zipPath -Force
    Copy-Item -LiteralPath $installer[0].FullName -Destination $installPath -Force
} finally {
    $resolved = Get-Item -LiteralPath (Resolve-Path -LiteralPath $portable).Path
    $isReparsePoint = $resolved.Attributes -band [IO.FileAttributes]::ReparsePoint
    if ($resolved.Parent.FullName -ieq $tempRoot -and $resolved.Name -like 'z-connect-portable-*' -and !$isReparsePoint) {
        Remove-Item -LiteralPath $resolved.FullName -Recurse -Force
    }
}
$hashes = foreach ($artifact in Get-Item -LiteralPath $installPath, $zipPath) {
    $sha = [System.Security.Cryptography.SHA256]::Create()
    $stream = $artifact.OpenRead()
    try {
        [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-', '').ToLowerInvariant() + '  ' + $artifact.Name
    } finally {
        $stream.Dispose()
        $sha.Dispose()
    }
}
$hashes | Set-Content -LiteralPath (Join-Path $output 'SHA256SUMS.txt') -Encoding ascii
$hashes
