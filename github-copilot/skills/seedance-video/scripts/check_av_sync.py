"""Check stream start/end alignment for a short, local audio/video fixture."""

import argparse
import json
import subprocess
from fractions import Fraction
from pathlib import Path


def stream_interval(stream):
    # Timestamp and duration ticks are in this stream's own time base.
    unit = Fraction(stream["time_base"])
    start = int(stream["start_pts"]) * unit
    duration = int(stream["duration_ts"]) * unit
    if unit <= 0 or duration <= 0:
        raise ValueError("invalid stream duration or time base")
    return start, start + duration


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("clip", type=Path)
    parser.add_argument("--tolerance-ms", type=int, default=80)
    args = parser.parse_args()
    if args.tolerance_ms < 0 or not args.clip.is_file():
        parser.error("supply a local clip and a nonnegative tolerance")
    try:
        probe = subprocess.run(
            [
                "ffprobe",
                "-v",
                "error",
                "-protocol_whitelist",
                "file",
                "-show_streams",
                "-show_entries",
                "stream=codec_type,time_base,start_pts,duration_ts:stream_disposition=attached_pic",
                "-of",
                "json",
                str(args.clip.resolve()),
            ],
            capture_output=True,
            check=True,
            text=True,
            timeout=30,
        )
        streams = json.loads(probe.stdout)["streams"]
        intervals = {}
        for kind in ("audio", "video"):
            matches = [
                s
                for s in streams
                if s["codec_type"] == kind and not s.get("disposition", {}).get("attached_pic")
            ]
            if len(matches) != 1:
                raise ValueError(f"expected one {kind} stream, found {len(matches)}")
            intervals[kind] = stream_interval(matches[0])
        audio, video = intervals["audio"], intervals["video"]
        offsets = [(a - v) * 1000 for a, v in zip(audio, video, strict=True)]
    except (
        OSError,
        subprocess.SubprocessError,
        KeyError,
        TypeError,
        ValueError,
        ZeroDivisionError,
    ) as error:
        parser.exit(1, f"cannot inspect stream timing: {error}\n")
    print(
        json.dumps(
            {
                "audio_minus_video_start_ms": float(offsets[0]),
                "audio_minus_video_end_ms": float(offsets[1]),
            }
        )
    )
    if any(abs(value) > args.tolerance_ms for value in offsets):
        parser.exit(1, f"stream timestamps exceed the {args.tolerance_ms} ms tolerance\n")


if __name__ == "__main__":
    main()
