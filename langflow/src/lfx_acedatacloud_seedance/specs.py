"""Published fields for the Seedance Langflow component."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class Field:
    name: str
    label: str
    kind: str = "text"
    default: Any = ""
    required: bool = False
    options: tuple[str, ...] = ()
    info: str = ""


@dataclass(frozen=True)
class Service:
    name: str
    display: str
    path: str
    task_path: str | None
    fields: tuple[Field, ...]
    fixed: tuple[tuple[str, Any], ...] = ()
    advanced: tuple[str, ...] = ()


SERVICES: dict[str, Service] = {
    "seedance": Service(
        "seedance",
        "Seedance",
        "/seedance/videos",
        "/seedance/tasks",
        (
            Field("prompt", "Prompt", "multiline", required=True),
            Field(
                "model",
                "Model",
                default="doubao-seedance-2-0-mini-260615",
                options=("doubao-seedance-2-0-mini-260615",),
            ),
            Field("duration", "Duration (seconds)", "int", 4),
            Field("resolution", "Resolution", default="480p", options=("480p",)),
            Field("ratio", "Aspect ratio", default="16:9"),
            Field("generate_audio", "Generate audio", "bool", False),
        ),
        advanced=("seed", "camerafixed", "watermark", "callback_url", "async"),
    ),
}
