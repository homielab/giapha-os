# Builds the Microsoft Store package on Windows (Windows PowerShell 5.1, ASCII only):
#   src-tauri/msix/build-msix.ps1            -> src-tauri/target/msix/GiaPhaOS_<version>_x64.msix
#   src-tauri/msix/build-msix.ps1 -Install   also installs a copy and starts it (as administrator)
#
# The package holds the program of a plain `tauri build`: without the self-update feature,
# because the Store updates it. It isn't signed: the Store signs what it publishes.
#
# -Install signs a copy with a certificate made here, trusts that certificate on this
# computer, installs the copy, checks that the app opens its window and its data folder,
# and removes all of it again.
param([switch]$Install)

$ErrorActionPreference = "Stop"
$root = (Resolve-Path "$PSScriptRoot/../..").Path
$target = Join-Path $root "src-tauri/target"
$out = Join-Path $target "msix"
$layout = Join-Path $out "layout"

# The newest Windows SDK's copy of a tool.
function SdkTool($name) {
    $tool = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\$name" -ErrorAction SilentlyContinue |
        Sort-Object { [version]$_.Directory.Parent.Name } | Select-Object -Last 1
    if (-not $tool) { throw "$name not found: install the Windows SDK" }
    $tool.FullName
}

function Run($exe) {
    & $exe @args
    if ($LASTEXITCODE -ne 0) { throw "$exe failed with code $LASTEXITCODE" }
}

$appVersion = ([IO.File]::ReadAllText((Join-Path $root "package.json")) | ConvertFrom-Json).version

Push-Location $root
try { Run bun run tauri build --no-bundle --ci } finally { Pop-Location }

$exe = Join-Path $target "release/giapha-os.exe"
if ([Text.Encoding]::ASCII.GetString([IO.File]::ReadAllBytes($exe)).Contains("latest.json")) {
    throw "The Store's program still looks for updates by itself"
}

if (Test-Path $out) { Remove-Item $out -Recurse -Force }
New-Item -ItemType Directory -Path (Join-Path $layout "Assets") | Out-Null
Copy-Item $exe $layout
Copy-Item (Join-Path $PSScriptRoot "Assets/*.png") (Join-Path $layout "Assets")

# Four numbers; the Store keeps the last one for itself.
$source = Join-Path $PSScriptRoot "AppxManifest.xml"
$manifest = [IO.File]::ReadAllText($source).Replace("{VERSION}", "$appVersion.0")
$identity = ([xml]$manifest).Package.Identity
[IO.File]::WriteAllText((Join-Path $layout "AppxManifest.xml"), $manifest, (New-Object Text.UTF8Encoding $false))

$msix = Join-Path $out "GiaPhaOS_${appVersion}_x64.msix"
Run (SdkTool "makeappx.exe") pack /o /d $layout /p $msix
Write-Host "Built $msix as $($identity.Name) $appVersion.0, $($identity.Publisher)"

if (-not $Install) { return }

$copy = Join-Path $out "test-signed.msix"
$cer = Join-Path $out "test.cer"
Copy-Item $msix $copy
# Windows installs a package only when its signer is the manifest's publisher.
$cert = New-SelfSignedCertificate -Type Custom -Subject $identity.Publisher -FriendlyName "Gia Pha OS MSIX test" `
    -KeyUsage DigitalSignature -CertStoreLocation "Cert:\CurrentUser\My" `
    -TextExtension @("2.5.29.37={text}1.3.6.1.5.5.7.3.3", "2.5.29.19={text}")
$trusted = $null
$app = $null
try {
    Export-Certificate -Cert $cert -FilePath $cer | Out-Null
    $trusted = Import-Certificate -FilePath $cer -CertStoreLocation "Cert:\LocalMachine\TrustedPeople"
    Run (SdkTool "signtool.exe") sign /fd SHA256 /sha1 $cert.Thumbprint $copy
    Add-AppxPackage -Path $copy
    $package = Get-AppxPackage -Name $identity.Name
    if (-not $package) { throw "The package didn't install" }
    Write-Host "Installed $($package.PackageFullName)"

    Start-Process "shell:AppsFolder\$($package.PackageFamilyName)!GiaPhaOS"
    # The window's name, "Gia Pha OS" with its accent.
    $title = "Gia Ph$([char]0x1EA3) OS"
    # Windows may keep what a packaged app creates under AppData to that app.
    $data = @(
        "$env:LOCALAPPDATA\Packages\$($package.PackageFamilyName)\LocalCache\Roaming\com.homielab.giaphaos\trees",
        "$env:APPDATA\com.homielab.giaphaos\trees"
    )
    $deadline = (Get-Date).AddSeconds(30)
    do {
        Start-Sleep -Milliseconds 500
        $app = Get-Process giapha-os -ErrorAction SilentlyContinue |
            Where-Object { $_.Path -and $_.Path.StartsWith($package.InstallLocation, [StringComparison]::OrdinalIgnoreCase) } |
            Select-Object -First 1
        if ($app) { $app.Refresh() }
        $folder = $data | Where-Object { Test-Path $_ } | Select-Object -First 1
        $ready = $app -and $app.MainWindowTitle -eq $title -and $folder
    } until ($ready -or (Get-Date) -gt $deadline)
    if (-not $app) { throw "The installed app didn't start" }
    if ($app.MainWindowTitle -ne $title) { throw "The app runs, but its window is '$($app.MainWindowTitle)'" }
    if (-not $folder) { throw "The app runs, but made no data folder" }
    Write-Host "Started from the package; its data is in $folder"
}
finally {
    if ($app) { Stop-Process -Id $app.Id -ErrorAction SilentlyContinue; $app.WaitForExit(10000) | Out-Null }
    Get-AppxPackage -Name $identity.Name | Remove-AppxPackage
    if ($trusted) { Remove-Item "Cert:\LocalMachine\TrustedPeople\$($trusted.Thumbprint)" }
    Remove-Item "Cert:\CurrentUser\My\$($cert.Thumbprint)"
    Remove-Item $copy, $cer -ErrorAction SilentlyContinue
}
