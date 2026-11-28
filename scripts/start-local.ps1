$ErrorActionPreference = 'Stop'

$credentialPath = if ($env:TEST_CREDENTIALS_FILE) {
    $env:TEST_CREDENTIALS_FILE
} else {
    Join-Path $env:LOCALAPPDATA 'ts-appointment\manual-test-credentials.json'
}

if (-not (Test-Path -LiteralPath $credentialPath -PathType Leaf)) {
    throw "Local test credentials are missing at $credentialPath. Run npm run seed first."
}

$credentials = Get-Content -LiteralPath $credentialPath -Raw | ConvertFrom-Json
if ($credentials.database -ne 'appointment-app-test' -or -not $credentials.jwtSecret) {
    throw 'Credential file is invalid or is not for the isolated appointment-app-test database.'
}

$env:MONGO_URI = 'mongodb://127.0.0.1:27017/appointment-app-test'
$env:JWT_SECRET = $credentials.jwtSecret

Write-Host 'Starting API and React client against local MongoDB appointment-app-test.'
Write-Host 'API: http://localhost:9291  Client: http://localhost:3000'
npm run dev:services
if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}

