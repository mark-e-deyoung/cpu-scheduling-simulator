#!/usr/bin/env python3
"""CPU-only, integer-tick scheduling reference. Input args: POLICY QUANTUM CS AGING PREEMPT ID:ARRIVAL:BURST:PRIORITY ...; output comma-separated ticks."""
import sys

def simulate(policy, q, cs, aging, preempt, rows):
    jobs = [dict(id=i, arrival=a, burst=b, priority=p, rem=b, wait=0) for i,a,b,p in rows]
    t = left = switch = 0
    current = expired = last = None
    paid = False
    fifo, trace = [], []
    def key(j):
        value = {"FCFS":j["arrival"], "SJF":j["burst"], "SRTF":j["rem"],
                 "PRIORITY":j["priority"]-(j["wait"]//5 if aging else 0)}.get(policy, 0)
        return value,j["arrival"],j["id"]
    while any(j["rem"] for j in jobs):
        ready = [j for j in jobs if j["rem"] and j["arrival"]<=t]
        if policy == "RR":
            fifo.extend(sorted((j for j in jobs if j["arrival"]==t),key=lambda j:j["id"]))
            if expired is not None:
                fifo.append(expired); expired=None
            chosen = current if current is not None else (fifo[0] if fifo else None)
        elif current is not None and policy!="SRTF" and not (policy=="PRIORITY" and preempt):
            chosen=current
        else:
            chosen=min(ready,key=key,default=None)
        if not switch and not paid and chosen is not None and last is not None and chosen["id"]!=last and cs:
            current=None; switch=cs
        if switch:
            trace.append("CS")
            for j in ready: j["wait"]+=1
            switch-=1; t+=1
            if switch==0: paid=True
            continue
        if chosen is None:
            trace.append("IDLE"); current=last=None; paid=False; t+=1
            continue
        if policy=="RR" and current is not chosen:
            fifo.pop(0); left=q
        current=chosen; paid=False
        trace.append("P"+str(current["id"]))
        for j in ready:
            if j is not current: j["wait"]+=1
        current["rem"]-=1; last=current["id"]; t+=1
        if policy=="RR": left-=1
        if current["rem"]==0: current=None; left=0
        elif policy=="RR" and left==0: expired=current; current=None
    return trace

def run(args):
    p,q,c,a,m,*rows=args
    print(",".join(simulate(p,int(q),int(c),a=="1",m=="1",[tuple(map(int,r.split(":"))) for r in rows])))

if __name__=="__main__":
    if len(sys.argv)>1: run(sys.argv[1:])
    else:
        for line in sys.stdin:
            if line.strip(): run(line.split())
