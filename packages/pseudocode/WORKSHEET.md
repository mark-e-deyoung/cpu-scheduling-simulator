# Worksheet - predict the trace yourself

Pick a workload from `examples/`, write its processes here,
then fill in one row per tick BEFORE looking at the output file.

Workload: ______________________   Algorithm: ____________
Quantum: _______   Context-switch cost: _______

| Tick | Arrives | Ready queue (front first) | Runs | Notes |
|-----:|---------|---------------------------|------|-------|
| 0    |         |                           |      |       |
| 1    |         |                           |      |       |
| 2    |         |                           |      |       |
| 3    |         |                           |      |       |
| 4    |         |                           |      |       |
| 5    |         |                           |      |       |
| 6    |         |                           |      |       |
| 7    |         |                           |      |       |
| 8    |         |                           |      |       |
| 9    |         |                           |      |       |
| 10   |         |                           |      |       |
| 11   |         |                           |      |       |
| 12   |         |                           |      |       |
| 13   |         |                           |      |       |
| 14   |         |                           |      |       |
| 15   |         |                           |      |       |

When your trace is complete, compute for each process:
completion, turnaround, waiting, response (formulas are at the
end of PSEUDOCODE.md). Then open the example's `.output.txt`
file and compare tick for tick.

If a row differs, the interesting question is never "where did
I go wrong" in general - it is which step of the kernel you
applied differently: PICK, the context-switch rule, or the
end-of-turn requeue. Check those three, in that order.
