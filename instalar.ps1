# Instala o actualiza Pulso. Se puede correr las veces que haga falta:
# nunca toca data\ ni un .env existente.
#
# Este archivo va SIN tildes: PowerShell 5.1 lee mal los .ps1 en UTF-8 sin BOM.
param(
  [string]$Carpeta,
  [string]$NombreClinica,
  [string]$ClaveSoporte,
  [string]$AdminUsuario,
  [string]$AdminNombre,
  [string]$AdminPassword,
  [string]$Backup,
  [ValidateSet('', 's', 'n')][string]$Demo,
  [ValidateSet('', 's', 'n')][string]$Red,
  [switch]$SinPreguntas,
  [switch]$SinAbrir,
  [switch]$DesdeApp,
  [switch]$DesdeExe
)

function Read-Dato($texto, $valor, $defecto) {
  if ($valor) { return $valor }
  if ($SinPreguntas) { return $defecto }
  $sufijo = if ($defecto) { " [$defecto]" } else { '' }
  $r = (Read-Host "$texto$sufijo").Trim()
  if ($r) { $r } else { $defecto }
}

function Read-SiNo($texto, $valor, $defecto) {
  do { $r = (Read-Dato "$texto (s/n)" $valor $defecto).ToLower() } until ($r -in 's', 'n')
  $r -eq 's'
}

function Read-Clave {
  if ($ClaveSoporte) { $clave = $ClaveSoporte }
  elseif ($SinPreguntas) { return 'cambiar-esto' }
  while ($true) {
    if ($clave) {
      $bytes = [Text.Encoding]::UTF8.GetByteCount($clave)
      if ($clave.Length -ge 8 -and $bytes -le 72) { return $clave }
      if ($ClaveSoporte) { throw 'La clave de soporte debe tener entre 8 y 72 caracteres.' }
      Write-Host 'Tiene que tener entre 8 y 72 caracteres.' -ForegroundColor Yellow
    }
    $segura = Read-Host 'Clave de soporte (tuya, minimo 8 caracteres)' -AsSecureString
    $clave = (New-Object Net.NetworkCredential('', $segura)).Password
    $otra = Read-Host 'Repetila' -AsSecureString
    if ($clave -cne (New-Object Net.NetworkCredential('', $otra)).Password) {
      Write-Host 'No coinciden.' -ForegroundColor Yellow
      $clave = $null
    }
  }
}

function Read-ClaveAdmin {
  if ($AdminPassword) {
    if ($AdminPassword.Length -ge 8) { return $AdminPassword }
    if ($SinPreguntas) { return 'cambiar-esto' }
    Write-Host 'La clave del admin debe tener al menos 8 caracteres.' -ForegroundColor Yellow
  }
  if ($SinPreguntas) { return 'cambiar-esto' }
  while ($true) {
    $segura = Read-Host 'Clave del admin (minimo 8 caracteres)' -AsSecureString
    $clave = (New-Object Net.NetworkCredential('', $segura)).Password
    if ($clave.Length -lt 8) { Write-Host 'Tiene que tener al menos 8 caracteres.' -ForegroundColor Yellow; continue }
    $otra = Read-Host 'Repetila' -AsSecureString
    if ($clave -cne (New-Object Net.NetworkCredential('', $otra)).Password) {
      Write-Host 'No coinciden.' -ForegroundColor Yellow; continue
    }
    return $clave
  }
}

