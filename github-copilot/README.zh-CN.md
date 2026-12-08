# Seedance

![Seedance](assets/icon.png)

使用 Seedance 从文字或图片生成视频，查询支持的分辨率及任务结果。 [English](README.md)

## 本地测试

本地核对音视频流起止时间。合成样例可复现音轨提前 500 毫秒结束的回归。 [脚本及样例](skills/seedance-video/SKILL.md)只需 Python 和 FFmpeg。

```sh
copilot plugin marketplace add AceDataCloud/MCPs
copilot plugin install seedance@acedatacloud
```

安装 Python 3.10+ 和 [uv](https://docs.astral.sh/uv/)，在启动 Copilot 的环境中设置应用密钥 `ACEDATACLOUD_SEEDANCE_API_TOKEN`。用 `seedance_list_resolutions` 查看可用操作。请求处理媒体时，所选输入会发到 Ace Data Cloud，可能消耗 Credits。[应用密钥](https://platform.acedata.cloud/console/applications) · [工具和工作流](skills/seedance-video/SKILL.md) · [正式发行](https://github.com/AceDataCloud/SeedanceMCP/releases)

旧合集用户先用 `copilot plugin uninstall seedance-by-ace-data-cloud@ace-data-cloud` 移除旧包，再安装短 ID。原应用密钥可继续使用。
