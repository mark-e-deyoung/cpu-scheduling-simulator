"""One scene, independent engine environments. Input is the qualified JS trace."""
import json, os
from pathlib import Path
if os.environ.get("MANIM_BACKEND") == "gl":
    from manimlib import *
    Formula = lambda expression: Tex(expression, template='basic')
else:
    from manim import *
    Formula = MathTex

class SchedulerRR(Scene):
    def construct(self):
        data=json.loads(Path(os.environ.get("TRACE_PATH","evidence/rr-trace.json")).read_text())
        self.camera.background_color = "#101923"
        def txt(s, size=27, color=WHITE):
            return Text(str(s), font_size=size, color=color)
        title=txt("Round Robin | quantum 2, switch cost 1",34).move_to(UP*3.48)
        footer=Formula(r"W_i=C_i-A_i-B_i,\quad T_i=C_i-A_i").scale(.75).move_to(DOWN*3.48)
        code=VGroup(*[txt(line,21) for line in data["lines"]]).arrange(DOWN,aligned_edge=LEFT,buff=.23).move_to(LEFT*3.5+UP*.75)
        hl=SurroundingRectangle(code[0],color=YELLOW,buff=.09)
        def panel(f):
            header=txt(f't = {f["t"]}   |   {f["kind"].upper()}',29)
            arr=txt("Arrivals: "+(", ".join(f["arrivals"]) or "none"),23)
            queue_title=txt("Ready queue (front left)",23)
            boxes=[]
            for pid in f["ready"]:
                label=txt(pid,24)
                box=RoundedRectangle(width=.85,height=.55,corner_radius=.08,color=BLUE)
                boxes.append(VGroup(box,label))
            queue=VGroup(*boxes).arrange(RIGHT,buff=.12) if boxes else txt("empty",22)
            cpu=VGroup(RoundedRectangle(width=3.6,height=.75,corner_radius=.10,color=TEAL),txt("CPU: "+f["pid"],29))
            rem=txt("Remaining before tick: "+(str(f["remaining"]) if f["remaining"] is not None else "—"),22)
            line=txt("Tick ["+str(f["t"])+", "+str(f["t"]+1)+")",23)
            return VGroup(header,arr,queue_title,queue,cpu,rem,line).arrange(DOWN,buff=.22).move_to(RIGHT*3.45+UP*.65)
        self.add(title,footer,code,hl)
        first=data["frames"][0];view=panel(first)
        self.add(view)
        self.play(Transform(hl,SurroundingRectangle(code[first["stage"]],color=YELLOW,buff=.09)),run_time=.2)
        self.wait(.25)
        tick_width=min(.51,12/len(data["frames"]))
        timeline=VGroup()
        for f in data["frames"]:
            if f["t"]>0:
                target=panel(f)
                self.play(Transform(view,target),Transform(hl,SurroundingRectangle(code[f["stage"]],color=YELLOW,buff=.09)),run_time=.25)
            color={"P1":"#58A6FF","P2":"#5AC88A","P3":"#B68DFF","P4":"#FFAE65","CS":"#8795A4","IDLE":"#8795A4"}.get(f["pid"],WHITE)
            block=VGroup(Rectangle(width=tick_width,height=.44,color=color,fill_color=color,fill_opacity=.55),txt(f["pid"],15))
            block.move_to(LEFT*(len(data["frames"])-1)*tick_width/2+RIGHT*f["t"]*tick_width+DOWN*2.35)
            timeline.add(block);self.play(FadeIn(block),run_time=.12)
        avg=sum(s["wait"] for s in data["stats"])/len(data["stats"])
        summary=txt(f"Average wait = {avg:.2f} ticks | busy = {data['busy']} / {data['makespan']}",25).move_to(DOWN*2.9)
        self.play(FadeIn(summary),run_time=.3);self.wait(.8)
