@echo off
setlocal
pushd "%~dp0" || exit /b 1
where node >nul 2>nul || (echo Install Node.js 22.12+ first.& pause & exit /b 1)
node tools/install.mjs --uninstall
set "result=%errorlevel%"
popd
if not defined LYRIC_NO_PAUSE pause
exit /b %result%
