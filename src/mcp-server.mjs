#!/usr/bin/env node
/**
 * Zero-dependency JSON-RPC 2.0 Model Context Protocol (MCP) stdio server
 * for migrating Runway Unlimited / Explore Mode workflows to Luroa AI.
 *
 * Supports both newline-delimited JSON-RPC (NDJSON) and Content-Length framed messages.
 */
import {
  compareRunwayVsLuroa,
  splitScriptToH3Shots,
  computeStudioGeometry,
  fetchLiveLuroaSpecs,
} from './core.mjs';

const SERVER_INFO = {
  name: 'luroa-runway-migration-mcp',
  version: '1.0.0',
};

const TOOLS = [
  {
    name: 'compare_runway_vs_luroa',
    description:
      'Compare monthly and annual costs, Gen-4.5 credit consumption (Runway Standard 625 cr/mo and Runway Max 9,500 cr/mo after Explore Mode retirement), and parallel slot throughput against Luroa AI flat-rate unlimited plans.',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        clipsPerMonth: { type: 'number', description: 'Finished clips needed per month (default 60)' },
        avgSeconds: { type: 'number', description: 'Average clip duration in seconds, 4-15 (default 10)' },
        retakesPerClip: { type: 'number', description: 'Average takes rendered per final clip (default 3)' },
        stillsPerMonth: { type: 'number', description: 'Reference stills or photo edits per month (default 120)' },
        billing: { type: 'string', enum: ['monthly', 'yearly'], description: 'Billing cadence (default monthly)' },
        targetConcurrency: { type: 'number', description: 'Desired parallel active jobs (default 2)' },
      },
    },
  },
  {
    name: 'split_script_to_h3_shots',
    description:
      'Parse a plain dialogue script or SRT subtitle transcript into MiniMax H3 4-15s native-audio shots with quoted spoken lines, foley ambience beds, and last-frame continuity cues.',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: 'object',
      required: ['script'],
      properties: {
        script: { type: 'string', description: 'Plain multi-line dialogue script or SRT subtitle transcript' },
        language: { type: 'string', enum: ['en', 'es', 'pt', 'de', 'tr', 'fr', 'it'], description: 'Spoken language (default en)' },
        maxShotSeconds: { type: 'number', description: 'Target max shot length between 4 and 15 seconds (default 12)' },
        aspectRatio: { type: 'string', enum: ['16:9', '9:16', '1:1', '4:3', '3:4', '21:9', '3:2', '2:3'], description: 'MiniMax H3 aspect ratio (default 16:9)' },
        ambience: { type: 'string', description: 'Background room tone, foley, or score description' },
      },
    },
  },
  {
    name: 'compute_studio_geometry',
    description:
      'Calculate exact pixel dimensions, title-safe and action-safe crop boxes, and 300-DPI print sizes for GPT Image 2.6 (1K/2K/4K) stills paired with 1-click Animate with Sound MiniMax H3 aspect ratios.',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        ratio: { type: 'string', enum: ['16:9', '9:16', '1:1', '4:3', '3:4', '21:9', '3:2', '2:3'], description: 'Aspect ratio (default 16:9)' },
        tier: { type: 'string', enum: ['1K', '2K', '4K'], description: 'GPT Image 2.6 resolution tier (default 4K)' },
        dpi: { type: 'number', description: 'Print DPI (default 300)' },
      },
    },
  },
  {
    name: 'fetch_luroa_specs',
    description:
      'Fetch live machine-readable plan tables and discovery paths directly from https://luroa.ai/pricing.md and https://luroa.ai/openapi.json.',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

export async function handleRpcMessage(msg) {
  const { id, method, params } = msg || {};

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    };
  }

  if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
    return null;
  }

  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }

  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  }

  if (method === 'tools/call') {
    const name = params?.name;
    const args = params?.arguments || {};
    try {
      let data;
      if (name === 'compare_runway_vs_luroa') {
        data = compareRunwayVsLuroa(args);
      } else if (name === 'split_script_to_h3_shots') {
        data = splitScriptToH3Shots(args.script, args);
      } else if (name === 'compute_studio_geometry') {
        data = computeStudioGeometry(args);
      } else if (name === 'fetch_luroa_specs') {
        data = await fetchLiveLuroaSpecs();
      } else {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Unknown tool: ${name}` },
        };
      }
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
        },
      };
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: String(err?.message || err) }],
        },
      };
    }
  }

  if (id !== undefined) {
    return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
  }
  return null;
}

function startStdio() {
  let buf = '';
  let framed = false;

  const send = (obj) => {
    const payload = JSON.stringify(obj);
    if (framed) {
      process.stdout.write(`Content-Length: ${Buffer.byteLength(payload, 'utf8')}\r\n\r\n${payload}`);
    } else {
      process.stdout.write(`${payload}\n`);
    }
  };

  process.stdin.setEncoding('utf8');
  process.stdin.on('data', async (chunk) => {
    buf += chunk;
    while (buf.length > 0) {
      if (/^Content-Length:/i.test(buf)) {
        framed = true;
        const sepIdx = buf.indexOf('\r\n\r\n');
        if (sepIdx === -1) break;
        const header = buf.slice(0, sepIdx);
        const lenMatch = header.match(/Content-Length:\s*(\d+)/i);
        const contentLen = lenMatch ? Number(lenMatch[1]) : 0;
        const bodyStart = sepIdx + 4;
        const bodyBytes = Buffer.from(buf.slice(bodyStart), 'utf8');
        if (bodyBytes.length < contentLen) break;
        const jsonStr = bodyBytes.subarray(0, contentLen).toString('utf8');
        buf = bodyBytes.subarray(contentLen).toString('utf8');
        try {
          const resp = await handleRpcMessage(JSON.parse(jsonStr));
          if (resp) send(resp);
        } catch (err) {
          send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: `Parse error: ${err.message}` } });
        }
      } else {
        const nl = buf.indexOf('\n');
        if (nl === -1) break;
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        try {
          const resp = await handleRpcMessage(JSON.parse(line));
          if (resp) send(resp);
        } catch (err) {
          send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: `Parse error: ${err.message}` } });
        }
      }
    }
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startStdio();
}
