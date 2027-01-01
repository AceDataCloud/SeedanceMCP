import { afterEach, describe, expect, it, test, vi } from 'vitest';
import { retrieveTasks } from './client.ts';

afterEach(() => vi.unstubAllGlobals());

const completed = (id: string) => ({
  id,
  finished_at: 1,
  response: { success: true, data: [{ url: `https://example.com/${id}.mp4` }] }
});

describe('batch task identity and completeness', () => {
  it('does not mark an omitted task as completed or assign its ID by position', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ items: [completed('second')] }));
    vi.stubGlobal('fetch', fetchMock);
    const result = await retrieveTasks(['first', 'second'], 'test-key');
    expect(result.status).toBe('pending');
    expect(result.success).toBe(false);
    expect(result.mediaUrls).toEqual([]);
    expect(result.items[0].taskId).toBe('second');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      action: 'retrieve_batch', ids: ['first', 'second']
    });
  });

  it('requires every returned ID to belong to the requested tasks', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
      items: [completed('first'), completed('other')]
    })));
    await expect(retrieveTasks(['first', 'second'], 'test-key')).rejects.toThrow('requested original tasks');
  });

  it('does not invent an ID for an unidentified response item', async () => {
    const { id: _id, ...unidentified } = completed('first');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ items: [unidentified] })));
    await expect(retrieveTasks(['first'], 'test-key')).rejects.toThrow('requested original task');
  });

  it('accepts complete successful items in a different order', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
      items: [completed('second'), completed('first')]
    })));
    const result = await retrieveTasks(['first', 'second'], 'test-key');
    expect(result.status).toBe('succeeded');
    expect(result.success).toBe(true);
    expect(result.items.map(item => item.taskId)).toEqual(['second', 'first']);
  });
});

test('a completed item without a video does not discard another valid video', async () => {
  const first = completed('first');
  const empty = { id: 'empty', finished_at: 2, response: { task_id: 'empty', success: true, data: [] } };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ items: [first, empty] })));
  const result = await retrieveTasks(['first', 'empty'], 'fixture-key');
  expect(result).toMatchObject({status: 'failed', success: false, mediaUrls: [],
    items: [
      { taskId: 'first', status: 'succeeded', mediaUrls: ['https://example.com/first.mp4'] },
      { taskId: 'empty', status: 'failed', errorCode: 'missing_video', mediaUrls: [] },
    ],
  });
});

test('duplicate input or output IDs cannot report batch success', async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ items: [completed('first'), completed('first')] }));
  vi.stubGlobal('fetch', fetch);
  await expect(retrieveTasks(['first','first'], 'fixture-key')).rejects.toThrow('unique');
  expect(fetch).not.toHaveBeenCalled();
  await expect(retrieveTasks(['first'], 'fixture-key')).rejects.toThrow('requested original tasks');
});
