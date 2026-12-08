---
name: seedance-video
description: Create Seedance video from text or a source image and retrieve the resulting video task. Use when the user asks for a Seedance workflow.
---

# Seedance

Check available resolutions, choose the input mode, and separate subject movement from camera motion. Retain the returned task ID to check the finished video.

Start with `seedance_list_resolutions` for service options. Use the actual schema of the selected tool for its inputs. Media processing uses the user's Ace account when requested. For asynchronous operations, return the original task ID, query that task for completion and use the final result link. Retain upstream failures and pending states.

## Available tools

- `seedance_list_models`
- `seedance_list_resolutions`
- `seedance_generate_video`
- `seedance_generate_video_from_image`
- `seedance_get_task`
