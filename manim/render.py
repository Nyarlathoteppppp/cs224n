"""Build all 16 MP4s, cover frames and the offline player manifest; pass IDs for a partial rebuild."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

from source import ROOT, read_plan


REPO=ROOT.parent
MEDIA=REPO/'media'/'lessons'
OUTPUT=REPO/'data'/'videos.js'
FPS=15


def render(ident,scratch):
    plan=read_plan(ident);timing=scratch/'times.json'
    cache=scratch/'media';cache.mkdir()
    env=dict(os.environ,LESSON=ident,TIMING_PATH=str(timing))
    # MathTex discovers BasicTeX here on macOS; other systems can provide latex and dvisvgm on PATH.
    env['PATH']='/Library/TeX/texbin:'+env['PATH']
    subprocess.run([sys.executable,'-m','manim','--disable_caching','--progress_bar','none',
                    '-r','1280,720','--fps',str(FPS),'--media_dir',str(cache),
                    str(ROOT/'scene.py'),'Lesson'],cwd=ROOT,env=env,check=True)
    src=next(f for f in cache.rglob('Lesson.mp4') if 'partial_movie_files' not in f.parts)
    MEDIA.mkdir(parents=True,exist_ok=True);dest=MEDIA/(ident+'.mp4')
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(src),'-an','-c:v','libx264','-preset','medium','-crf','23',
                    '-pix_fmt','yuv420p','-movflags','+faststart','-threads','2',str(dest)],check=True)
    times=json.loads(timing.read_text());assert len(times)==len(plan['steps'])+1
    for step,time in zip(plan['steps'],times):step['start']=time
    poster=MEDIA/(ident+'.jpg')
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-ss','1.5','-i',str(dest),
                    '-frames:v','1','-vf','scale=768:-1','-c:v','mjpeg','-q:v','3','-threads','1',str(poster)],check=True)
    plan.update(src=dest.relative_to(REPO).as_posix(),poster=poster.relative_to(REPO).as_posix(),duration=times[-1])
    return plan


PREFIX='window.CS224N.content.videos = '
def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('ids',nargs='*')
    cli.add_argument('--jobs',type=int,default=2)
    args=cli.parse_args();ids=args.ids or sorted(p.stem for p in (ROOT/'plans').glob('*.md'))
    from concurrent.futures import ThreadPoolExecutor
    def produce(ident):
        with tempfile.TemporaryDirectory(prefix='cs224n-'+ident+'-') as tmp:
            return ident,render(ident,Path(tmp))
    old=json.loads(OUTPUT.read_text().removeprefix(PREFIX).rstrip().removesuffix(';')) if OUTPUT.exists() else {}
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        for ident,plan in pool.map(produce,ids):old[ident]=plan
    OUTPUT.write_text(PREFIX+json.dumps(old,ensure_ascii=False,indent=2,sort_keys=True)+';\n')


if __name__=='__main__':main()
