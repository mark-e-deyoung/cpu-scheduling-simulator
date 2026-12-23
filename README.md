# CPU Scheduling Simulator — corrective release

Open index.html in a modern browser. This release uses a shared integer-tick scheduling model; the execution panel switches among pseudocode, Java and Python without restarting the run. The downloadable references use the same explicit contract: `POLICY QUANTUM CS AGING PREEMPT ID:ARRIVAL:BURST:PRIORITY ...` (boolean flags 0/1). Invoke `python3 reference/scheduler.py ...` or `java reference/Scheduler.java ...` (Java 21). Use `node tests/conformance.cjs` for exact tick comparisons; `node tests/browser.cjs` requires Playwright and a Chromium installation. The page itself has no runtime dependency other than optional fonts. Historical image credits are embedded.

Qualification: [exact candidate CI](https://github.com/mark-e-deyoung/cpu-scheduling-simulator/actions/runs/51367312315). MIT: [LICENSE](LICENSE). Historical images retain their individual licenses and credits in [CREDITS.md](CREDITS.md) and the simulator.
