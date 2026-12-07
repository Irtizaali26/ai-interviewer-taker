# Runs the SmartPrep Android app on a connected phone (USB debugging) or the
# emulator, pointed at the backend on this PC.
#
#   .\run-mobile.ps1              -> phone on the same Wi-Fi (uses this PC's Wi-Fi IP)
#   .\run-mobile.ps1 -Emulator    -> Android emulator (uses 10.0.2.2)
#   .\run-mobile.ps1 -Release     -> builds an installable APK instead of running
#
# The backend must be running (start-dev.bat). The VAPI public key is read
# from interview-buddy-frontend/.env so it never has to be typed.

param(
    [switch]$Emulator,
    [switch]$Release,
    [string]$ApiUrl
)

$root = $PSScriptRoot
$app = Join-Path $root "smartprep-mobile"

if (-not $ApiUrl) {
    if ($Emulator) {
        $ApiUrl = "http://10.0.2.2:5000/api"
    } else {
        $ip = Get-NetIPAddress -AddressFamily IPv4 |
            Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" -and $_.PrefixOrigin -ne "WellKnown" } |
            Sort-Object -Property InterfaceMetric |
            Select-Object -First 1 -ExpandProperty IPAddress
        if (-not $ip) { Write-Host "Could not detect this PC's Wi-Fi IP. Pass -ApiUrl http://<ip>:5000/api" -ForegroundColor Red; exit 1 }
        $ApiUrl = "http://${ip}:5000/api"
    }
}

$envFile = Join-Path $root "interview-buddy-frontend\.env"
$vapiKey = ""
if (Test-Path $envFile) {
    $line = Get-Content $envFile | Where-Object { $_ -match "^VITE_VAPI_PUBLIC_KEY=" } | Select-Object -First 1
    if ($line) { $vapiKey = ($line -split "=", 2)[1].Trim() }
}
if (-not $vapiKey) { Write-Host "Warning: no VITE_VAPI_PUBLIC_KEY found - voice interviews will be disabled." -ForegroundColor Yellow }

Write-Host "SmartPrep mobile -> backend $ApiUrl" -ForegroundColor Cyan
if (-not $Emulator) {
    Write-Host "Phone and PC must be on the same Wi-Fi; allow Node.js through Windows Firewall if asked." -ForegroundColor DarkGray
}

Set-Location -LiteralPath $app
$defines = @("--dart-define=API_URL=$ApiUrl", "--dart-define=VAPI_PUBLIC_KEY=$vapiKey")

if ($Release) {
    flutter build apk --release @defines
    Write-Host ""
    Write-Host "APK: $app\build\app\outputs\flutter-apk\app-release.apk" -ForegroundColor Green
} else {
    flutter run @defines
}
