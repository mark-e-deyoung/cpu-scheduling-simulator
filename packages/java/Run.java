import java.io.*;
import java.nio.file.*;
import java.util.*;

/**
 * Friendly driver for the CPU scheduling reference engine (Scheduler.java).
 *
 * Reads a plain-text input file (default: input.txt next to this class),
 * runs the simulation, and writes a human-readable output file
 * (default: output.txt) as well as printing it.
 *
 * Usage:
 *     java Run                  (after compiling: javac Scheduler.java Run.java)
 *     java Run examples/fcfs-and-sjf.txt
 * The run.sh / run.bat scripts do the compile + run in one step.
 */
public class Run {
    static class Proc {
        int id, arrival, burst, priority;
        Proc(int id, int a, int b, int p) { this.id = id; arrival = a; burst = b; priority = p; }
    }

    public static void main(String[] args) throws Exception {
        Path dir = Paths.get(Run.class.getProtectionDomain().getCodeSource().getLocation().toURI());
        if (!Files.isDirectory(dir)) dir = dir.getParent();
        Path inPath = args.length > 0 ? Paths.get(args[0]).toAbsolutePath() : dir.resolve("input.txt");
        String base = inPath.getFileName().toString();
        Path outPath = base.equals("input.txt")
                ? inPath.resolveSibling("output.txt")
                : inPath.resolveSibling(base.replaceAll("\\.txt$", "") + ".output.txt");

        Map<String, String> settings = new HashMap<>(Map.of(
                "algorithm", "FCFS", "quantum", "2", "context_switch", "0",
                "aging", "off", "preemptive", "off"));
        List<Proc> procs = new ArrayList<>();
        for (String raw : Files.readAllLines(inPath)) {
            String line = raw.split("#", 2)[0].trim();
            if (line.isEmpty()) continue;
            if (line.contains("=") && !line.toLowerCase().startsWith("process")) {
                String[] kv = line.split("=", 2);
                String key = kv[0].trim().toLowerCase().replace(" ", "_");
                if (!settings.containsKey(key)) throw new IllegalArgumentException("Unknown setting '" + key + "'");
                settings.put(key, kv[1].trim());
            } else if (line.toLowerCase().startsWith("process")) {
                String[] p = line.split("\\s+");
                if (p.length != 5) throw new IllegalArgumentException("Expected 'process <id> <arrival> <burst> <priority>', got: " + raw.trim());
                procs.add(new Proc(Integer.parseInt(p[1]), Integer.parseInt(p[2]),
                        Integer.parseInt(p[3]), Integer.parseInt(p[4])));
            } else {
                throw new IllegalArgumentException("Cannot understand line: " + raw.trim());
            }
        }
        if (procs.isEmpty()) throw new IllegalArgumentException("No processes defined. Add lines like: process 1 0 5 2");

        String algo = settings.get("algorithm").toUpperCase();
        List<String> engineArgs = new ArrayList<>(List.of(algo, settings.get("quantum"),
                settings.get("context_switch"),
                on(settings.get("aging")) ? "1" : "0",
                on(settings.get("preemptive")) ? "1" : "0"));
        for (Proc p : procs) engineArgs.add(p.id + ":" + p.arrival + ":" + p.burst + ":" + p.priority);

        // Run the reference engine, capturing the trace it prints.
        PrintStream original = System.out;
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        System.setOut(new PrintStream(buffer));
        try { Scheduler.run(engineArgs.toArray(new String[0])); }
        finally { System.setOut(original); }
        List<String> trace = Arrays.asList(buffer.toString().trim().split(","));

        String report = buildReport(algo, settings, procs, trace);
        Files.writeString(outPath, report);
        System.out.print(report);
        System.out.println("(written to " + outPath + ")");
    }

    static boolean on(String v) {
        return v.equalsIgnoreCase("on") || v.equalsIgnoreCase("yes") || v.equalsIgnoreCase("true") || v.equals("1");
    }

    static String buildReport(String algo, Map<String, String> s, List<Proc> procs, List<String> trace) {
        StringBuilder out = new StringBuilder();
        out.append("CPU Scheduling - result\n");
        out.append(String.format("Algorithm: %s  (quantum %s, context-switch cost %s, aging %s, preemptive %s)%n%n",
                algo, s.get("quantum"), s.get("context_switch"),
                on(s.get("aging")) ? "on" : "off", on(s.get("preemptive")) ? "on" : "off"));
        out.append("Timeline (one entry per tick, starting at tick 0):\n");
        out.append(String.join(", ", trace)).append("\n\n");
        out.append("Gantt chart:\n  ");
        List<String> runs = new ArrayList<>();
        for (int i = 0; i < trace.size(); i++) {
            if (i > 0 && trace.get(i).equals(trace.get(i - 1))) continue;
            int end = i + 1;
            while (end < trace.size() && trace.get(end).equals(trace.get(i))) end++;
            runs.add(trace.get(i) + " [" + i + "-" + end + ")");
        }
        out.append(String.join(" | ", runs)).append("\n\n");
        out.append("Per-process results:\n");
        out.append(String.format("%4s %8s %6s %9s %11s %11s %8s %9s%n",
                "ID", "Arrival", "Burst", "Priority", "Completion", "Turnaround", "Waiting", "Response"));
        long totW = 0, totT = 0, totR = 0;
        List<Proc> sorted = new ArrayList<>(procs);
        sorted.sort(Comparator.comparingInt(p -> p.id));
        for (Proc p : sorted) {
            int first = -1, last = -1;
            for (int i = 0; i < trace.size(); i++)
                if (trace.get(i).equals("P" + p.id)) { if (first < 0) first = i; last = i; }
            int completion = last + 1, response = first - p.arrival;
            int turnaround = completion - p.arrival, waiting = turnaround - p.burst;
            totW += waiting; totT += turnaround; totR += response;
            out.append(String.format("%4d %8d %6d %9d %11d %11d %8d %9d%n",
                    p.id, p.arrival, p.burst, p.priority, completion, turnaround, waiting, response));
        }
        int n = procs.size();
        long busy = trace.stream().filter(x -> x.startsWith("P")).count();
        out.append(String.format("%nAverages over %d processes:  waiting %.2f, turnaround %.2f, response %.2f%n",
                n, (double) totW / n, (double) totT / n, (double) totR / n));
        out.append(String.format("CPU busy %d of %d ticks (utilisation %.1f%%), throughput %.3f processes per tick%n",
                busy, trace.size(), 100.0 * busy / trace.size(), (double) n / trace.size()));
        return out.toString();
    }
}
