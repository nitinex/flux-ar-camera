param([switch]$Calls)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$python = Join-Path $root '.meet\Scripts\pythonw.exe'
$icon = Join-Path $root 'AR\flux.ico'
if (!(Test-Path $python) -or !(Test-Path $icon)) { throw 'Run Flux Camera.cmd once to complete setup.' }
$desktop = [Environment]::GetFolderPath('DesktopDirectory')
$shell = New-Object -ComObject WScript.Shell
$link = $shell.CreateShortcut((Join-Path $desktop 'Flux Desktop.lnk'))
$link.TargetPath = $python
$link.WorkingDirectory = $root
$link.Arguments = '"FluxDesktop\desktop.py"'
if ($Calls) { $link.Arguments += ' --calls' }
$link.IconLocation = "$icon,0"
$link.Description = 'Flux Desktop | Live AR camera'
$link.Save()
