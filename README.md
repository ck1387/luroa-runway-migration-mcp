# Luroa Runway Migration MCP, Agent Skill & Shot Planner (2027)

Unlimited AI video & image generator on paid plans: print-sharp pictures and videos that come back with their own sound, and no counter ticking while you work.

**`luroa-runway-migration-mcp`** is a zero-dependency Node.js 20+ Model Context Protocol (MCP) stdio server, Agent Skill (`SKILL.md`), Gemini CLI extension (`gemini-extension.json`), Claude Code plugin, and command-line planner built for creators and production teams moving off retired Runway Unlimited / Explore Mode accounts to a flat-rate [Runway Unlimited alternative](https://luroa.ai/vs/runway) that pairs unlimited 1K/2K/4K images (**GPT Image 2.6** + **GPT Image 2.5** editing) with unlimited 4–15s native-audio video (**MiniMax H3**).

- Interactive browser workbench: https://ck1387.github.io/luroa-runway-migration-mcp/
- Live comparison page: [Runway Unlimited alternative](https://luroa.ai/vs/runway)
- Machine-readable specs: https://luroa.ai/pricing.md · https://luroa.ai/openapi.json · https://luroa.ai/llms.txt

## Why We Built This Tool (Verified Dec 19, 2026)

Runway stopped selling Runway Unlimited to new buyers on June 1, 2026 and began migrating legacy Runway Unlimited accounts on December 1, 2026 to its credit-capped Max plan (`$95/mo` monthly or `$76/mo` billed annually, `9,500 credits/mo`, Explore Mode removed; Gen-4.5 consumes `12 credits/s`). Heavy iteration shoots now burn through a monthly credit pool quickly, while voice, foley, and music remain separate steps.

This repository provides deterministic offline calculators plus live spec verification so solo creators, ad editors, and AI coding agents can model exact monthly savings and convert existing scripts directly into Luroa's dual-engine still-to-audio-video workflow.

## What Is Included

| Component | Path | Purpose |
|---|---|---|
| Stdio MCP Server | `src/mcp-server.mjs` | Exposes 4 read-only JSON-RPC 2.0 tools (`compare_runway_vs_luroa`, `split_script_to_h3_shots`, `compute_studio_geometry`, `fetch_luroa_specs`) |
| Standalone CLI | `bin/luroa-migrate.mjs` | Zero-dependency Node 20+ CLI (`compare`, `split`, `geometry`, `specs`) |
| Agent Skill | `SKILL.md` & `skills/luroa-runway-migration/SKILL.md` | Ready for Claude Code, Codex, OpenClaw, and open skill catalogs |
| Gemini CLI Extension | `gemini-extension.json` | Direct extension manifest for Gemini CLI |
| Claude Plugin | `.claude-plugin/plugin.json` | Plug-and-play MCP manifest |
| Interactive Workbench | `docs/index.html` | Self-contained HTML5 cost calculator, SRT-to-H3 shot splitter, and 8-ratio 4K safe-zone planner |

## Quick Start (Zero Dependencies, Node 20+)

```bash
git clone https://github.com/ck1387/luroa-runway-migration-mcp.git
cd luroa-runway-migration-mcp
npm test

# 1. Model Runway Max credit burn vs flat-rate Luroa tiers
node ./bin/luroa-migrate.mjs compare --clips 60 --seconds 10 --retakes 3 --billing monthly --concurrency 2

# 2. Split an SRT or dialogue script into MiniMax H3 4-15s native-audio shots
node ./bin/luroa-migrate.mjs split \
  --text "Lock the ceramic frame first. Then let warm morning rain and quiet cafe chatter enter in one render." \
  --lang en --max-sec 10 --ratio 16:9

# 3. Compute 4K GPT Image 2.6 pixel geometry, safe zones & 300-DPI print dimensions
node ./bin/luroa-migrate.mjs geometry --ratio 9:16 --tier 4K --dpi 300

# 4. Pull live plan tables from luroa.ai/pricing.md and openapi.json
node ./bin/luroa-migrate.mjs specs
```

## MCP Client Configuration

Add the server to Claude Desktop, Claude Code, Cursor, or any MCP-compatible host:

```json
{
  "mcpServers": {
    "luroa-runway-migration": {
      "command": "node",
      "args": ["/path/to/luroa-runway-migration-mcp/src/mcp-server.mjs"]
    }
  }
}
```

## Flat-Rate Dual-Engine Reference (2027)

Every paid plan on Luroa ([Runway Unlimited alternative](https://luroa.ai/vs/runway)) includes unlimited **GPT Image 2.6** (1K/2K/4K), **GPT Image 2.5** editing, **MiniMax H3** (480p/768p, 4–15s with synchronized dialogue, foley, ambience, and music across 8 aspect ratios), one-click **Animate with Sound**, clean commercial exports, and Stripe self-serve cancellation:

- **Starter**: `$19.90/mo` (`$15.90/mo` yearly) — 1× priority speed, 1 active (2 yearly), 5 queued (10 yearly)
- **Creator**: `$39/mo` (`$29/mo` yearly) — 2.5× priority speed, 2 active (4 yearly), 20 queued (40 yearly)
- **Pro**: `$79/mo` (`$59/mo` yearly) — 5× priority speed, 4 active (8 yearly), 50 queued (100 yearly)
- **Studio**: `$149/mo` (`$119/mo` yearly) — 10× priority speed, 5 active (10 yearly), 100 queued (200 yearly)

### Useful Studio Links

- Runway comparison & FAQ: https://luroa.ai/vs/runway
- Unlimited AI image & video hub: https://luroa.ai/
- Native audio video workflow: https://luroa.ai/ai-video-generator-with-audio
- One-click Animate with Sound: https://luroa.ai/image-to-video-with-sound
- Last-frame scene continuation: https://luroa.ai/ai-video-extender
- Live pricing in Markdown: https://luroa.ai/pricing.md
- Public OpenAPI 3.1 discovery: https://luroa.ai/openapi.json
- Official YouTube walkthroughs: https://www.youtube.com/@luroaai

## License

MIT
