"""Read the editable Markdown storyboards. These are also the player's transcript source."""
import re
from pathlib import Path


ROOT=Path(__file__).resolve().parent


def read_plan(ident):
    text=(ROOT/'plans'/(ident+'.md')).read_text()
    main=text.split('## 画面连续性',1)[0]
    steps=[]
    for section in re.split(r'^### \d+\. ',main,flags=re.M)[1:]:
        title,caption,detail,_=section.strip().split('\n\n',3)
        steps.append(dict(label=title,caption=caption.removeprefix('> '),detail=detail))
    if len(steps)!=4:raise ValueError(ident)
    return dict(title=text.splitlines()[0].removeprefix('# '),steps=steps)
