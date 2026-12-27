# CPU Scheduling Simulator - Pseudocode version

The read-it-and-implement-it package. No code to run: this is
the scheduling kernel written as careful pseudocode, with a
fully worked example, so you can implement your own scheduler
in any language and check it against the reference results.

Companion packages (same workloads, same results):
- cpu-scheduling-simulator-python.zip - runnable Python version
- cpu-scheduling-simulator-java.zip   - runnable Java version

## What's here

- `PSEUDOCODE.md` - the complete tick-by-tick kernel: the main
  loop, how each algorithm picks the next process (FCFS, SJF,
  SRTF, Round Robin, Priority), tie-breaking, context-switch
  cost, aging, and how the result numbers are computed.
- `WALKTHROUGH.txt` - the default workload traced by hand under
  Round Robin: every tick shows who arrives, the ready queue,
  who runs, and what remains. Follow it against the pseudocode
  until you can predict each row before reading it.
- `WORKSHEET.md` - a blank tick table to fill in yourself for
  the example workloads. Predict first, then check against the
  provided outputs - that order is the learning method.
- `input.txt` / `output.txt` - the default workload in the same
  plain-text format the Python and Java versions use, and its
  verified result.
- `examples/` - two more workloads with verified outputs
  (FCFS on the textbook set; a priority-aging experiment).

## How to use it

1. Read PSEUDOCODE.md.
2. Work through WALKTHROUGH.txt with the pseudocode beside it.
3. Take an example workload, fill in the worksheet by hand,
   then compare with the example's output file.
4. Implement the kernel in your language of choice. Your
   implementation is correct when its trace matches the
   output files tick for tick - including the tie-breaks.

## The input format (shared by all three packages)

Settings as `name = value` lines, then one line per process:

    process <id> <arrival tick> <burst length> <priority>

Priority: lower number = more important (PRIORITY only).
Lines starting with `#` are comments.

Provenance: derived from the reference implementations in the
CPU Scheduling Simulator project
(mark-e-deyoung/cpu-scheduling-simulator), whose Python, Java
and JavaScript traces were cross-checked on 480 workloads.
MIT licence - see the project repository.
