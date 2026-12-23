# CPU Scheduling Simulator

An interactive simulator for learning CPU scheduling algorithms by doing:
build a workload, predict what will happen, run it and watch the
algorithms and their data structures in flight, compare, and reflect —
ending with implementing your own scheduler.

Built for bachelor's-level students in an Intro to Operating Systems
class who have some programming background and want to see scheduling
algorithms well enough to implement their own.

## Run it

Open `index.html` in any modern browser. That's it — it's a single
self-contained file, no install, no build, no server. (It loads fonts
from Google Fonts when online and falls back to system fonts offline.)

## What's inside

- **Algorithms:** FCFS, SJF, SRTF, Round Robin (adjustable quantum), and
  Priority (preemptive option, aging, context-switch cost).
- **A learning ladder (L0–L4):** watch a batch-era FCFS run → predict and
  compare → experiment with timesharing algorithms → see how modern
  schedulers descend from these → implement your own against an
  expected-trace oracle with trace-diff.
- **Wizard tabs:** Build workload → Run (algorithm and Gantt chart
  together, with a step-by-step walkthrough that animates the ready
  queue/heap, pseudocode and narration in sync) → Compare (all five
  algorithms racing on one shared clock) → Reflect / Implement.
- **Era context:** closed-by-default panels with historical photos of
  the actual machines (people in frame, for scale), CPU die/mask images
  per era, and per-era stats — memory, storage, users, how many machines
  existed, and what network connectivity there was.

## Licence

MIT — see `LICENSE`. Historical images are third-party Wikimedia Commons
works under their own licences — see `CREDITS.md`; their credits also
appear inside the page itself.
