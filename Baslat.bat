@echo off
title LEXIMAKER - Yerel Sunucu (http://127.0.0.1:8092)
cd /d "%~dp0"
echo LEXIMAKER baslatiliyor: http://127.0.0.1:8092
start "" http://127.0.0.1:8092
py -3 -m http.server 8092 --bind 127.0.0.1
