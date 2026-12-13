@echo off
setlocal
pushd "%~dp0" || goto failed
where node >nul 2>nul || (echo Node.js is missing. Install Node.js 22.12 or newer.& goto failed)
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||a===22&&b>=12?0:1)" || (echo Node.js 22.12 or newer is required.& goto failed)
where npm.cmd >nul 2>nul || (echo npm is missing. Reinstall Node.js with npm enabled.& goto failed)
node -e "const fs=require('node:fs'), hash=require('node:crypto').createHash('sha256').update(fs.readFileSync('package-lock.json')).digest('hex');process.exit(fs.existsSync('node_modules/.bin/vite.cmd')&&fs.existsSync('node_modules/.lyric-lock')&&fs.readFileSync('node_modules/.lyric-lock','utf8')===hash?0:1)"
if errorlevel 1 (
  echo Installing pinned dependencies...
  call npm.cmd ci || (echo Dependency installation failed. Check npm and your network.& goto failed)
  node -e "const fs=require('node:fs');fs.writeFileSync('node_modules/.lyric-lock',require('node:crypto').createHash('sha256').update(fs.readFileSync('package-lock.json')).digest('hex'))" || goto failed
)
call npm.cmd run dev -- --strictPort --open
if errorlevel 1 (
  echo Server failed to start. Check the message above, including whether port 5173 is in use.
  goto failed
)
popd
exit /b 0
:failed
pause
exit /b 1
