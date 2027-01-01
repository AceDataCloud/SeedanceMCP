import { afterEach, expect, test, vi } from 'vitest';
import { normalizeTask, retrieveTask, submitGeneration, retrieveTasks } from './client.js';

afterEach(() => vi.unstubAllGlobals());

test('submits one generation to the fixed service endpoint', async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ task_id: 'task-1', status: 'pending' }), { status: 200 }));
  vi.stubGlobal('fetch', fetch);
  const result = await submitGeneration({"prompt": "A teal paper cube slowly rotates on a cream studio background. Static camera, no text.", "model": "doubao-seedance-2-0-mini-260615", "resolution": "480p", "ratio": "16:9", "duration": 4, "generate_audio": false}, 'test-key');
  expect(result).toMatchObject({ taskId: 'task-1', status: 'pending', success: false });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0][0]).toBe('https://api.acedata.cloud/seedance/videos');
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({"content": [{"type": "text", "text": "A teal paper cube slowly rotates on a cream studio background. Static camera, no text."}], "model": "doubao-seedance-2-0-mini-260615", "resolution": "480p", "ratio": "16:9", "duration": 4, "generate_audio": false});
});

test('retrieves the same task and its terminal media URL without generating', async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({
    id: 'task-1', finished_at: 123,
    response: { success: true, data: [{ video_url: 'https://cdn.example/result.mp4' }], cost: { amount: 0.099 } }
  }), { status: 200 }));
  vi.stubGlobal('fetch', fetch);
  const result = await retrieveTask('task-1', 'test-key');
  expect(result).toMatchObject({ taskId: 'task-1', status: 'succeeded', success: true, costCredits: 0.099 });
  expect(result.mediaUrls).toEqual(['https://cdn.example/result.mp4']);
  expect(fetch.mock.calls[0][0]).toBe('https://api.acedata.cloud/seedance/tasks');
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ action: 'retrieve', id: 'task-1' });
});

test('unfinished task is pending even when a partial response exists', () => {
  expect(normalizeTask({ id: 'task-1', finished_at: null, response: { success: true } }).status).toBe('pending');
});

test('HTTP errors and validation never expose secrets', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { message: 'private upstream secret' } }), { status: 403 })));
  await expect(retrieveTask('task-1', 'private-key')).rejects.toThrow('HTTP 403');
  await expect(retrieveTask('task-1', 'Bearer private-key')).rejects.toThrow('without the Bearer prefix');
});

test('pending envelope remains pending even with nested success and media', () => {
  const task = normalizeTask({
    task_id: 'task-pending', status: 'processing',
    response: { success: true, data: [{ url: 'https://cdn.example/partial.mp4' }] }
  });
  expect(task.status).toBe('pending');
  expect(task.success).toBe(false);
  expect(task.mediaUrls).toEqual([]);
});

test('explicit nested failure takes precedence over an unfinished timestamp', () => {
  const task = normalizeTask({
    task_id: 'task-failed', finished_at: null,
    response: { status: 'failed', error: { message: 'private upstream' } }
  });
  expect(task.status).toBe('failed');
  expect(task.success).toBe(false);
  expect(task.mediaUrls).toEqual([]);
});

test('outer pending status wins over nested failure details', () => {
  const task = normalizeTask({
    task_id: 'task-pending-error', status: 'processing', finished_at: null,
    response: { success: false, error: { message: 'partial failure' } }
  });
  expect(task.status).toBe('pending');
  expect(task.success).toBe(false);
});

test('nested task state remains pending despite a partial media URL', () => {
  const task = normalizeTask({
    task: { id: 'task-nested', state: 'queued' },
    response: { data: [{ url: 'https://cdn.example/partial.mp4' }] }
  });
  expect(task.status).toBe('pending');
  expect(task.mediaUrls).toEqual([]);
});

test('completed task extracts media from a JSON-string response', () => {
  const task = normalizeTask({
    id: 'task-complete', finished_at: 123,
    response: JSON.stringify({ success: true, data: [{ url: 'https://cdn.example/final.mp4' }] })
  });
  expect(task.status).toBe('succeeded');
  expect(task.mediaUrls).toEqual(['https://cdn.example/final.mp4']);
});

test('batch retrieval sends one read-only query and keeps per-task status', async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [
    { id: 'task-1', finished_at: 123, response: { success: true, data: [{ url: 'https://cdn.example/final.mp4' }] } },
    { id: 'task-2', status: 'processing', finished_at: null }
  ] }), { status: 200 }));
  vi.stubGlobal('fetch', fetch);
  const result = await retrieveTasks(['task-1', 'task-2'], 'test-key');
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0][0]).toBe('https://api.acedata.cloud/seedance/tasks');
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ action: 'retrieve_batch', ids: ['task-1', 'task-2'] });
  expect(result).toMatchObject({ status: 'pending', success: false, taskIds: ['task-1', 'task-2'] });
  expect(result.items.map((item) => item.status)).toEqual(['succeeded', 'pending']);
  expect(result.mediaUrls).toEqual([]);
});

test('terminal Seedance content returns the video URL and actual duration', () => {
  const r=normalizeTask({id:'original',finished_at:2,response:{
    task_id:'original',success:true,
    data:{status:'succeeded',duration:6,content:{
      video_url:'https://example.com/signed-video?fixture=true',last_frame_url:'https://example.com/last.png',
    }},
  }},{lookup:true});
  expect(r).toMatchObject({status:'succeeded',mediaUrls:['https://example.com/signed-video?fixture=true'],durationSeconds:6});
});

test('checks nested provider status and hides unfinished video or metadata', () => {
  const row={id:'original',created_at:1,response:{
    task_id:'original',success:true,
    data:{status:'processing',duration:8,content:{video_url:'https://example.com/preview.mp4'}},
  }};
  const waiting=normalizeTask(row,{lookup:true});
  expect(waiting).toMatchObject({status:'pending',mediaUrls:[]});
  expect(waiting.durationSeconds).toBeUndefined();
  const failed=normalizeTask({...row,response:{...row.response,data:{...row.response.data,status:'failed'}}},{lookup:true});
  expect(failed).toMatchObject({status:'failed',mediaUrls:[]});
});

test('finished cover and audio are not a video result', () => {
  const r=normalizeTask({id:'original',finished_at:2,response:{success:true,data:{
    status:'succeeded',content:{image_url:'https://example.com/cover.png',audio_url:'https://example.com/audio.mp3'},
  }}},{lookup:true});
  expect(r).toMatchObject({status:'failed',errorCode:'missing_video',mediaUrls:[]});
});

test('lookup validates original task ID and trace', async () => {
  const fetch=vi.fn()
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json({id:'other',finished_at:2}))
    .mockResolvedValueOnce(Response.json({id:'original',trace_id:'a',response:{task_id:'original',trace_id:'b'}}));
  vi.stubGlobal('fetch',fetch);
  await expect(retrieveTask('original','fixture-key')).rejects.toThrow('not found');
  await expect(retrieveTask('original','fixture-key')).rejects.toThrow('original task');
  await expect(retrieveTask('original','fixture-key')).rejects.toThrow('original task trace');
});
