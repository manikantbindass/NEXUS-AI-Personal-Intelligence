# Use from repo root with a disposable, initialized Compose database and .venv.
$ErrorActionPreference = "Stop"
$project = "nexus-phase12-verify1220"
$envfile = ".venv/phase12-verify/.env"
$dc = @("--env-file",$envfile,"-p",$project,"-f","compose.yaml","-f","compose.pgvector.yaml")
$port = docker compose @dc port db 5432
if ($port -ne "127.0.0.1:55438") {throw "Expected the isolated verification project"}
Get-Content $envfile | ForEach-Object {
    if ($_ -match '^([A-Z_]+)=(.*)$') {[Environment]::SetEnvironmentVariable($Matches[1],$Matches[2],"Process")}
}
if ($env:POSTGRES_HOST -ne "127.0.0.1" -or $env:POSTGRES_PORT -ne "55438" -or $env:POSTGRES_DB -ne "nexus") {throw "Unexpected database"}
$python = (Resolve-Path .venv/Scripts/python.exe).Path
function Invoke-DrillPython {
    Push-Location backend
    try {
        & $python -m tests.recovery_drill
        if ($LASTEXITCODE) {throw "Verification failed"}
    } finally { Pop-Location }
}
$env:NEXUS_DRILL = "seed"
Invoke-DrillPython
docker compose @dc exec -T db pg_dump -U postgres -d nexus '--exclude-schema=browser_*' '--exclude-schema=test_*' --format=custom --file=/tmp/verification.dump
if ($LASTEXITCODE) {throw "Backup failed"}
docker compose @dc exec -T db createdb -U postgres -O nexus nexus_restore
if ($LASTEXITCODE) {throw "Restore target must be new"}
docker compose @dc exec -T db pg_restore -U postgres --exit-on-error --single-transaction --dbname=nexus_restore /tmp/verification.dump
if ($LASTEXITCODE) {throw "Restore failed"}
$env:POSTGRES_DB = "nexus_restore"
$env:NEXUS_DRILL = "restore"
Invoke-DrillPython
