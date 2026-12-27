# CPU Scheduling Simulator - Python version

A tiny, dependency-free CPU scheduling simulator you can read,
edit and run. It is the Python reference implementation from the
CPU Scheduling Simulator project, packaged so the input and
output are plain text files that are easy to edit and understand.

## Run it

You need Python 3 (any recent version). Then:

    python3 run.py

That reads `input.txt`, runs the simulation, prints the result,
and writes it to `output.txt`.

To run one of the bundled examples instead:

    python3 run.py examples/fcfs-and-sjf.txt
    python3 run.py examples/priority-aging.txt

(each writes its result next to the example, as `<name>.output.txt`)

## The input file

`input.txt` is plain text. Lines starting with `#` are comments.
It has two parts:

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
averages, and CPU utilisation.

## Files

- `scheduler.py` - the simulation engine (reference implementation)
- `run.py` - friendly driver: parses input.txt, formats output.txt
- `input.txt` / `output.txt` - the workload and its result
- `examples/` - extra workloads to experiment with

Provenance: reference implementation from the corrective review
of the CPU Scheduling Simulator (mark-e-deyoung/cpu-scheduling-simulator),
cross-checked against the JavaScript and Java implementations
(480 workloads, identical traces). MIT licence - see the project
repository.
