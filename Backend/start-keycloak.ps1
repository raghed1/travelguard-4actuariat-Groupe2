param([string]$KeycloakHome = "$env:LOCALAPPDATA\TravelGuard\keycloak-26.4.7")
$ErrorActionPreference = "Stop"
$kc = Join-Path $KeycloakHome "bin\kc.bat"
if (!(Test-Path -LiteralPath $kc)) { throw "Missing bin\kc.bat in $KeycloakHome" }
$source = Join-Path $PSScriptRoot "microservices\ms-reclamations\keycloak\travelguard-realm.json"
$imports = Join-Path $KeycloakHome "data\import"
New-Item -ItemType Directory -Force -Path $imports | Out-Null
Copy-Item -LiteralPath $source -Destination $imports -Force
# Use a dedicated local database so existing realms are preserved.
Push-Location -LiteralPath $KeycloakHome
$previousUrl = $env:KC_DB_URL
try {
    $env:KC_DB_URL = "jdbc:h2:file:./data/travelguard-dev;NON_KEYWORDS=VALUE"
    & $kc start-dev --http-host=127.0.0.1 --http-port=8180 --hostname=http://localhost:8180 --import-realm
    if ($LASTEXITCODE) { throw "Keycloak exited with code $LASTEXITCODE" }
} finally {
    $env:KC_DB_URL = $previousUrl
    Pop-Location
}
