#ifndef AppVersion
  #define AppVersion "0.3.20"
#endif
#ifndef PayloadDir
  #define PayloadDir "..\dist\payload"
#endif
#ifndef OutputDir
  #define OutputDir "..\dist"
#endif
[Setup]
AppId={{47E58D5A-13C9-41D9-B74B-52D4DD83FEE4}
AppName=Open Meeting Agent
AppVersion={#AppVersion}
AppPublisher=Arthur Wang
AppPublisherURL=https://github.com/jaylooloomi/open-meeting-agent
DefaultDirName={localappdata}\Programs\DuckMeeting
DefaultGroupName=Open Meeting Agent
UsePreviousGroup=no
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
OutputDir={#OutputDir}
OutputBaseFilename=OpenMeetingAgent-{#AppVersion}-Setup-x64
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
UninstallDisplayName=Open Meeting Agent
CloseApplications=yes
RestartApplications=no
LicenseFile=..\LICENSE
InfoAfterFile=first-use.txt
SetupLogging=yes

[Tasks]
; Checked on a first install. Upgrades reuse the previous choice, so do not add checkedonce:
; it clears the box on every upgrade and leaves the installed skill outdated.
Name: "codex"; Description: "Install Codex skill"
Name: "claude"; Description: "Install Claude Code plugin (requires Claude CLI)"; Flags: unchecked
Name: "desktopicon"; Description: "Create desktop shortcut"

[Files]
Source: "{#PayloadDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\Open Meeting Agent"; Filename: "{sys}\wscript.exe"; Parameters: """{app}\installer\launch.vbs"""; WorkingDir: "{app}"
Name: "{autodesktop}\Open Meeting Agent"; Filename: "{sys}\wscript.exe"; Parameters: """{app}\installer\launch.vbs"""; Tasks: desktopicon; WorkingDir: "{app}"
Name: "{group}\Check for updates"; Filename: "{sys}\wscript.exe"; Parameters: """{app}\installer\launch.vbs"" update"; WorkingDir: "{app}"
Name: "{group}\Prepare speech recognition"; Filename: "{sys}\wscript.exe"; Parameters: """{app}\installer\launch.vbs"" audio"; WorkingDir: "{app}"
Name: "{group}\Uninstall Open Meeting Agent"; Filename: "{uninstallexe}"

; Remove only known obsolete product shortcuts; keep data and custom files.
[InstallDelete]
Type: files; Name: "{autodesktop}\open-meet-agent.lnk"
Type: files; Name: "{userprograms}\open-meet-agent\open-meet-agent.lnk"
Type: files; Name: "{userprograms}\open-meet-agent\Check for updates.lnk"
Type: files; Name: "{userprograms}\open-meet-agent\Prepare speech recognition.lnk"
Type: files; Name: "{userprograms}\open-meet-agent\Uninstall open-meet-agent.lnk"
Type: dirifempty; Name: "{userprograms}\open-meet-agent"
Type: files; Name: "{autodesktop}\Duck Meeting.lnk"
Type: files; Name: "{userprograms}\Duck Meeting\Duck Meeting.lnk"
Type: files; Name: "{userprograms}\Duck Meeting\Check for updates.lnk"
Type: files; Name: "{userprograms}\Duck Meeting\Prepare speech recognition.lnk"
Type: files; Name: "{userprograms}\Duck Meeting\Uninstall Duck Meeting.lnk"
Type: dirifempty; Name: "{userprograms}\Duck Meeting"
; Code folders moved in the 2026-12 restructure; the payload re-creates their new locations.
Type: filesandordirs; Name: "{app}\plugin"
Type: filesandordirs; Name: "{app}\codex"

[UninstallDelete]
Type: files; Name: "{app}\installation.json"
Type: files; Name: "{app}\integration-receipt.json"
Type: files; Name: "{app}\integrations\claude-code\skills\meet\SKILL.md"

[Code]
function RunManager(Command: String): Boolean;
var Code: Integer;
begin
  Result := Exec(ExpandConstant('{app}\runtime\node.exe'), '"' + ExpandConstant('{app}\installer\manage.js') + '" ' + Command, ExpandConstant('{app}'), SW_HIDE, ewWaitUntilTerminated, Code) and (Code = 0);
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Result := '';
  if FileExists(ExpandConstant('{app}\installation.json')) then
    if not RunManager('check {#AppVersion}') then Result := 'Close active recordings before upgrading. Downgrades are not supported. Your meeting data is preserved.';
end;

procedure CurStepChanged(CurStep: TSetupStep);
var Target: String;
begin
  if CurStep = ssPostInstall then begin
    Target := 'none';
    if WizardIsTaskSelected('codex') then Target := 'codex';
    if WizardIsTaskSelected('claude') then begin
      if Target = 'codex' then Target := 'both' else Target := 'claude';
    end;
    if not RunManager('install ' + Target) then
      RaiseException('Integration setup failed. Check the Setup log, install the requested Agent CLI, and run Setup again. Meeting data was preserved.');
  end;
end;

function InitializeUninstall(): Boolean;
begin
  Result := RunManager('check');
  if Result then Result := RunManager('uninstall');
  if not Result then MsgBox('Close active recordings and retry. Integration cleanup must finish before uninstalling.', mbError, MB_OK);
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if (CurUninstallStep = usPostUninstall) and (not UninstallSilent) then begin
    if MsgBox('Application removed. Keep recordings, meeting notes, models and browser sign-in data? Choose Yes to keep (recommended).', mbConfirmation, MB_YESNO or MB_DEFBUTTON1) = IDNO then begin
      if MsgBox('Permanently delete all Open Meeting Agent data in your local app data folder?', mbConfirmation, MB_YESNO or MB_DEFBUTTON2) = IDYES then
        DelTree(ExpandConstant('{localappdata}\DuckMeeting\data'), True, True, True);
    end;
  end;
end;
