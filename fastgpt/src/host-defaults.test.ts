import { afterEach, expect, test, vi } from 'vitest';
import plugin from '../index.ts';

afterEach(() => vi.unstubAllGlobals());

const context = { secrets: { apiKey: 'fixture-key' } } as never;

function mockAcceptedTask() {
  const fetch = vi.fn().mockResolvedValue(Response.json({ task_id: 'fixture-task', status: 'pending' }));
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

test('host generation applies the declared defaults to one request', async () => {
  const fetch = mockAcceptedTask();
  const result = await plugin.getToolHandler('generate')!.handler({ prompt: '  A slow pan  ' } as never, context);
  expect(result).toMatchObject({ taskId: 'fixture-task', status: 'pending' });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0][0]).toBe('https://api.acedata.cloud/seedance/videos');
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
    content: [{ type: 'text', text: 'A slow pan' }], model: 'doubao-seedance-2-0-mini-260615',
    resolution: '480p', ratio: '16:9', duration: 4, generate_audio: false, async: true
  });
});

test('host generation preserves explicit options and reference media', async () => {
  const fetch = mockAcceptedTask();
  await plugin.getToolHandler('generate')!.handler({
    prompt: 'Animate', model: 'doubao-seedance-2-0-mini-260615', resolution: '720p', ratio: '9:16',
    duration: 6, generate_audio: true, referenceImageUrls: ['https://example.com/image.png'],
    referenceVideoUrls: ['https://example.com/video.mp4'], referenceAudioUrls: ['https://example.com/audio.mp3']
  } as never, context);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
    content: [
      { type: 'text', text: 'Animate' },
      { type: 'image_url', image_url: { url: 'https://example.com/image.png' }, role: 'reference_image' },
      { type: 'video_url', video_url: { url: 'https://example.com/video.mp4' }, role: 'reference_video' },
      { type: 'audio_url', audio_url: { url: 'https://example.com/audio.mp3' }, role: 'reference_audio' }
    ],
    model: 'doubao-seedance-2-0-mini-260615', resolution: '720p', ratio: '9:16', duration: 6,
    generate_audio: true, async: true
  });
});

test.each([
  ['generate', { prompt: ' ' }],
  ['generate', { prompt: 'Animate', duration: 31 }],
  ['generate', { prompt: 'Animate', referenceImageUrls: ['http://example.com/image.png'] }],
  ['generate', { prompt: 'Animate', lastFrameUrl: 'https://example.com/last.png' }],
  ['retrieveTask', { taskId: ' ' }],
  ['retrieveTasks', { taskIds: Array.from({ length: 21 }, (_, i) => `task-${i}`) }]
])('host rejects invalid %s input before sending', async (toolId, input) => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect(plugin.getToolHandler(toolId as string)!.handler(input as never, context)).rejects.toThrow();
  expect(fetch).not.toHaveBeenCalled();
});

test('host trims an existing task ID before retrieval', async () => {
  const fetch=vi.fn().mockResolvedValue(Response.json({id:'task-1',status:'pending'}));
  vi.stubGlobal('fetch',fetch);
  await plugin.getToolHandler('retrieveTask')!.handler({ taskId: '  task-1  ' } as never, context);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ action: 'retrieve', id: 'task-1' });
});
