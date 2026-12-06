# Seedance MCP

Seedance video generation by Ace Data Cloud — text, image and existing task results in VS Code Chat.

[简体中文](https://github.com/AceDataCloud/SeedanceMCP/blob/main/vscode/README.zh-CN.md)

## Setup

1. Install [Seedance MCP](https://marketplace.visualstudio.com/items?itemName=acedatacloud.mcp-seedance) from publisher **acedatacloud** in VS Code 1.101 or later.
2. Open [Applications](https://platform.acedata.cloud/console/applications?utm_source=vscode&utm_medium=referral&utm_campaign=evergreen) and sign in. On **General application**, choose **Create API Key** if you have no key, then use **① Copy**. For a separate key, select **② Manage Keys → Create**.

   ![Copy the masked application key or open Manage Keys](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

3. In the Command Palette, run **Seedance MCP: Set Ace Data Cloud API Key** and paste the raw api key. VS Code stores it in SecretStorage.
4. In **Chat → Agent**, choose a tool-capable model. Open **Configure Tools**, enable **Seedance MCP**, and ask: “Call `seedance_list_models`.” List all available Seedance models with their capabilities.

Check pricing before generating. If a request returns a task ID, keep it and query that same task for the result.

[Documentation](https://platform.acedata.cloud/documents/seedance-mcp?utm_source=vscode&utm_medium=referral&utm_campaign=evergreen)

## Tools

| Tool | Purpose |
|---|---|
| `seedance_generate_video` | Generate AI video from a text prompt using ByteDance Seedance. |
| `seedance_generate_video_from_image` | Generate AI video using reference images with ByteDance Seedance. |
| `seedance_get_task` | Query the status and result of a video generation task. |
| `seedance_get_tasks_batch` | Query multiple video generation tasks at once. |
| `seedance_list_actions` | List all available Seedance API actions and corresponding tools. |
| `seedance_list_models` | List all available Seedance models with their capabilities. |
| `seedance_list_resolutions` | List all available resolutions and aspect ratios for Seedance. |

### Alternative: manual `mcp.json`

Use **MCP: Open User Configuration** or a workspace's `.vscode/mcp.json` instead of enabling the same server twice.

```json
{
  "servers": {
    "seedance": {
      "type": "http",
      "url": "https://seedance.mcp.acedata.cloud/mcp",
      "headers": {
        "Authorization": "Bearer ${input:acedatacloud_api_token}"
      }
    }
  },
  "inputs": [
    {
      "type": "promptString",
      "id": "acedatacloud_api_token",
      "description": "Ace Data Cloud API Key",
      "password": true
    }
  ]
}
```
