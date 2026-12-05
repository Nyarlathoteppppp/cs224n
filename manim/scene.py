"""Render one lesson with ManimCE. render.py sets LESSON and the media directory."""
import json
import math
import os
import re
import unicodedata
from pathlib import Path

import numpy as np
from manim import (AnimationGroup, Arc, Arrow, Circle, Create, Dot, FadeIn, FadeOut,
                   GrowArrow, LaggedStart, Line, MathTex, Rectangle, ReplacementTransform,
                   Rotate, RoundedRectangle, Scene, Succession, Text, VGroup, config)

from diagrams import AMBER, BLUE, BUILDERS, MUTED, PANEL, TEAL, WHITE, Board
from source import read_plan


FONT = os.environ.get("MANIM_CJK_FONT", "PingFang SC")
BACKGROUND = "#121e2c"


def xyz(xy):
    return np.array([*xy, 0.])


def label(value, size, color=WHITE, max_width=12.4):
    obj = Text(str(value), font=FONT, font_size=size, color=color,
               disable_ligatures=True, line_spacing=.72)
    if obj.width > max_width:
        obj.scale_to_fit_width(max_width)
    return obj


def build(item):
    kind, *p = item
    if kind == "text":
        text,x,y,color,size,limit=p
        return label(text,size,color,limit).move_to(xyz((x,y)))
    if kind == "heat":
        text,x,y,w=p
        frame=RoundedRectangle(width=1.76,height=.83,corner_radius=.06,stroke_color=TEAL,stroke_width=2,fill_color=TEAL,fill_opacity=.08+.65*w)
        return VGroup(frame,label(text,27)).move_to(xyz((x,y)))
    if kind == "box":
        text,x,y,color,w,h=p
        frame=RoundedRectangle(width=w,height=h,corner_radius=.085,stroke_color=color,
                               stroke_width=2.3,fill_color=color,fill_opacity=.105)
        content=label(text, min(31,h*43),color,w-.17)
        return VGroup(frame,content).move_to(xyz((x,y)))
    if kind == "bar":
        x,y,w,h,color=p
        return Rectangle(width=w,height=h,stroke_width=0,fill_color=color,fill_opacity=1).move_to(xyz((x+w/2,y)))
    if kind == "circle":
        x,y,r=p
        return Circle(radius=r,stroke_color=PANEL,stroke_width=2.7).move_to(xyz((x,y)))
    if kind == "arc":
        x,y,r,start,sweep=p
        return Arc(radius=r,start_angle=start,angle=sweep,arc_center=xyz((x,y)),color=AMBER,stroke_width=3)
    if kind == "line":
        a,z,color=p
        return Line(xyz(a),xyz(z),color=color,stroke_width=2)
    if kind == "arrow":
        a,z,color=p
        return Arrow(xyz(a),xyz(z),buff=0,color=color,stroke_width=3.6,max_tip_length_to_length_ratio=.23,tip_length=.18)
    if kind == "dot":
        x,y,c=p
        return Dot(xyz((x,y)),radius=.081,color=c)
    if kind == "math":
        expr,x,y=p
        obj=MathTex(expr,font_size=39,color=WHITE)
        if obj.width>12.1:obj.scale_to_fit_width(12.1)
        return obj.move_to(xyz((x,y)))
    raise ValueError(kind)


def caption_lines(text, limit=67):
    words=re.findall(r"[a-zA-Z0-9]+(?:[.,][0-9]+)*|.",text)
    lines=[""];n=0
    for word in words:
        width=sum(2 if unicodedata.east_asian_width(c) in ("W","F") else 1 for c in word)
        if n+width>limit and word not in "。！？；，、：）】":lines.append("");n=0
        lines[-1]+=word;n+=width
    return "\n".join(lines)


class Lesson(Scene):
    def construct(self):
        ident=os.environ["LESSON"];plan=read_plan(ident);self.camera.background_color=BACKGROUND
        self.add(label(plan["title"],37,WHITE,12.5).move_to(xyz((0,3.38))))
        self.add(Line(xyz((-6.4,2.90)),xyz((6.4,2.90)),color=PANEL,stroke_width=2))
        self.add(Line(xyz((-6.4,-2.45)),xyz((6.4,-2.45)),color=PANEL,stroke_width=2))
        previous={};live={};times=[]
        for index,step in enumerate(plan["steps"]):
            times.append(round(self.time,4))
            board=Board();BUILDERS[ident](board,index)
            board.text("step",f"{index+1} / 4   {step['label']}",0,2.48,TEAL,23,11)
            board.text("caption",caption_lines(step['caption']),0,-3.12,WHITE,28,12.48)
            fresh=board.items
            animations=[]
            for key in previous.keys()-fresh.keys():
                animations.append(FadeOut(live.pop(key)))
            for key,item in fresh.items():
                old=previous.get(key)
                if item==old:continue
                ob=build(item)
                if old:
                    former=live[key]
                    if key.startswith("ray") and item[0]=="arrow" and old[1]==item[1]:
                        origin=xyz(item[1]);v=xyz(old[2])-origin;w=xyz(item[2])-origin
                        angle=math.atan2(w[1],w[0])-math.atan2(v[1],v[0])
                        animations.append(Rotate(former,angle,about_point=origin));continue
                    if item[0] in ('text','math','box','heat','arrow'):
                        # Clear the old glyphs before revealing the next ones at the same location.
                        animations.append(Succession(FadeOut(former,run_time=.25),FadeIn(ob,run_time=.5)))
                    else:
                        animations.append(ReplacementTransform(former,ob))
                elif item[0] in ('line','circle','arc'):
                    animations.append(Create(ob))
                elif item[0]=='arrow':
                    animations.append(GrowArrow(ob))
                else:
                    animations.append(FadeIn(ob))
                live[key]=ob
            self.play(AnimationGroup(*animations),run_time=.75)
            previous=fresh
            # A stable final frame gives the reader time to connect the caption with the picture.
            self.wait(max(4.25,1+len(step["caption"])/5))
        times.append(round(self.time,4))
        Path(os.environ["TIMING_PATH"]).write_text(json.dumps(times))
