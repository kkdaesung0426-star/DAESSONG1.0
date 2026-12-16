# -*- coding: utf-8 -*-
"""在桌面生成 DAESSONG 快捷方式（只用 Windows 自带 PowerShell，无需第三方库）。

用法（在项目根目录下）：
    python scripts/make_shortcut.py
"""
import os
import subprocess
import sys

PROJ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TARGET = os.path.join(PROJ, 'node_modules', 'electron', 'dist', 'electron.exe')
ICON = os.path.join(PROJ, 'assets', 'icon.ico')
NAME = 'DAESSONG'
DESC = 'DAESSONG · 桌面宠物'

PS = r'''
$proj = $env:DS_PROJ
$name = $env:DS_NAME
$desc = $env:DS_DESC
$target = Join-Path $proj 'node_modules\electron\dist\electron.exe'
$icon = Join-Path $proj 'assets\icon.ico'
if (-not (Test-Path -LiteralPath $target)) { throw ('electron.exe not found: ' + $target) }
$desk = [Environment]::GetFolderPath('Desktop')
$lnk = Join-Path $desk ($name + '.lnk')
$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($lnk)
$sc.TargetPath = $target
$sc.Arguments = '"' + $proj + '"'
$sc.WorkingDirectory = $proj
$sc.IconLocation = $icon + ',0'
$sc.Description = $desc
$sc.Save()
Write-Output ('written: ' + $lnk)
'''


def main():
    assert os.path.exists(TARGET), TARGET
    assert os.path.exists(ICON), ICON
    env = dict(os.environ)
    env['DS_PROJ'] = PROJ
    env['DS_NAME'] = NAME
    env['DS_DESC'] = DESC
    r = subprocess.run(
        ['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', PS],
        env=env, capture_output=True, text=True)
    sys.stdout.write(r.stdout)
    sys.stderr.write(r.stderr)
    if r.returncode != 0:
        raise SystemExit(r.returncode)
    print('target  :', TARGET)
    print('args    : "' + PROJ + '"')
    print('workdir :', PROJ)
    print('icon    :', ICON)


if __name__ == '__main__':
    main()
