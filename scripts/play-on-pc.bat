@echo off
rem Plays Hornfall in your browser with sound and music (a page opened straight from the folder has none).
rem Needs Node. Leave this window open while you play.
cd /d "%~dp0.."
node scripts\serve.js 8080 --open
pause
