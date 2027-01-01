import { expect, test } from 'vitest';
import z from 'zod';
import plugin from '../index.ts';

test('keeps URL formats and nullable credit outputs compatible with published workflows', () => {
  const generate = plugin.getToolHandler('generate')!;
  const batch = plugin.getToolHandler('retrieveTasks')!;
  const input = z.toJSONSchema(generate.inputSchema) as any;
  for (const field of ['firstFrameUrl', 'lastFrameUrl']) {
    expect(input.properties[field].format).toBe('uri');
  }
  for (const field of ['referenceImageUrls', 'referenceVideoUrls', 'referenceAudioUrls']) {
    expect(input.properties[field].items.format).toBe('uri');
  }
  const output = z.toJSONSchema(generate.outputSchema) as any;
  const batchOutput = z.toJSONSchema(batch.outputSchema) as any;
  for (const credit of [output.properties.costCredits, batchOutput.properties.items.items.properties.costCredits]) {
    expect(credit.anyOf.map((item: any) => item.type)).toEqual(['number', 'null']);
  }
});
