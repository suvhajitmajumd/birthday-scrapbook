@echo off
echo Starting Birthday Scrapbook server...
echo Open http://localhost:8000 in your browser
echo Press Ctrl+C to stop
start "" "http://localhost:8000"
python -m http.server 8000
pause
