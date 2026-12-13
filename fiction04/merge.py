#!/usr/bin/env python3
import subprocess, os, glob, base64
TOTAL_F=12355; COUNT=27; FPS=24
per=(TOTAL_F+COUNT-1)//COUNT
os.makedirs("out",exist_ok=True)
parts=[]
for i in range(COUNT):
    src=f"chunks/chunk-{i:02d}.mp4"
    assert os.path.exists(src), src
    start=i*per; end=min(TOTAL_F,start+per)
    trim=0 if i==0 else 24/FPS
    dur=(end-start)/FPS
    out=f"out/part-{i:02d}.mp4"
    subprocess.run(["ffmpeg","-v","error","-y","-ss",str(trim),"-i",src,"-t",str(dur),
      "-vf","scale=1920:1080:flags=lanczos,format=yuv420p","-r","24",
      "-c:v","libx264","-preset","medium","-crf","17","-an",out],check=True)
    parts.append(out); print(out,flush=True)
with open("out/concat.txt","w") as f:
    for p in parts: f.write(f"file '{os.path.abspath(p)}'\n")
subprocess.run(["ffmpeg","-v","error","-y","-f","concat","-safe","0","-i","out/concat.txt","-c","copy","out/video-only.mp4"],check=True)
data=base64.b64decode("".join(open(f"mix.b64.part{i}").read() for i in range(4)))
open("mix.opus","wb").write(data)
subprocess.run(["ffmpeg","-v","error","-y","-i","out/video-only.mp4","-i","mix.opus",
  "-vf","ass=captions.ass,fade=t=out:st=513.59:d=1.2",
  "-c:v","libx264","-preset","medium","-crf","17","-c:a","aac","-b:a","192k",
  "-shortest","-movflags","+faststart","crush-headphones-story.mp4"],check=True)
print("FINAL DONE")
