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
Filename: "{app}\instalar.bat"; Parameters: "-DesdeExe"; \
  WorkingDir: "{app}"; Flags: runhidden waituntilterminated; \
  StatusMsg: "Configurando {#AppName}..."
Filename: "{app}\iniciar.bat"; \
  WorkingDir: "{app}"; Flags: shellexec nowait postinstall skipifsilent; \
  Description: "Abrir {#AppName} ahora"

[Code]
var
  PaginaNegocio:  TInputQueryWizardPage;
  PaginaClave:    TInputQueryWizardPage;
  PaginaAdmin:    TInputQueryWizardPage;
  PaginaBackup:   TInputQueryWizardPage;
  PaginaOpciones: TInputOptionWizardPage;
  EsPrimeraVez:   Boolean;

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

procedure CurStepChanged(CurStep: TSetupStep);
var
  Demo, Red: String;
  Clinica, Clave, Backup: String;
  AdminUsuario, AdminNombre, AdminClave: String;
  Lineas: TArrayOfString;
  ArchivoSetup: String;
  NodeExe: String;
  Codigo: Integer;
begin
  if CurStep <> ssInstall then Exit;

  // Detener el servidor si ya habia una instalacion (actualizacion)
  NodeExe := ExpandConstant('{app}\node\node.exe');
  if not FileExists(NodeExe) then NodeExe := 'node';
  Exec(NodeExe, 'backend\src\lanzar.js --detener',
    ExpandConstant('{app}'), SW_HIDE, ewWaitUntilTerminated, Codigo);
  Sleep(2000);

  if not EsPrimeraVez then Exit;

  // En modo silencioso leer parametros de linea de comandos
  // En modo interactivo leer de las paginas del wizard
  if WizardSilent then begin
    Clinica      := ExpandConstant('{param:CLINICA|}');
    Clave        := ExpandConstant('{param:CLAVE|cambiar-esto}');
    Backup       := ExpandConstant('{param:BACKUP|}');
    Demo         := ExpandConstant('{param:DEMO|n}');
    Red          := ExpandConstant('{param:RED|n}');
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
    if PaginaOpciones.Values[1] then Demo := 's' else Demo := 'n';
    if PaginaOpciones.Values[0] then Red  := 's' else Red  := 'n';
  end;

  // Escribir datos a archivo temporal que lee instalar.ps1 -DesdeExe
  ForceDirectories(ExpandConstant('{app}\data'));
  ArchivoSetup := ExpandConstant('{app}\data\setup.tmp');
  SetArrayLength(Lineas, 8);
  Lineas[0] := 'PULSO_CLINICA=' + Clinica;
  Lineas[1] := 'PULSO_CLAVE=' + Clave;
  Lineas[2] := 'PULSO_BACKUP=' + Backup;
  Lineas[3] := 'PULSO_DEMO=' + Demo;
  Lineas[4] := 'PULSO_RED=' + Red;
  Lineas[5] := 'ADMIN_USUARIO=' + AdminUsuario;
  Lineas[6] := 'ADMIN_NOMBRE=' + AdminNombre;
  Lineas[7] := 'ADMIN_PASSWORD=' + AdminClave;
  SaveStringsToFile(ArchivoSetup, Lineas, False);
end;
