; Pulso - Instalador Inno Setup 6
; Llamado desde instalador/armar-exe.js con /DVersion=x.y.z /DOrigen=... /DSalida=...
; Archivo en UTF-8 con BOM.

#define AppName    "Pulso"
#define AppSlug    "pulso"
#define AppPublish "toledo.st"
#define AppId      "Pulso-toledo.st"

[Setup]
AppId={#AppId}
AppName={#AppName}
AppVersion={#Version}
AppPublisher={#AppPublish}
AppPublisherURL=https://github.com/Toledost/pulso
DefaultDirName=C:\{#AppSlug}
DisableDirPage=auto
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
OutputDir={#Salida}
OutputBaseFilename=Instalar-Pulso-{#Version}
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
WizardResizable=no
SetupIconFile=
UninstallDisplayIcon={app}\instalador\pulso.iss
UninstallDisplayName={#AppName}
UninstallFilesDir={app}\.uninstall
CreateUninstallRegKey=no
DisableProgramGroupPage=yes
DisableFinishedPage=no
ShowLanguageDialog=no
LanguageDetectionMethod=none

[Languages]
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"

[Messages]
SetupWindowTitle=Instalar {#AppName}
WizardSelectDir=Donde instalar {#AppName}
SelectDirDesc=Elegí la carpeta donde va a quedar {#AppName}.
SelectDirLabel3=El sistema se va a instalar en la siguiente carpeta. Para cambiarla, hacé clic en Examinar y elegí otra.
ClickNext=Siguiente
ButtonNext=Siguiente >
ButtonBack=< Atrás
ButtonInstall=Instalar
ButtonFinish=Abrir {#AppName}
FinishedHeadingLabel=Instalación completa
FinishedLabelNoIcons={#AppName} quedó instalado en [dir].
ClickFinish=Hacé clic en Abrir {#AppName} para empezar.

[Files]
Source: "{#Origen}\*"; DestDir: "{app}"; Flags: recursesubdirs createallsubdirs ignoreversion; \
  Excludes: "data\*,.env,*.log"

[InstallDelete]
; Limpia codigo viejo en actualizaciones. Nunca toca data ni .env.
Type: filesandordirs; Name: "{app}\backend\src"
Type: filesandordirs; Name: "{app}\frontend\dist"
Type: filesandordirs; Name: "{app}\node_modules"
Type: filesandordirs; Name: "{app}\backend\node_modules"
Type: filesandordirs; Name: "{app}\frontend\node_modules"

[Icons]
Name: "{userdesktop}\{#AppName}";       Filename: "{app}\iniciar.bat"; WorkingDir: "{app}"
Name: "{userstartup}\{#AppName}";       Filename: "{app}\iniciar.bat"; WorkingDir: "{app}"

[Run]
Filename: "{cmd}"; Parameters: "/c ""{app}\iniciar.bat"""; \
  WorkingDir: "{app}"; Flags: nowait postinstall skipifsilent; \
  Description: "Abrir {#AppName} ahora"

[Code]
var
  PaginaNegocio:  TInputQueryWizardPage;
  PaginaClave:    TInputQueryWizardPage;
  PaginaAdmin:    TInputQueryWizardPage;
  PaginaBackup:   TInputQueryWizardPage;
  PaginaOpciones: TInputOptionWizardPage;
  EsPrimeraVez:   Boolean;
  Fallo:          Boolean;

function SetEnvironmentVariable(Nombre, Valor: String): Boolean;
  external 'SetEnvironmentVariableW@kernel32.dll stdcall';

function SiNo(Valor: Boolean): String;
begin
  if Valor then Result := 's' else Result := 'n';
end;

procedure InitializeWizard;
var
  Dir: String;
begin
  Dir := ExpandConstant('{param:DIR|C:\pulso}');
  EsPrimeraVez := not FileExists(Dir + '\.env');

  if EsPrimeraVez then begin
    PaginaNegocio := CreateInputQueryPage(wpSelectDir,
      'Datos de la clinica', '',
      'Estos datos aparecen en el sistema. Podés cambiarlos después.');
    PaginaNegocio.Add('Nombre de la clinica:', False);

    PaginaClave := CreateInputQueryPage(PaginaNegocio.ID,
      'Clave de soporte técnico', '',
      'Elegí una clave para el usuario "soporte". Tiene que tener al menos 8 caracteres.');
    PaginaClave.Add('Clave:', True);
    PaginaClave.Add('Repetir clave:', True);

    PaginaAdmin := CreateInputQueryPage(PaginaClave.ID,
      'Usuario administrador', '',
      'El administrador puede gestionar médicos, usuarios y configuración de la clínica.');
    PaginaAdmin.Add('Nombre de usuario (ej. admin):', False);
    PaginaAdmin.Add('Nombre completo:', False);
    PaginaAdmin.Add('Clave:', True);
    PaginaAdmin.Add('Repetir clave:', True);

    PaginaBackup := CreateInputQueryPage(PaginaAdmin.ID,
      'Copias de seguridad', '',
      'Si querés guardar las copias en otro lugar (pendrive, red), ingresá la ruta. Podés dejarlo vacío.');
    PaginaBackup.Add('Carpeta extra para backups (opcional, ej. E:\backups):', False);

    PaginaOpciones := CreateInputOptionPage(PaginaBackup.ID,
      'Opciones', '', '', False, False);
    PaginaOpciones.Add('Usar también desde otra PC o celular de la red');
    PaginaOpciones.Add('Arrancar con datos de demostración');

    // Pre-cargar valores de parametros de linea de comandos (modo silencioso)
    PaginaNegocio.Values[0] := ExpandConstant('{param:CLINICA|}');
    PaginaClave.Values[0]   := ExpandConstant('{param:CLAVE|}');
    PaginaClave.Values[1]   := PaginaClave.Values[0];
    PaginaAdmin.Values[0]   := ExpandConstant('{param:ADMIN_USUARIO|admin}');
    PaginaAdmin.Values[1]   := ExpandConstant('{param:ADMIN_NOMBRE|}');
    PaginaAdmin.Values[2]   := ExpandConstant('{param:ADMIN_PASSWORD|}');
    PaginaAdmin.Values[3]   := PaginaAdmin.Values[2];
    PaginaBackup.Values[0]  := ExpandConstant('{param:BACKUP|}');
    PaginaOpciones.Values[0] := ExpandConstant('{param:RED|0}') = '1';
    PaginaOpciones.Values[1] := ExpandConstant('{param:DEMO|0}') = '1';
  end;
end;

function NextButtonClick(CurPageID: Integer): Boolean;
var
  Clave, Otra: String;
begin
  Result := True;
  if not EsPrimeraVez then Exit;
  if WizardSilent then Exit;

  if (CurPageID = PaginaClave.ID) then begin
    Clave := PaginaClave.Values[0];
    Otra  := PaginaClave.Values[1];
    if Length(Clave) < 8 then begin
      MsgBox('La clave tiene que tener al menos 8 caracteres.', mbError, MB_OK);
      Result := False; Exit;
    end;
    if Clave <> Otra then begin
      MsgBox('Las claves no coinciden.', mbError, MB_OK);
      Result := False; Exit;
    end;
  end;

  if (CurPageID = PaginaAdmin.ID) then begin
    if PaginaAdmin.Values[0] = '' then begin
      MsgBox('El nombre de usuario no puede estar vacío.', mbError, MB_OK);
      Result := False; Exit;
    end;
    Clave := PaginaAdmin.Values[2];
    Otra  := PaginaAdmin.Values[3];
    if Length(Clave) < 8 then begin
      MsgBox('La clave del administrador tiene que tener al menos 8 caracteres.', mbError, MB_OK);
      Result := False; Exit;
    end;
    if Clave <> Otra then begin
      MsgBox('Las claves del administrador no coinciden.', mbError, MB_OK);
      Result := False; Exit;
    end;
  end;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  NodeExe: String;
  Codigo: Integer;
begin
  Result := '';
  // Detener el servidor si ya habia una instalacion (actualizacion)
  NodeExe := ExpandConstant('{app}\node\node.exe');
  if not FileExists(NodeExe) then NodeExe := 'node';
  Exec(NodeExe, 'backend\src\lanzar.js --detener',
    ExpandConstant('{app}'), SW_HIDE, ewWaitUntilTerminated, Codigo);
  Sleep(2000);
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  Clinica, Clave, Backup, Demo, Red: String;
  AdminUsuario, AdminNombre, AdminClave: String;
  Registro, Comando: String;
  Codigo: Integer;
begin
  if CurStep <> ssPostInstall then Exit;
  if not EsPrimeraVez then Exit;

  if WizardSilent then begin
    Clinica      := ExpandConstant('{param:CLINICA|}');
    Clave        := ExpandConstant('{param:CLAVE|cambiar-esto}');
    Backup       := ExpandConstant('{param:BACKUP|}');
    Demo         := SiNo(ExpandConstant('{param:DEMO|0}') = '1');
    Red          := SiNo(ExpandConstant('{param:RED|0}') = '1');
    AdminUsuario := ExpandConstant('{param:ADMIN_USUARIO|admin}');
    AdminNombre  := ExpandConstant('{param:ADMIN_NOMBRE|}');
    AdminClave   := ExpandConstant('{param:ADMIN_PASSWORD|cambiar-esto}');
  end else begin
    Clinica      := PaginaNegocio.Values[0];
    Clave        := PaginaClave.Values[0];
    AdminUsuario := PaginaAdmin.Values[0];
    AdminNombre  := PaginaAdmin.Values[1];
    AdminClave   := PaginaAdmin.Values[2];
    Backup       := PaginaBackup.Values[0];
    Demo         := SiNo(PaginaOpciones.Values[1]);
    Red          := SiNo(PaginaOpciones.Values[0]);
  end;

  // Pasar datos como variables de entorno: evita problemas de encoding y comillas
  SetEnvironmentVariable('PULSO_CLINICA',      Clinica);
  SetEnvironmentVariable('PULSO_CLAVE',        Clave);
  SetEnvironmentVariable('PULSO_BACKUP',       Backup);
  SetEnvironmentVariable('PULSO_DEMO',         Demo);
  SetEnvironmentVariable('PULSO_RED',          Red);
  SetEnvironmentVariable('PULSO_ADMIN_USUARIO', AdminUsuario);
  SetEnvironmentVariable('PULSO_ADMIN_NOMBRE',  AdminNombre);
  SetEnvironmentVariable('PULSO_ADMIN_PASSWORD', AdminClave);

  ForceDirectories(ExpandConstant('{app}\data'));
  Registro := ExpandConstant('{app}\data\instalacion.log');
  Comando := 'powershell -NoProfile -ExecutionPolicy Bypass -File instalar.ps1 -DesdeExe' +
    ' -Carpeta "' + ExpandConstant('{app}') + '"';
  Fallo := not Exec(ExpandConstant('{cmd}'), '/c "' + Comando + ' > "' + Registro + '" 2>&1"',
    ExpandConstant('{app}'), SW_HIDE, ewWaitUntilTerminated, Codigo) or (Codigo <> 0);

  // Limpiar claves de entorno
  SetEnvironmentVariable('PULSO_CLAVE', '');
  SetEnvironmentVariable('PULSO_ADMIN_PASSWORD', '');

  if Fallo then
    MsgBox('Pulso se copió pero no se pudo configurar. El detalle está en ' + Registro, mbCriticalError, MB_OK);
end;

function GetCustomSetupExitCode: Integer;
begin
  if Fallo then Result := 1 else Result := 0;
end;
