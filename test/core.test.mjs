import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareRunwayVsLuroa,
  splitScriptToH3Shots,
  computeStudioGeometry,
  parseDialogueLines,
} from '../src/core.mjs';
import { handleRpcMessage } from '../src/mcp-server.mjs';

test('compareRunwayVsLuroa calculates Runway Max credit exhaustion vs flat-rate Luroa savings', () => {
  const res = compareRunwayVsLuroa({
    clipsPerMonth: 60,
    avgSeconds: 10,
    retakesPerClip: 3,
    billing: 'monthly',
    targetConcurrency: 2,
  });
  assert.equal(res.runway.creditsRequiredForVideoOnly, 21600);
  assert.equal(res.runway.maxPoolsNeeded, 3);
  assert.equal(res.luroa.recommendedPlan, 'Creator');
  assert.equal(res.luroa.monthlyUsd, 39);
  assert.equal(res.luroa.perClipCredits, 0);
  assert.ok(res.savings.monthlyVsSingleRunwayMaxUsd > 50);
  assert.ok(res.savings.monthlyVsScaledRunwayMaxUsd > 200);
});

test('parseDialogueLines strips SRT indices and timestamps cleanly', () => {
  const srt = `1\n00:00:00,000 --> 00:00:04,000\nWelcome back to the studio.\n\n2\n00:00:04,500 --> 00:00:09,000\nLet us animate this 4K frame with native sound.`;
  const lines = parseDialogueLines(srt);
  assert.deepEqual(lines, [
    'Welcome back to the studio.',
    'Let us animate this 4K frame with native sound.',
  ]);
});

test('splitScriptToH3Shots partitions long transcripts into 4-15s shots with continuity flags', () => {
  const longScript = [
    'Every frame starts as a clean 4K still locked inside the studio.',
    'We adjust lighting and wardrobe before spending a single second on motion.',
    'Once the composition settles, one click on Animate with Sound renders dialogue and room tone together.',
    'If the scene runs longer than fifteen seconds, we continue straight from the final frame.',
    'No separate dubbing app, no monthly credit meter pausing mid-shoot.',
  ].join('\n\n');
  const plan = splitScriptToH3Shots(longScript, { language: 'en', maxShotSeconds: 9, aspectRatio: '9:16' });
  assert.ok(plan.shotCount >= 2);
  assert.equal(plan.shots[0].continueFromLastFrame, false);
  assert.equal(plan.shots[1].continueFromLastFrame, true);
  assert.ok(plan.shots.every((s) => s.durationSeconds >= 4 && s.durationSeconds <= 15));
});

test('computeStudioGeometry computes 4K 16:9 pixels, safe zones, and 300 DPI print size', () => {
  const geo = computeStudioGeometry({ ratio: '16:9', tier: '4K', dpi: 300 });
  assert.equal(geo.stillPixels.width, 4096);
  assert.equal(geo.stillPixels.height, 2304);
  assert.ok(geo.printAtDpi.widthInches > 13.5);
  assert.equal(geo.safeZones.titleSafePx.width, 4096 - 820);
});

test('MCP JSON-RPC server lists 4 tools and executes compare_runway_vs_luroa', async () => {
  const init = await handleRpcMessage({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } });
  assert.equal(init.result.serverInfo.name, 'luroa-runway-migration-mcp');

  const list = await handleRpcMessage({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.equal(list.result.tools.length, 4);

  const call = await handleRpcMessage({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: { name: 'compare_runway_vs_luroa', arguments: { clipsPerMonth: 40, avgSeconds: 8, retakesPerClip: 2 } },
  });
  const parsed = JSON.parse(call.result.content[0].text);
  assert.equal(parsed.luroa.perClipCredits, 0);
  assert.equal(parsed.references.comparison, 'https://luroa.ai/vs/runway');
});
