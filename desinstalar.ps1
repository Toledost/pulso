# Desinstala Pulso. Los datos no se borran: se mueven a Documentos.
# Se abre con desinstalar.bat. Va SIN tildes, igual que instalar.ps1.
param(
  [string]$Carpeta = $env:PULSO_CARPETA,
  [string]$Respaldo = [Environment]::GetFolderPath('MyDocuments'),
  [switch]$SinPreguntas
)
$ErrorActionPreference = 'Stop'

function Remove-Accesos($carpeta) {
  $shell = New-Object -ComObject WScript.Shell
  foreach ($lugar in 'Desktop', 'Startup') {
    foreach ($lnk in Get-ChildItem ([Environment]::GetFolderPath($lugar)) -Filter '*Pulso*.lnk') {
      if ($shell.CreateShortcut($lnk.FullName).TargetPath -like "$carpeta\*") { Remove-Item $lnk.FullName }
    }
  }
}

try {
  if (-not $Carpeta) { throw 'Abrilo con desinstalar.bat.' }
  $Carpeta = [IO.Path]::GetFullPath($Carpeta).TrimEnd('\')
  if (-not (Test-Path "$Carpeta\backend\src\server.js")) { throw "$Carpeta no es una instalacion de Pulso." }
  if (Test-Path "$Carpeta\.git") { throw "$Carpeta es la carpeta de desarrollo (tiene .git), no una instalacion." }

  if (Test-Path "$Carpeta\node\node.exe") { $env:Path = "$Carpeta\node;$env:Path" }

  Write-Host "Se va a desinstalar Pulso de $Carpeta" -ForegroundColor Cyan
  Write-Host "Los datos se guardan en $Respaldo"
  if (-not $SinPreguntas -and (Read-Host 'Continuar? (s/n)') -ne 's') { return }

  Push-Location $Carpeta
  try { node backend\src\lanzar.js --detener | Out-Host } finally { Pop-Location }
  Start-Sleep -Seconds 2

  if (Test-Path "$Carpeta\data") {
    $destino = Join-Path $Respaldo "Pulso-datos-$(Get-Date -Format 'yyyy-MM-dd_HHmmss')"
    robocopy "$Carpeta\data" "$destino" /E /R:2 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { throw 'No se pudieron guardar los datos. No se borro nada.' }
    foreach ($f in Get-ChildItem "$Carpeta\data" -Recurse -File) {
      $copia = $destino + $f.FullName.Substring("$Carpeta\data".Length)
      if (-not (Test-Path $copia) -or (Get-Item $copia).Length -ne $f.Length) {
        throw "No se guardo bien $($f.Name). No se borro nada."
      }
    }
    Write-Host "Datos guardados en $destino" -ForegroundColor Green
  }

  Set-Location $env:USERPROFILE
  Remove-Accesos $Carpeta
  $registro = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Pulso'
  if ((Get-ItemProperty $registro -ErrorAction SilentlyContinue).InstallLocation -ieq $Carpeta) { Remove-Item $registro }
  if (-not $SinPreguntas -and (Get-NetFirewallRule -DisplayName Pulso -ErrorAction SilentlyContinue)) {
    try {
      Start-Process powershell -Verb RunAs -WindowStyle Hidden -Wait -ArgumentList '-NoProfile', '-Command', 'Remove-NetFirewallRule -DisplayName Pulso'
    } catch { Write-Host 'Quedo la regla "Pulso" en el Firewall. No molesta.' -ForegroundColor Yellow }
  }
  Remove-Item $Carpeta -Recurse -Force
  Write-Host "`nListo, Pulso se desinstalo." -ForegroundColor Green
} catch {
  Write-Host "`nNo se pudo completar: $($_.Exception.Message)" -ForegroundColor Red
  if ($SinPreguntas) { exit 1 }
}
if (-not $SinPreguntas) { Read-Host 'Enter para cerrar' | Out-Null }