function Read-Carpeta {
  while ($true) {
    $r = (Read-Dato 'Carpeta de instalacion (Enter para usar la sugerida)' $Carpeta 'C:\pulso').Trim('"')
    if ($r -match '^[A-Za-z]:\\[^\\]') { return [IO.Path]::GetFullPath($r).TrimEnd('\') }
    if ($Carpeta -or $SinPreguntas) { throw "La carpeta tiene que ser una ruta completa, como C:\pulso. Llego: $r" }
    Write-Host 'Tiene que ser una ruta completa, como C:\pulso.' -ForegroundColor Yellow
  }
}

function Test-Node {
  $node = Get-Command node -ErrorAction SilentlyContinue
  if (-not $node) { return $false }
  [int]((& $node.Source -p 'process.versions.node.split(''.'')[0]')) -ge 22
}

function Use-NodePropio($destino) {
  if (Test-Path "$destino\node\node.exe") { $env:Path = "$destino\node;$env:Path" }
}

function Install-Node {
  if (Test-Node) { return }
  Write-Host "`nInstalando Node.js 22 (Windows puede pedir permiso)..." -ForegroundColor Cyan
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    winget install --id OpenJS.NodeJS.22 -e --silent --accept-source-agreements --accept-package-agreements | Out-Host
    $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
  }
  if (-not (Test-Node)) {
    throw 'No se pudo instalar Node.js. Instalalo desde https://nodejs.org (version 22) y volve a correr esto.'
  }
}

function Invoke-Paso($texto, [scriptblock]$paso) {
  Write-Host "`n$texto" -ForegroundColor Cyan
  & $paso | Out-Host
  if ($LASTEXITCODE -ne 0) { throw "Fallo este paso: $texto" }
}

function Copy-Codigo($destino) {
  $temporal = $null
  try {
    if ($PSScriptRoot -and (Test-Path "$PSScriptRoot\backend\src\server.js")) {
      $origen = $PSScriptRoot
    } else {
      throw 'No se encontro el codigo fuente. Correr desde la carpeta del proyecto.'
    }
    if ($origen.TrimEnd('\') -ieq $destino) { return }
    robocopy $origen $destino /MIR /XD data node_modules node dist .git /XF .env /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "No se pudieron copiar los archivos a $destino" }
  } finally {
    if ($temporal) { Remove-Item $temporal -Recurse -Force -ErrorAction SilentlyContinue }
  }
}

function New-Configuracion($destino) {
  Write-Host "`nDatos iniciales (Enter acepta lo que esta entre corchetes)" -ForegroundColor Cyan
  $c = @{}
  if (Test-Path data\pulso.db) {
    Write-Host 'Ya hay una base con datos: se conservan sus nombres y claves.'
  } else {
    $c.clinica       = Read-Dato 'Nombre de la clinica' $NombreClinica ''
    $c.clave         = Read-Clave
    $c.adminUsuario  = Read-Dato 'Usuario del admin de la clinica (ej. admin)' $AdminUsuario 'admin'
    $c.adminNombre   = Read-Dato 'Nombre completo del admin' $AdminNombre ''
    $c.adminPassword = Read-ClaveAdmin
  }
  $c += @{
    backup = Read-Dato 'Carpeta extra para copias de seguridad, ej. E:\backups (vacio = ninguna)' $Backup ''
    red    = Read-SiNo 'Se va a usar tambien desde otra PC o celular de la red?' $Red 'n'
    demo   = Read-SiNo 'Arrancar con datos de demostracion?' $Demo 'n'
  }
  if ($c.backup -match "[\r\n']") { throw 'La carpeta de backup tiene caracteres no validos.' }
  $lineas = @(
    '# Creado por el instalador. Ver .env.example para explicacion de cada opcion.'
    "HOST=$(if ($c.red) { '0.0.0.0' } else { '127.0.0.1' })"
    'PORT=3000'
    "DEMO=$(if ($c.demo) { 'true' } else { 'false' })"
    "BACKUP_DIR_EXTRA='$($c.backup)'"
    "NOMBRE_CLINICA='$($c.clinica)'"
  )
  # Las claves no se escriben en el .env: solo se usan ahora para crear las bases.
  $env:SOPORTE_USUARIO = 'soporte'
  $env:SOPORTE_PASSWORD = $c.clave
  $env:NOMBRE_CLINICA = $c.clinica
  $env:ADMIN_USUARIO  = $c.adminUsuario
  $env:ADMIN_NOMBRE   = $c.adminNombre
  $env:ADMIN_PASSWORD = $c.adminPassword
  try {
    foreach ($modo in 'false', 'true') {
      $env:DEMO = $modo
      Invoke-Paso "Creando la base $(if ($modo -eq 'true') { 'de demostracion' } else { 'real' })..." {
        node backend\src\db\crear.js
      }
    }
  } finally {
    Remove-Item Env:SOPORTE_USUARIO, Env:SOPORTE_PASSWORD, Env:NOMBRE_CLINICA, Env:DEMO, Env:ADMIN_USUARIO, Env:ADMIN_NOMBRE, Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
  }
  # El .env va al final: si algo fallo antes, la proxima corrida vuelve a preguntar.
  [IO.File]::WriteAllLines("$destino\.env", [string[]]$lineas)

  if ($c.red -and -not $SinAbrir) {
    Write-Host "`nHabilitando el acceso desde la red (Windows va a pedir permiso)..." -ForegroundColor Cyan
    $regla = "New-NetFirewallRule -DisplayName Pulso -Direction Inbound -Action Allow -Protocol TCP -LocalPort 3000 -Profile Private -Program '$((Get-Command node).Source)'"
    try {
      Start-Process powershell -Verb RunAs -WindowStyle Hidden -Wait -ArgumentList '-NoProfile', '-Command', $regla
    } catch {
      Write-Host 'No se habilito. Si despues no entra desde otra PC, permiti Node.js en el Firewall.' -ForegroundColor Yellow
    }
  }
}

function Get-RutaAcceso($lugar, $nombre) { "$([Environment]::GetFolderPath($lugar))\$nombre.lnk" }

function New-Acceso($lugar, $nombre, $programa) {
  $acceso = (New-Object -ComObject WScript.Shell).CreateShortcut((Get-RutaAcceso $lugar $nombre))
  $acceso.TargetPath = $programa
  $acceso.WorkingDirectory = Split-Path $programa
  $acceso.Save()
}

function Register-Desinstalador($destino) {
  $clave = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Pulso'
  New-Item $clave -Force | Out-Null
  $datos = @{
    DisplayName = 'Pulso'; Publisher = 'toledo.st'; InstallLocation = $destino
    UninstallString = "`"$destino\desinstalar.bat`""
  }
  foreach ($d in $datos.GetEnumerator()) { Set-ItemProperty $clave $d.Key $d.Value }
  foreach ($d in 'NoModify', 'NoRepair') { Set-ItemProperty $clave $d 1 -Type DWord }
}

function Install-Pulso {
  Write-Host "`n=== Instalador de Pulso ===" -ForegroundColor Cyan
  $destino = Read-Carpeta

  $esPulso = Test-Path "$destino\backend\src\server.js"
  if (-not $esPulso -and (Test-Path $destino) -and (Get-ChildItem $destino -Force | Select-Object -First 1)) {
    throw "$destino ya existe y tiene otras cosas. Elegi una carpeta nueva."
  }

  Use-NodePropio $destino
  Install-Node
  Copy-Codigo $destino
  Push-Location $destino
  try {
    Invoke-Paso 'Instalando componentes (puede tardar unos minutos)...' { npm.cmd install --no-fund --no-audit }
    Invoke-Paso 'Preparando la interfaz...' { npm.cmd run build }
    if (Test-Path .env) {
      Write-Host "`nSe conservan los datos y la configuracion existentes." -ForegroundColor Green
    } else {
      New-Configuracion $destino
    }
  } finally {
    Pop-Location
  }

  Write-Host "`nListo: Pulso quedo en $destino" -ForegroundColor Green
  if ($SinAbrir) { return }
  New-Acceso Desktop 'Pulso' "$destino\iniciar.bat"
  New-Acceso Startup 'Pulso' "$destino\iniciar.bat"
  Register-Desinstalador $destino
  Write-Host 'Se abre con el icono "Pulso" del escritorio y arranca solo con Windows.'
  Write-Host "Usuario: soporte  |  Contrasena: la que elegiste (o 'cambiar-esto' si acepto el default)" -ForegroundColor Yellow
  Start-Process cmd "/c `"$destino\iniciar.bat`"" -WorkingDirectory $destino
}

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
if ($DesdeApp) { $SinPreguntas = $SinAbrir = $true }
if ($DesdeExe) {
  $SinPreguntas = $SinAbrir = $true
  # Leer datos del archivo temporal que escribe el instalador Inno Setup
  $setupTmp = if ($Carpeta) { "$Carpeta\data\setup.tmp" } else { 'C:\pulso\data\setup.tmp' }
  if (Test-Path $setupTmp) {
    # Leer como bytes para manejar cualquier BOM (UTF-8, UTF-16 LE/BE)
    $bytes = [IO.File]::ReadAllBytes($setupTmp)
    $contenido = if ($bytes.Length -ge 2 -and $bytes[0] -eq 0xFF -and $bytes[1] -eq 0xFE) {
      [Text.Encoding]::Unicode.GetString($bytes, 2, $bytes.Length - 2)
    } elseif ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) {
      [Text.Encoding]::UTF8.GetString($bytes, 3, $bytes.Length - 3)
    } else {
      [Text.Encoding]::UTF8.GetString($bytes)
    }
    foreach ($linea in ($contenido -split "`r?`n")) {
      $k, $v = $linea -split '=', 2
      switch ($k) {
        'PULSO_CLINICA' { $NombreClinica = $v }
        'PULSO_CLAVE'   { $ClaveSoporte  = $v }
        'PULSO_BACKUP'  { $Backup        = $v }
        'PULSO_DEMO'    { $Demo          = $v }
        'PULSO_RED'     { $Red           = $v }
        'ADMIN_USUARIO'  { $AdminUsuario  = $v }
        'ADMIN_NOMBRE'   { $AdminNombre   = $v }
        'ADMIN_PASSWORD' { $AdminPassword = $v }
      }
    }
    Remove-Item $setupTmp -Force -ErrorAction SilentlyContinue
  }
}
$logDir = if ($Carpeta) { "$Carpeta\data" } else { 'C:\pulso\data' }
if ($DesdeExe -or $DesdeApp) {
  $null = New-Item -ItemType Directory -Force $logDir
  $log = "$logDir\instalacion.log"
  Start-Transcript -Path $log -Force | Out-Null
}
try {
  Install-Pulso
} catch {
  Write-Host "`nNo se pudo completar: $($_.Exception.Message)" -ForegroundColor Red
  if ($DesdeExe -or $DesdeApp) { Stop-Transcript | Out-Null }
  if (-not $DesdeApp -and -not $DesdeExe) { pause }
  exit 1
}
if ($DesdeExe -or $DesdeApp) { Stop-Transcript | Out-Null }
