@echo off
rem Compile and run the CPU Scheduling Simulator.
cd /d "%~dp0"
javac Scheduler.java Run.java
if errorlevel 1 (
  echo Compilation failed - is a JDK 17+ installed and on PATH?
  pause
  exit /b 1
)
java Run %*
pause
