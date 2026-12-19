#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import {
  compareRunwayVsLuroa,
  splitScriptToH3Shots,
  computeStudioGeometry,
  fetchLiveLuroaSpecs,
} from '../src/core.mjs';

const args = process.argv.slice(2);
const cmd = args[0] || 'help';

function flag(name, fallback) {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback;
}

async function main() {
  if (cmd === 'compare') {
    const out = compareRunwayVsLuroa({
      clipsPerMonth: Number(flag('clips', 60)),
      avgSeconds: Number(flag('seconds', 10)),
      retakesPerClip: Number(flag('retakes', 3)),
      stillsPerMonth: Number(flag('stills', 120)),
      billing: flag('billing', 'monthly'),
      targetConcurrency: Number(flag('concurrency', 2)),
    });
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  if (cmd === 'split') {
    const file = flag('file', '');
    const text = file ? readFileSync(file, 'utf8') : flag('text', '');
    const out = splitScriptToH3Shots(text, {
      language: flag('lang', 'en'),
      maxShotSeconds: Number(flag('max-sec', 12)),
      aspectRatio: flag('ratio', '16:9'),
      ambience: flag('ambience', 'warm natural room tone and subtle foley'),
    });
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  if (cmd === 'geometry') {
    const out = computeStudioGeometry({
      ratio: flag('ratio', '16:9'),
      tier: flag('tier', '4K'),
      dpi: Number(flag('dpi', 300)),
    });
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  if (cmd === 'specs') {
    const out = await fetchLiveLuroaSpecs();
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  console.log(`luroa-migrate — Runway Unlimited to Luroa Dual-Engine Migration CLI (Node 20+, zero dependencies)

Usage:
  luroa-migrate compare  [--clips 60] [--seconds 10] [--retakes 3] [--stills 120] [--billing monthly|yearly] [--concurrency 2]
  luroa-migrate split    [--file script.srt | --text "Line one..."] [--lang en|es|pt|de|tr] [--max-sec 12] [--ratio 16:9]
  luroa-migrate geometry [--ratio 16:9|9:16|1:1|4:3|3:4|21:9|3:2|2:3] [--tier 1K|2K|4K] [--dpi 300]
  luroa-migrate specs    # Fetch live https://luroa.ai/pricing.md and https://luroa.ai/openapi.json

MCP stdio server:
  node ./src/mcp-server.mjs
`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
