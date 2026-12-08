# Seedance

![Seedance](assets/icon.png)

Create Seedance video from text or a source image and retrieve the resulting video task. [简体中文](README.zh-CN.md)

## Audio/video fixture timing

Check audio and video start/end timestamps in local media fixtures. [Run the two local examples](skills/seedance-video/SKILL.md). Python and FFmpeg are sufficient for the fixture workflow.

## Install

```sh
copilot plugin marketplace add AceDataCloud/MCPs
copilot plugin install seedance@acedatacloud
```

Install Python 3.10+ and [uv](https://docs.astral.sh/uv/). Set your application key as `ACEDATACLOUD_SEEDANCE_API_TOKEN` in the shell that starts Copilot. The plugin runs the published `mcp-seedance==2026.12.6.5` MCP with a service-specific tool list. The metadata tool `seedance_list_resolutions` displays options. Requested processing sends the selected input to Ace Data Cloud and may spend credits. [Application keys](https://platform.acedata.cloud/console/applications) · [Pricing](https://platform.acedata.cloud/models) · [Privacy](https://platform.acedata.cloud/privacy)

## Use in Copilot

Check available resolutions, choose the input mode, and separate subject movement from camera motion. Retain the returned task ID to check the finished video. [Skill and tools](skills/seedance-video/SKILL.md)

## Existing installations

Run `copilot plugin uninstall seedance-by-ace-data-cloud@ace-data-cloud` before installing this version. The service-specific environment key remains the same. Check `copilot mcp list` for one `ace-seedance` connection.

Maintained by Ace Data Cloud. [Releases](https://github.com/AceDataCloud/SeedanceMCP/releases) · [Support](mailto:support@acedata.cloud)
