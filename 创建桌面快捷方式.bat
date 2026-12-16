@echo off
setlocal
set "DS_PROJ=%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$p = (Resolve-Path -LiteralPath $env:DS_PROJ).Path.TrimEnd('\'); $t = Join-Path $p 'node_modules\electron\dist\electron.exe'; $i = Join-Path $p 'assets\icon.ico'; if (-not (Test-Path -LiteralPath $t)) { Write-Host 'electron.exe not found. Keep the folder intact.'; exit 1 }; $desk = [Environment]::GetFolderPath('Desktop'); $lnk = Join-Path $desk 'DAESSONG.lnk'; $ws = New-Object -ComObject WScript.Shell; $sc = $ws.CreateShortcut($lnk); $sc.TargetPath = $t; $q = [char]34; $sc.Arguments = $q + $p + $q; $sc.WorkingDirectory = $p; $sc.IconLocation = $i + ',0'; $sc.Description = 'DAESSONG'; $sc.Save(); Write-Host ('Created shortcut: ' + $lnk)"
if errorlevel 1 pause
