"""MCP hints describe each operation, including optional outbound callbacks."""

from mcp.types import ToolAnnotations

READ = ToolAnnotations(readOnlyHint=True, destructiveHint=False, openWorldHint=False)
# The operation can deliver results to a caller-supplied webhook.
EXTERNAL_WRITE = ToolAnnotations(readOnlyHint=False, destructiveHint=True, openWorldHint=True)
