# CPU Scheduling Simulator - Java version

A tiny CPU scheduling simulator you can read, edit and run.
It is the Java reference implementation from the CPU Scheduling
Simulator project, packaged so the input and output are plain
text files that are easy to edit and understand.

## Run it

You need a JDK (version 17 or newer). Then, in this folder:

    ./run.sh          (Linux / macOS)
    run.bat           (Windows - or just double-click it)

The script compiles the two source files and runs the simulator.
It reads `input.txt`, prints the result, and writes `output.txt`.

To run one of the bundled examples instead:

    ./run.sh examples/fcfs-and-sjf.txt
    ./run.sh examples/priority-aging.txt

(each writes its result next to the example, as `<name>.output.txt`)

If you prefer to do it by hand:

    javac Scheduler.java Run.java
    java Run

## The input file

`input.txt` is plain text - exactly the same format as the
Python version, so workloads can be shared between them.
Lines starting with `#` are comments. It has two parts:

Settings, e.g. `algorithm = RR`, `quantum = 2`,
`context_switch = 0`, `aging = off`, `preemptive = off`.

Processes, one per line:

    process <id> <arrival tick> <burst length> <priority>

Priority: lower number = more important (PRIORITY algorithm only).

Algorithms: FCFS, SJF, SRTF, RR (Round Robin), PRIORITY.
Aging improves a waiting process's effective priority by 1 per
5 ticks waited. Context-switch cost charges that many ticks of
overhead whenever the CPU changes to a different process.

## The output file

`output.txt` shows the tick-by-tick timeline, a Gantt chart,
a per-process table (completion, turnaround, waiting, response),
averages, and CPU utilisation - the same format as the Python
version, and for the same input the traces are identical.

## Files

- `Scheduler.java` - the simulation engine (reference implementation)
- `Run.java` - friendly driver: parses input.txt, formats output.txt
- `run.sh` / `run.bat` - compile + run in one step
- `input.txt` / `output.txt` - the workload and its result
- `examples/` - extra workloads to experiment with

Provenance: reference implementation from the corrective review
of the CPU Scheduling Simulator (mark-e-deyoung/cpu-scheduling-simulator),
cross-checked against the JavaScript and Python implementations
(480 workloads, identical traces). MIT licence - see the project
repository.
