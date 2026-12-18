"""Makes every project clip one standard: 1280x720, 16:9, 30 fps, no audio, at most 12 seconds, a seamless loop, VP9 webm
plus an H.264 mp4 fallback and a poster, all in assets/clips/<slug>.*. Burned-in black bars are cropped first, then the
frame is cropped to 16:9 from the center, so every clip fills its box with no letterboxing anywhere on the site.

    py -3.12 web/tools/encode_clips.py            # every project
    py -3.12 web/tools/encode_clips.py unomi      # one project

The source for each project is its `src` in data/projects.json (the original recording), falling back to `img`.
After a run, `img` points at /assets/clips/<slug>.webm.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data" / "projects.json"
OUT = ROOT / "assets" / "clips"
W, H, FPS, MAX_LEN, FADE = 1280, 720, 30, 12.0, 0.6


def run(args):
    subprocess.run(args, check=True)


def duration(f):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)],
                         capture_output=True, text=True).stdout.strip()
    return float(out)


def size(f):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                          "-of", "csv=p=0", str(f)], capture_output=True, text=True).stdout.strip()
    return tuple(map(int, out.split(",")[:2]))


def bars(f):
    """The crop ffmpeg's cropdetect settles on, when it trims more than a few pixels."""
    log = subprocess.run(["ffmpeg", "-v", "info", "-ss", "1", "-i", str(f), "-vf", "cropdetect=24:2:0", "-frames:v", "120",
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    crops = re.findall(r"crop=(\d+):(\d+):(\d+):(\d+)", log)
    if not crops:
        return None
    cw, ch, cx, cy = map(int, crops[-1])
    w, h = size(f)
    return f"crop={cw}:{ch}:{cx}:{cy}," if (w - cw > 8 or h - ch > 8) else ""


def encode(p, items):
    src = ROOT / p.get("src", p["img"]).lstrip("/")
    OUT.mkdir(parents=True, exist_ok=True)
    webm, mp4, poster = OUT / f"{p['slug']}.webm", OUT / f"{p['slug']}.mp4", OUT / f"{p['slug']}-poster.jpg"
    length = min(duration(src), MAX_LEN + FADE)
    pre = (bars(src) or "") + f"crop='min(iw,ih*16/9)':'min(ih,iw*9/16)',scale={W}:{H},setsar=1,fps={FPS},format=yuv420p"
    # The body runs from FADE to the end; the first FADE seconds fade in over its tail, so the last frame leads into the first.
    graph = (f"[0:v]{pre},split[a][b];[a]trim={FADE}:{length},setpts=PTS-STARTPTS[body];"
             f"[b]trim=0:{FADE},setpts=PTS-STARTPTS[head];"
             f"[body][head]xfade=transition=fade:duration={FADE}:offset={length - 2 * FADE},format=yuv420p[v]")
    # xfade hands back 4:4:4 frames; VP9 then picks Profile 1, which Safari cannot play and Firefox can stall on. Pin 4:2:0.
    run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-filter_complex", graph, "-map", "[v]", "-an",
         "-c:v", "libvpx-vp9", "-pix_fmt", "yuv420p", "-b:v", "1500k", "-maxrate", "2000k", "-bufsize", "3000k", "-crf", "34",
         "-deadline", "good", "-cpu-used", "4", "-row-mt", "1", "-threads", "3", str(webm)])
    # The mp4 is what browsers play first. A keyframe every half second keeps the layer handoff's seek quick.
    run(["ffmpeg", "-v", "error", "-y", "-i", str(webm), "-c:v", "libx264", "-crf", "26", "-g", "15", "-keyint_min", "15", "-maxrate", "2000k",
         "-bufsize", "3000k", "-preset", "medium", "-threads", "3", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
         "-an", str(mp4)])
    # The poster is the frame named by posterFrame (0-based, chosen by hand), or the first frame. The site starts the clip there.
    pick = ["-vf", f"select=eq(n\\,{p['posterFrame']})", "-fps_mode", "passthrough"] if p.get("posterFrame") is not None else []
    run(["ffmpeg", "-v", "error", "-y", "-i", str(webm), *pick, "-frames:v", "1", "-q:v", "3", str(poster)])
    p.setdefault("src", p["img"])
    p["img"] = f"/assets/clips/{p['slug']}.webm"
    print(f"{p['slug']}: {size(webm)}, {duration(webm):.1f} s, webm {webm.stat().st_size / 1e6:.2f} MB, "
          f"mp4 {mp4.stat().st_size / 1e6:.2f} MB", flush=True)
    DATA.write_text(json.dumps(items, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    data = json.loads(DATA.read_text(encoding="utf-8"))
    items = data if isinstance(data, list) else data["projects"]
    only = set(sys.argv[1:])
    for p in items:
        if not only or p["slug"] in only:
            encode(p, data)
