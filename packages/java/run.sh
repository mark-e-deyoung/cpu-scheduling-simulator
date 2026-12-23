#!/bin/sh
# Compile (only if needed) and run the CPU Scheduling Simulator.
cd "$(dirname "$0")"
if [ ! -f Run.class ] || [ Scheduler.java -nt Run.class ] || [ Run.java -nt Run.class ]; then
  javac Scheduler.java Run.java || exit 1
fi
java Run "$@"
