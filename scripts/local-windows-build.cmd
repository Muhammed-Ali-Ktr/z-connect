@echo off
setlocal
cd /d "%~dp0.."
if exist "%CD%\.build-tools\cargo\bin\cargo.exe" (
    set "RUSTUP_HOME=%CD%\.build-tools\rustup"
    set "CARGO_HOME=%CD%\.build-tools\cargo"
    set "PATH=%CD%\.build-tools\cargo\bin;%PATH%"
)
if not defined VCToolsInstallDir (
    for /f "usebackq delims=" %%i in (`"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do (
        call "%%i\VC\Auxiliary\Build\vcvars64.bat"
    )
)
if not defined WindowsSdkDir if exist "%ProgramFiles(x86)%\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat" (
    call "%ProgramFiles(x86)%\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
)
if not defined WindowsSdkDir exit /b 1
if /i "%~1"=="hardware" (
    cargo test --locked --manifest-path apps/desktop/src-tauri/Cargo.toml live_device_round_trip -- --ignored
    if errorlevel 1 exit /b 1
    exit /b 0
)
cargo test --locked --manifest-path apps/desktop/src-tauri/Cargo.toml
if errorlevel 1 exit /b 1
if /i "%~1"=="test" exit /b 0
call npm.cmd run bundle -- --bundles nsis
if errorlevel 1 exit /b 1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/windows-artifacts.ps1
