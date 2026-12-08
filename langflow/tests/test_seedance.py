import asyncio

from lfx_acedatacloud_seedance.components import base
from lfx_acedatacloud_seedance.components.acedatacloud.seedance import SeedanceGenerateComponent
from lfx_acedatacloud_seedance.components.acedatacloud.seedance_task import (
    SeedanceRetrieveTaskComponent,
)


def test_generate_then_retrieve_original_video(monkeypatch):
    calls = []
    replies = iter(
        [
            {"task_id": "video-1"},
            {"id": "video-1", "finished_at": None, "response": {}},
            {
                "id": "video-1",
                "finished_at": 1,
                "response": {"status": "succeeded", "video_url": "https://example.org/boat.mp4"},
            },
        ]
    )

    async def transport(path, key, body, **_kwargs):
        assert key == "fixture"
        calls.append((path, dict(body)))
        return next(replies)

    monkeypatch.setattr(base, "post_json", transport)
    node = SeedanceGenerateComponent(
        api_key="fixture", prompt="A paper boat", extra_parameters={"async": True}
    )
    submitted = asyncio.run(node.run())
    assert submitted.data["task_id"] == "video-1"
    assert calls[0][1]["content"] == [{"type": "text", "text": "A paper boat"}]
    assert calls[0][1]["duration"] == 4
    lookup = SeedanceRetrieveTaskComponent(
        api_key="fixture", submitted_task=submitted, wait_seconds=0
    )
    assert asyncio.run(lookup.run()).data["status"] == "pending"
    assert asyncio.run(lookup.run()).data["media_urls"] == ["https://example.org/boat.mp4"]
    assert [p for p, _ in calls] == ["/seedance/videos", "/seedance/tasks", "/seedance/tasks"]
    assert calls[1][1] == calls[2][1] == {"action": "retrieve", "id": "video-1"}
