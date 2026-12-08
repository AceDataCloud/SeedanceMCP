---
name: seedance-video
description: Check audio and video start/end timestamps in local media fixtures. Create Seedance video from text or a source image when requested.
---

# Seedance

Check available resolutions, choose the input mode, and separate subject movement from camera motion. Retain the returned task ID to check the finished video.

Start with `seedance_list_resolutions` for service options. Use the actual schema of the selected tool for its inputs. Media processing uses the user's Ace account when requested. For asynchronous operations, return the original task ID, query that task for completion and use the final result link. Retain upstream failures and pending states.

## Audio/video fixture timing

Use Python 3.10+ and FFmpeg with ffprobe on PATH. From this skill directory run the [offline check](scripts/check_av_sync.py) with the [passing fixture](examples/aligned.mp4) and then the [failing fixture](examples/short-audio.mp4). Neither test calls an API.

```sh
python3 scripts/check_av_sync.py examples/aligned.mp4 --tolerance-ms 80
```

The bundled, synthetic one-second fixture has matching audio and video start and end times. Replace the filename with `examples/short-audio.mp4` to reproduce an audio track that ends 500 ms early. Use a local file with one audio and one video stream and stored duration/PTS metadata. This checks container time alignment, not lip sync or spoken content.

## Available tools

- `seedance_list_models`
- `seedance_list_resolutions`
- `seedance_generate_video`
- `seedance_generate_video_from_image`
- `seedance_get_task`
