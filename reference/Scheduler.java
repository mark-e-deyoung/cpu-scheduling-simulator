import java.util.*;
// Usage: java Scheduler.java POLICY QUANTUM CS AGING PREEMPT ID:ARRIVAL:BURST:PRIORITY ...
class Scheduler {
    static class Job {
        int id, arrival, burst, priority, rem, wait;
        Job(String row) {
            String[] v=row.split(":"); id=Integer.parseInt(v[0]); arrival=Integer.parseInt(v[1]);
            burst=rem=Integer.parseInt(v[2]); priority=Integer.parseInt(v[3]);
        }
    }
    static int key(Job j,String p,boolean age) {
        return switch(p) {
            case "SJF" -> j.burst;
            case "SRTF" -> j.rem;
            case "PRIORITY" -> j.priority-(age?j.wait/5:0);
            default -> j.arrival;
        };
    }
    static void run(String[] args) {
        String policy=args[0]; int q=Integer.parseInt(args[1]), cost=Integer.parseInt(args[2]);
        boolean age=args[3].equals("1"), pre=args[4].equals("1");
        List<Job> jobs=new ArrayList<>(); for(int i=5;i<args.length;i++)jobs.add(new Job(args[i]));
        jobs.sort(Comparator.comparingInt(j->j.id));
        Comparator<Job> cmp=Comparator.comparingInt((Job j)->key(j,policy,age)).thenComparingInt(j->j.arrival).thenComparingInt(j->j.id);
        Deque<Job> queue=new ArrayDeque<>(); List<String> trace=new ArrayList<>();
        Job current=null,expired=null; Integer last=null;
        int time=0,left=0,switching=0; boolean paid=false;
        while(jobs.stream().anyMatch(j->j.rem>0)) {
            List<Job> ready=new ArrayList<>();
            for(Job j:jobs)if(j.rem>0&&j.arrival<=time)ready.add(j);
            Job chosen;
            if(policy.equals("RR")){
                for(Job j:jobs)if(j.arrival==time)queue.addLast(j);
                if(expired!=null){queue.addLast(expired);expired=null;}
                chosen=current!=null?current:queue.peekFirst();
            }else if(current!=null&&!policy.equals("SRTF")&&!(policy.equals("PRIORITY")&&pre)){
                chosen=current;
            }else chosen=ready.stream().min(cmp).orElse(null);
            if(switching==0&&!paid&&chosen!=null&&last!=null&&chosen.id!=last&&cost>0){
                current=null;switching=cost;
            }
            if(switching>0){
                trace.add("CS");for(Job j:ready)j.wait++;
                switching--;time++;if(switching==0)paid=true;continue;
            }
            if(chosen==null){trace.add("IDLE");current=null;last=null;paid=false;time++;continue;}
            if(policy.equals("RR")&&current!=chosen){queue.removeFirst();left=q;}
            current=chosen;paid=false;trace.add("P"+current.id);
            for(Job j:ready)if(j!=current)j.wait++;
            current.rem--;last=current.id;time++;
            if(policy.equals("RR"))left--;
            if(current.rem==0){current=null;left=0;}
            else if(policy.equals("RR")&&left==0){expired=current;current=null;}
        }
        System.out.println(String.join(",",trace));
    }
    public static void main(String[] args) {
        if(args.length>0){run(args);return;}
        Scanner input=new Scanner(System.in);
        while(input.hasNextLine()){String line=input.nextLine().trim();if(!line.isEmpty())run(line.split(" +"));}
    }
}
