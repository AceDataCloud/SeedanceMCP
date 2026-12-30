#!/usr/bin/env python3
"""
Seedance MCP Server - AI Video Generation via AceDataCloud API.

A Model Context Protocol (MCP) server that provides tools for generating
AI videos using ByteDance Seedance through the AceDataCloud platform.
"""

import argparse
import logging
import sys
from importlib import metadata

from dotenv import load_dotenv
from pydantic import AnyHttpUrl

# Load environment variables before importing other modules
load_dotenv()

from core.config import settings
from core.server import mcp
from core.server_card import registered_tool_cards

# Configure logging
logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


def safe_print(text: str) -> None:
    """Print to stderr safely, handling encoding issues."""
    if not sys.stderr.isatty():
        logger.debug(f"[Seedance MCP] {text}")
        return

    try:
        print(text, file=sys.stderr)
    except UnicodeEncodeError:
        print(text.encode("ascii", errors="replace").decode(), file=sys.stderr)


def get_version() -> str:
    """Get the package version."""
    try:
        return metadata.version("mcp-seedance")
    except metadata.PackageNotFoundError:
        return "dev"


def main() -> None:
    """Run the Seedance MCP server."""
    parser = argparse.ArgumentParser(
        description="Seedance MCP Server - AI Video Generation",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  mcp-seedance                    # Run with stdio transport (default)
  mcp-seedance --transport http   # Run with HTTP transport
  mcp-seedance --version          # Show version

Environment Variables:
  ACEDATACLOUD_API_TOKEN        API token from AceDataCloud (required)
  SEEDANCE_DEFAULT_MODEL        Default model (default: doubao-seedance-2-0-260128)
  SEEDANCE_DEFAULT_RESOLUTION   Default resolution (default: 720p)
  SEEDANCE_DEFAULT_RATIO        Default aspect ratio (default: 16:9)
  SEEDANCE_DEFAULT_DURATION     Default duration in seconds (default: 5)
  SEEDANCE_REQUEST_TIMEOUT      Request timeout in seconds (default: 1800)
  LOG_LEVEL                     Logging level (default: INFO)
        """,
    )
    parser.add_argument(
        "--version",
        action="version",
        version=f"mcp-seedance {get_version()}",
    )
    parser.add_argument(
        "--transport",
        choices=["stdio", "http"],
        default="stdio",
        help="Transport mode (default: stdio)",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=8000,
        help="Port for HTTP transport (default: 8000)",
    )
    args = parser.parse_args()

    # Print startup banner
    safe_print("")
    safe_print("=" * 50)
    safe_print("  Seedance MCP Server - AI Video Generation")
    safe_print("=" * 50)
    safe_print("")
    safe_print(f"  Version:      {get_version()}")
    safe_print(f"  Transport:    {args.transport}")
    safe_print(f"  Model:        {settings.default_model}")
    safe_print(f"  Resolution:   {settings.default_resolution}")
    safe_print(f"  Ratio:        {settings.default_ratio}")
    safe_print(f"  Log Level:    {settings.log_level}")
    safe_print("")

    # Validate configuration
    if not settings.is_configured and args.transport != "http":
        safe_print("  [ERROR] ACEDATACLOUD_API_TOKEN not configured!")
        safe_print("  Get your token from https://platform.acedata.cloud")
        safe_print("")
        sys.exit(1)

    if args.transport == "http":
        safe_print("  [OK] HTTP mode - tokens from request headers")
    else:
        safe_print("  [OK] API token configured")
    safe_print("")

    # Import tools and prompts to register them
    safe_print("  Loading tools and prompts...")
    import prompts  # noqa: F401, I001
    import tools  # noqa: F401

    safe_print("  [OK] Tools and prompts loaded")
    safe_print("")
    safe_print("  Available tools:")
    safe_print("    - seedance_generate_video")
    safe_print("    - seedance_generate_video_from_image")
    safe_print("    - seedance_get_task")
    safe_print("    - seedance_get_tasks_batch")
    safe_print("    - seedance_list_models")
    safe_print("    - seedance_list_resolutions")
    safe_print("    - seedance_list_actions")
    safe_print("")
    safe_print("  Available prompts:")
    safe_print("    - seedance_video_generation_guide")
    safe_print("    - seedance_workflow_examples")
    safe_print("    - seedance_prompt_suggestions")
    safe_print("")
    safe_print("=" * 50)
    safe_print("  Ready for MCP connections")
    safe_print("=" * 50)
    safe_print("")

    # Run the server
    try:
        if args.transport == "http":
            import contextlib

            import uvicorn
            from starlette.applications import Starlette
            from starlette.requests import Request
            from starlette.responses import JSONResponse, RedirectResponse
            from starlette.routing import BaseRoute, Mount, Route

            from core.http_health import OAuthReadinessProbe
            from core.oauth import sse_routes
            from core.server import exchange_provider, oauth_provider

            readiness = OAuthReadinessProbe()

            async def health(_request: Request) -> JSONResponse:
                return JSONResponse({"status": "ok"})

            async def ready(_request: Request) -> JSONResponse:
                available = await readiness.ready()
                return JSONResponse(
                    {"status": "ready" if available else "unavailable"},
                    status_code=200 if available else 503,
                )

            async def favicon(_request: Request) -> RedirectResponse:
                return RedirectResponse("https://cdn.acedata.cloud/9q90dl.png", status_code=301)

            async def server_card(_request: Request) -> JSONResponse:
                """MCP Server Card for Smithery and other registries."""
                return JSONResponse(
                    {
                        "serverInfo": {"name": "Seedance MCP"},
                        "authentication": {
                            "required": True,
                            "schemes": ["bearer", "oauth2"] if oauth_provider else ["bearer"],
                        },
                        "tools": registered_tool_cards(mcp),
                        "prompts": [
                            {
                                "name": "seedance_video_generation_guide",
                                "description": "Guide for video generation",
                            },
                            {
                                "name": "seedance_workflow_examples",
                                "description": "Example workflows",
                            },
                            {
                                "name": "seedance_prompt_suggestions",
                                "description": "Prompt suggestions",
                            },
                        ],
                        "resources": [],
                    }
                )

            @contextlib.asynccontextmanager
            async def lifespan(_app: Starlette):  # type: ignore[no-untyped-def]
                try:
                    async with mcp.session_manager.run():
                        yield
                finally:
                    await readiness.close()

            mcp.settings.stateless_http = True
            mcp.settings.json_response = True
            mcp.settings.streamable_http_path = "/mcp"

            # Build routes
            routes: list[BaseRoute] = [
                Route("/health", health),
                Route("/ready", ready),
                Route("/favicon.ico", favicon),
                Route("/.well-known/mcp/server-card.json", server_card),
            ]

            # Add OAuth callback route if OAuth is enabled
            if oauth_provider:
                routes.append(Route("/oauth/callback", oauth_provider.handle_callback))

            # Mount legacy SSE transport (/sse + /messages) alongside Streamable HTTP (/mcp)
            # so SSE-only clients (e.g. OOBE Synapse SDK) and modern Streamable HTTP
            # clients are both supported on the same endpoint.
            routes.extend(sse_routes(mcp, mixed=exchange_provider is not None))
            # Keep the legacy SSE metadata at the issuer root. Advertise the
            # exact resource URI used by Streamable HTTP clients (RFC 9728).
            if mcp.settings.auth:
                mcp.settings.auth.resource_server_url = AnyHttpUrl(
                    f"{str(mcp.settings.auth.issuer_url).rstrip('/')}{mcp.settings.streamable_http_path}"
                )
            routes.append(Mount("/", app=mcp.streamable_http_app()))

            app = Starlette(routes=routes, lifespan=lifespan)
            if exchange_provider is not None:
                from core.exchange import apply_exchange

                apply_exchange(app, exchange_provider)
            uvicorn.run(app, host="0.0.0.0", port=args.port, access_log=exchange_provider is None)
        else:
            mcp.run(transport="stdio")
    except KeyboardInterrupt:
        safe_print("\nShutdown requested")
        sys.exit(0)
    except Exception as e:
        logger.error(f"Server error: {e}", exc_info=True)
        sys.exit(1)


if __name__ == "__main__":
    main()
