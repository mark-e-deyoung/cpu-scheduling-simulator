#!/usr/bin/env python3
"""Friendly driver for the CPU scheduling reference engine (scheduler.py).

Reads a plain-text input file (default: input.txt next to this script),
runs the simulation, and writes a human-readable output file
(default: output.txt) as well as printing it.

Usage:
    python3 run.py                # uses input.txt  -> output.txt
    python3 run.py examples/sjf.txt   # -> examples/sjf.output.txt
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scheduler import simulate  # the reference engine, unmodified

ALGORITHMS = ("FCFS", "SJF", "SRTF", "RR", "PRIORITY")


def parse_input(path):
    settings = {"algorithm": "FCFS", "quantum": "2", "context_switch": "0",
                "aging": "off", "preemptive": "off"}
    processes = []
    with open(path) as f:
        for raw in f:
            line = raw.split("#", 1)[0].strip()
            if not line:
                continue
            if "=" in line and not line.lower().startswith("process"):
                key, _, value = line.partition("=")
                key = key.strip().lower().replace(" ", "_")
                if key in settings:
                    settings[key] = value.strip()
                else:
                    raise ValueError(f"Unknown setting '{key}' in {path}")
            elif line.lower().startswith("process"):
                parts = line.split()
                if len(parts) != 5:
                    raise ValueError(f"Expected 'process <id> <arrival> <burst> <priority>', got: {raw.strip()}")
                processes.append(tuple(int(x) for x in parts[1:]))
            else:
                raise ValueError(f"Cannot understand line: {raw.strip()}")
    algo = settings["algorithm"].upper()
    if algo not in ALGORITHMS:
        raise ValueError(f"algorithm must be one of {', '.join(ALGORITHMS)}")
    if not processes:
        raise ValueError("No processes defined. Add lines like: process 1 0 5 2")
    return (algo, int(settings["quantum"]), int(settings["context_switch"]),
            settings["aging"].lower() in ("on", "yes", "true", "1"),
            settings["preemptive"].lower() in ("on", "yes", "true", "1"),
            processes)


def build_report(algo, q, cs, aging, preempt, rows, trace):
    out = []
    out.append("CPU Scheduling - result")
    out.append(f"Algorithm: {algo}  (quantum {q}, context-switch cost {cs}, "
               f"aging {'on' if aging else 'off'}, preemptive {'on' if preempt else 'off'})")
    out.append("")
    out.append("Timeline (one entry per tick, starting at tick 0):")
    out.append(", ".join(trace))
    out.append("")
    # Gantt: compress consecutive equal entries into runs
    runs = []
    for i, seg in enumerate(trace):
        if runs and runs[-1][0] == seg:
            runs[-1][2] = i + 1
        else:
            runs.append([seg, i, i + 1])
    out.append("Gantt chart:")
    out.append("  " + " | ".join(f"{seg} [{a}-{b})" for seg, a, b in runs))
    out.append("")
    out.append("Per-process results:")
    out.append(f"{'ID':>4} {'Arrival':>8} {'Burst':>6} {'Priority':>9} {'Completion':>11} "
               f"{'Turnaround':>11} {'Waiting':>8} {'Response':>9}")
    tot_wait = tot_tat = tot_resp = 0
    for pid, arr, burst, prio in sorted(rows):
        ticks = [i for i, s in enumerate(trace) if s == f"P{pid}"]
        completion = ticks[-1] + 1
        response = ticks[0] - arr
        turnaround = completion - arr
        waiting = turnaround - burst
        tot_wait += waiting; tot_tat += turnaround; tot_resp += response
        out.append(f"{pid:>4} {arr:>8} {burst:>6} {prio:>9} {completion:>11} "
                   f"{turnaround:>11} {waiting:>8} {response:>9}")
    n = len(rows)
    busy = sum(1 for s in trace if s.startswith("P"))
    out.append("")
    out.append(f"Averages over {n} processes:  waiting {tot_wait/n:.2f}, "
               f"turnaround {tot_tat/n:.2f}, response {tot_resp/n:.2f}")
    out.append(f"CPU busy {busy} of {len(trace)} ticks "
               f"(utilisation {100.0*busy/len(trace):.1f}%), "
               f"throughput {n/len(trace):.3f} processes per tick")
    return "\n".join(out) + "\n"


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    in_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, "input.txt")
    if len(sys.argv) > 1 and not os.path.isabs(in_path):
        in_path = os.path.join(os.getcwd(), in_path)
    if os.path.basename(in_path) == "input.txt":
        out_path = os.path.join(os.path.dirname(in_path), "output.txt")
    else:
        out_path = in_path.rsplit(".", 1)[0] + ".output.txt"
    algo, q, cs, aging, preempt, rows = parse_input(in_path)
    trace = simulate(algo, q, cs, aging, preempt, rows)
    report = build_report(algo, q, cs, aging, preempt, rows, trace)
    with open(out_path, "w") as f:
        f.write(report)
    print(report)
    print(f"(written to {out_path})")


if __name__ == "__main__":
    main()
