@echo off
cd /d "C:\Users\AndrewHess\Documents\GLWebApp"
:loop
echo Starting Flask app...
python app.py
echo Flask app exited. Restarting in 5 seconds...
timeout /t 5
goto loop
