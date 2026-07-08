@echo off
set "PATH=C:\Users\arnav\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin;C:\Users\arnav\.cache\codex-runtimes\codex-primary-runtime\dependencies\bin;%PATH%"
cd /d "%~dp0"
"C:\Users\arnav\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" ".\node_modules\next\dist\bin\next" dev
pause
