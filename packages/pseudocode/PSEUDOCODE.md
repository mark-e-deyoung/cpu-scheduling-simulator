# The scheduling kernel, in pseudocode

This is the whole simulator, written to be read. It matches the
Python and Java reference implementations line for line in
behaviour: same tie-breaking, same context-switch handling, same
Round Robin queue discipline. If you implement exactly this,
your traces will match theirs.

Time moves in integer ticks. At every tick exactly one thing
occupies the CPU: a process, a context switch (CS), or IDLE.

## Data kept per process

    process:
        id          # its number, P<id> in traces
        arrival     # tick at which it becomes ready
        burst       # total CPU ticks it needs
        priority    # lower number = more important
        remaining   # ticks of burst still to do
        wait        # ticks spent ready but not running

## The main loop

    remaining[p] = burst[p] for every process
    t = 0                      # current tick
    current = NONE             # process holding the CPU across ticks
    last = NONE                # process that ran most recently
    queue = empty FIFO         # Round Robin's ready queue
    expired = NONE             # RR process whose quantum just ran out
    switching = 0              # context-switch ticks still to pay
    switch_paid = FALSE        # see "Context-switch cost" below

    while any process has remaining > 0:

        ready = all processes with remaining > 0 and arrival <= t

        # ---- 1. PICK who wants the CPU this tick -------------------
        if algorithm is RR:
            add every process with arrival == t to the BACK of queue
            if expired is not NONE:
                add expired to the BACK of queue; expired = NONE
            chosen = current if current is not NONE
                     else FRONT of queue (NONE if queue is empty)
        else if current is not NONE
                and algorithm is not SRTF
                and not (algorithm is PRIORITY and preemptive is on):
            chosen = current            # non-preemptive: it keeps the CPU
        else:
            chosen = the process in ready with the smallest KEY
                     (NONE if ready is empty)

        # ---- 2. CONTEXT-SWITCH COST --------------------------------
        # Switching to a DIFFERENT process costs `cs` ticks first.
        # switch_paid makes sure the cost is charged once per switch,
        # not once per tick of the switch.
        if switching == 0 and not switch_paid
           and chosen is not NONE and last is not NONE
           and chosen != last and cs > 0:
            current = NONE
            switching = cs

        if switching > 0:
            record this tick as CS
            every process in ready gains 1 wait
            switching = switching - 1
            if switching == 0: switch_paid = TRUE
            t = t + 1
            go to next tick

        # ---- 3. IDLE ------------------------------------------------
        if chosen is NONE:
            record this tick as IDLE
            current = NONE; last = NONE; switch_paid = FALSE
            t = t + 1
            go to next tick

        # ---- 4. RUN one tick ---------------------------------------
        if algorithm is RR and current is not chosen:
            remove FRONT of queue       # the chosen process leaves it
            quantum_left = quantum
        current = chosen
        switch_paid = FALSE
        record this tick as P<current.id>
        every process in ready except current gains 1 wait
        remaining[current] = remaining[current] - 1
        last = current
        t = t + 1

        # ---- 5. END OF TURN ----------------------------------------
        if algorithm is RR: quantum_left = quantum_left - 1
        if remaining[current] == 0:
            current = NONE              # finished
            quantum_left = 0
        else if algorithm is RR and quantum_left == 0:
            expired = current           # requeued at the next tick's PICK
            current = NONE

## The KEY for each algorithm (step 1, "smallest KEY wins")

    FCFS:      key = arrival
    SJF:       key = burst          (the ORIGINAL burst, not remaining)
    SRTF:      key = remaining
    PRIORITY:  key = priority - (wait / 5, integer division) if aging is on
               key = priority                              if aging is off
    RR:        no key - the FIFO queue decides

    Ties are broken first by earlier arrival, then by smaller id.
    That tie rule is part of the specification: change it and
    traces that "look right" will differ on exact workloads.

## Reading a result

    completion[p]  = (last tick where p ran) + 1
    response[p]    = (first tick where p ran) - arrival[p]
    turnaround[p]  = completion[p] - arrival[p]
    waiting[p]     = turnaround[p] - burst[p]

## Things to notice

- SJF uses the original burst, SRTF the remaining burst. That one
  word is the entire difference between them, and it is why SRTF
  can preempt and SJF (as defined here) does not.
- Aging never changes a stored priority. It changes the KEY,
  using the wait the process has accumulated SO FAR - so a
  process's key improves the longer it is passed over.
- IDLE can only happen when `ready` is empty, and a context
  switch is never charged into or out of an IDLE tick, because
  `last` is cleared.
- Round Robin's queue is a real FIFO. Processes arriving at the
  same tick enter in id order, and an expired process re-enters
  BEHIND that tick's new arrivals - arrivals are added first.
