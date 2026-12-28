# Runs start.bat in a fresh folder and checks that the page comes up.
param([string]$Case = 'plain')
$ErrorActionPreference = 'Stop'
$name = if ($Case -eq 'spaces-and-parens') { "streamsim v1 (1) & it's mine" } else { 'StreamSim' }
$dir = Join-Path $env:RUNNER_TEMP $name
New-Item -ItemType Directory -Force $dir | Out-Null
if ($Case -eq 'inside-zip') { Copy-Item start.bat $dir }   # what Windows does when you double-click it inside the zip
else { foreach ($p in 'server.js','start.bat','public','plugins','desktop','README.md','LICENSE') { Copy-Item $p $dir -Recurse } }
Write-Host "ffmpeg on PATH: $((Get-Command ffmpeg -ErrorAction SilentlyContinue).Source)"
# Leave out ffmpeg (and node when asked), like a normal PC
$keep = $env:PATH -split ';' | Where-Object { $_ -and -not (Test-Path (Join-Path $_ 'ffmpeg.exe')) -and ($Case -ne 'no-node' -or -not (Test-Path (Join-Path $_ 'node.exe'))) }
$env:PATH = $keep -join ';'
$log = Join-Path $env:RUNNER_TEMP 'out.txt'
$in = Join-Path $env:RUNNER_TEMP 'in.txt'; "`r`n`r`n`r`n" | Set-Content $in
$start = { Start-Process -FilePath (Join-Path $dir 'start.bat') -WorkingDirectory $env:RUNNER_TEMP -RedirectStandardOutput $log -RedirectStandardError "$log.err" -RedirectStandardInput $in -PassThru -WindowStyle Hidden }
$clock = [Diagnostics.Stopwatch]::StartNew()
$p = & $start
$status = $null
foreach ($i in 1..120) {
  Start-Sleep -Milliseconds 500
  try { $status = Invoke-RestMethod http://127.0.0.1:8787/api/status -TimeoutSec 2; break } catch {}
  if ($p.HasExited) { break }
}
$opened = $clock.Elapsed.TotalSeconds
if ($status) { foreach ($i in 1..150) { $status = Invoke-RestMethod http://127.0.0.1:8787/api/status; if ($status.ingest -eq 'waiting') { Start-Sleep 5; $status = Invoke-RestMethod http://127.0.0.1:8787/api/status; break }; Start-Sleep 2 } }
Write-Host "page up after $([int]$opened)s, OBS ready after $([int]$clock.Elapsed.TotalSeconds)s"
Write-Host '--- window text'; Get-Content $log -ErrorAction SilentlyContinue; Get-Content "$log.err" -ErrorAction SilentlyContinue
Write-Host '--- status'; $status | ConvertTo-Json
if ($Case -eq 'inside-zip') {
  if ((Get-Content $log -Raw) -notmatch 'Extract All') { throw 'no helpful message when run from inside the zip' }
} else {
  if (-not $status) { throw 'StreamSim did not start' }
  if ($status.ingest -ne 'waiting') { throw "OBS listener is not ready: $($status.lastError)" }
  # Use it like a person: demo game, chat, settings, then a real stream the way OBS sends one
  pip install -q playwright
  $env:FFMPEG = Join-Path $env:LOCALAPPDATA 'StreamSim\ffmpeg.exe'
  python tests/use_app.py
  if ($LASTEXITCODE) { throw 'the app did not work' }
}
Write-Host 'OK'
