/**
 * Core migration, shot-splitting, geometry, and live spec utilities for
 * moving Runway Unlimited / Explore Mode workflows to Luroa AI's flat-rate
 * dual-engine image + native-audio video studio.
 *
 * Pricing facts verified Dec 19, 2026 from:
 * - https://luroa.ai/pricing.md
 * - https://luroa.ai/vs/runway
 * - help.runwayml.com & runway.com/pricing
 */

export const LUROA_PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    monthlyUsd: 19.9,
    yearlyMonthlyUsd: 15.9,
    yearlyTotalUsd: 190.8,
    priorityMultiplier: 1,
    activeMonthly: 1,
    activeYearly: 2,
    queuedMonthly: 5,
    queuedYearly: 10,
    unlimitedEngines: ['GPT Image 2.6 (1K/2K/4K)', 'GPT Image 2.5 editing', 'MiniMax H3 (480p/768p, 4-15s native audio)'],
  },
  {
    id: 'creator',
    name: 'Creator',
    monthlyUsd: 39.0,
    yearlyMonthlyUsd: 29.0,
    yearlyTotalUsd: 348.0,
    priorityMultiplier: 2.5,
    activeMonthly: 2,
    activeYearly: 4,
    queuedMonthly: 20,
    queuedYearly: 40,
    unlimitedEngines: ['GPT Image 2.6 (1K/2K/4K)', 'GPT Image 2.5 editing', 'MiniMax H3 (480p/768p, 4-15s native audio)'],
  },
  {
    id: 'pro',
    name: 'Pro',
    monthlyUsd: 79.0,
    yearlyMonthlyUsd: 59.0,
    yearlyTotalUsd: 708.0,
    priorityMultiplier: 5,
    activeMonthly: 4,
    activeYearly: 8,
    queuedMonthly: 50,
    queuedYearly: 100,
    unlimitedEngines: ['GPT Image 2.6 (1K/2K/4K)', 'GPT Image 2.5 editing', 'MiniMax H3 (480p/768p, 4-15s native audio)'],
  },
  {
    id: 'studio',
    name: 'Studio',
    monthlyUsd: 149.0,
    yearlyMonthlyUsd: 119.0,
    yearlyTotalUsd: 1428.0,
    priorityMultiplier: 10,
    activeMonthly: 5,
    activeYearly: 10,
    queuedMonthly: 100,
    queuedYearly: 200,
    unlimitedEngines: ['GPT Image 2.6 (1K/2K/4K)', 'GPT Image 2.5 editing', 'MiniMax H3 (480p/768p, 4-15s native audio)'],
  },
];

export const RUNWAY_PLANS = {
  standard: {
    name: 'Runway Standard',
    monthlyUsd: 15,
    yearlyMonthlyUsd: 12,
    monthlyCredits: 625,
    gen45CreditsPerSec: 12,
    exploreMode: false,
  },
  max: {
    name: 'Runway Max',
    monthlyUsd: 95,
    yearlyMonthlyUsd: 76,
    monthlyCredits: 9500,
    gen45CreditsPerSec: 12,
    exploreMode: false,
    note: 'Runway retired Runway Unlimited for new sign-ups Jun 1, 2026 and began migrating legacy accounts to Max on Dec 1, 2026.',
  },
};

export const LANGUAGE_WPM = {
  en: 145,
  es: 155,
  pt: 150,
  de: 130,
  tr: 135,
  fr: 145,
  it: 150,
};

export const ASPECT_RATIOS = {
  '16:9': { w: 16, h: 9, label: 'Widescreen Cinema / YouTube' },
  '9:16': { w: 9, h: 16, label: 'Vertical Shorts / Reels / TikTok' },
  '1:1': { w: 1, h: 1, label: 'Square Feed / Album Art' },
  '4:3': { w: 4, h: 3, label: 'Classic Editorial / Slides' },
  '3:4': { w: 3, h: 4, label: 'Portrait Lookbook / Poster' },
  '21:9': { w: 21, h: 9, label: 'Anamorphic Ultrawide Banner' },
  '3:2': { w: 3, h: 2, label: '35mm Photography Landscape' },
  '2:3': { w: 2, h: 3, label: 'Editorial Portrait Print' },
};

const TIER_LONG_EDGE = {
  '1K': 1024,
  '2K': 2048,
  '4K': 4096,
};

function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Compare monthly/annual cost and capacity between Runway Standard/Max
 * (credit-metered after Explore Mode retirement) and Luroa AI's 4 unlimited plans.
 */
export function compareRunwayVsLuroa(input = {}) {
  const clipsPerMonth = Math.max(1, Number(input.clipsPerMonth ?? 60));
  const avgSeconds = Math.min(15, Math.max(4, Number(input.avgSeconds ?? 10)));
  const retakesPerClip = Math.max(1, Number(input.retakesPerClip ?? 3));
  const stillsPerMonth = Math.max(0, Number(input.stillsPerMonth ?? 120));
  const billing = input.billing === 'yearly' ? 'yearly' : 'monthly';
  const targetConcurrency = Math.max(1, Number(input.targetConcurrency ?? 2));

  const totalRenderedClips = clipsPerMonth * retakesPerClip;
  const totalRenderedSeconds = totalRenderedClips * avgSeconds;
  const runwayCreditsNeeded = totalRenderedSeconds * RUNWAY_PLANS.max.gen45CreditsPerSec;

  const runwayMaxUnit = billing === 'yearly' ? RUNWAY_PLANS.max.yearlyMonthlyUsd : RUNWAY_PLANS.max.monthlyUsd;
  const runwayStandardUnit = billing === 'yearly' ? RUNWAY_PLANS.standard.yearlyMonthlyUsd : RUNWAY_PLANS.standard.monthlyUsd;
  const runwayMaxMonthlyCapacitySec = Math.floor(RUNWAY_PLANS.max.monthlyCredits / RUNWAY_PLANS.max.gen45CreditsPerSec);
  const runwayMaxCoveragePct = round2((RUNWAY_PLANS.max.monthlyCredits / Math.max(1, runwayCreditsNeeded)) * 100);
  const runwayMaxSeatsNeeded = Math.max(1, Math.ceil(runwayCreditsNeeded / RUNWAY_PLANS.max.monthlyCredits));
  const runwayEffectiveMonthlyUsd = round2(runwayMaxSeatsNeeded * runwayMaxUnit);

  const recommended =
    LUROA_PLANS.find((p) => (billing === 'yearly' ? p.activeYearly : p.activeMonthly) >= targetConcurrency) ||
    LUROA_PLANS[LUROA_PLANS.length - 1];

  const luroaMonthlyUsd = billing === 'yearly' ? recommended.yearlyMonthlyUsd : recommended.monthlyUsd;
  const savingsVsSingleRunwayMaxMonthly = round2(runwayMaxUnit - luroaMonthlyUsd);
  const savingsVsScaledRunwayMaxMonthly = round2(runwayEffectiveMonthlyUsd - luroaMonthlyUsd);

  return {
    verifiedAt: '2026-12-19',
    billing,
    workload: {
      finalClipsPerMonth: clipsPerMonth,
      avgSecondsPerClip: avgSeconds,
      retakesPerClip,
      totalRenderedClips,
      totalRenderedSeconds,
      stillsPerMonth,
      targetConcurrency,
    },
    runway: {
      exploreModeStatus: 'retired',
      gen45CreditsPerSec: RUNWAY_PLANS.max.gen45CreditsPerSec,
      creditsRequiredForVideoOnly: runwayCreditsNeeded,
      standardMonthlyUsd: runwayStandardUnit,
      standardCapacitySeconds: Math.floor(RUNWAY_PLANS.standard.monthlyCredits / RUNWAY_PLANS.standard.gen45CreditsPerSec),
      maxMonthlyUsd: runwayMaxUnit,
      maxMonthlyCredits: RUNWAY_PLANS.max.monthlyCredits,
      maxCapacitySeconds: runwayMaxMonthlyCapacitySec,
      singleMaxCoveragePct: runwayMaxCoveragePct,
      maxPoolsNeeded: runwayMaxSeatsNeeded,
      estimatedRunwayMonthlyUsd: runwayEffectiveMonthlyUsd,
      nativeAudioInSinglePass: false,
    },
    luroa: {
      recommendedPlan: recommended.name,
      monthlyUsd: luroaMonthlyUsd,
      annualizedUsd: round2(luroaMonthlyUsd * 12),
      activeSlots: billing === 'yearly' ? recommended.activeYearly : recommended.activeMonthly,
      queuedSlots: billing === 'yearly' ? recommended.queuedYearly : recommended.queuedMonthly,
      priorityMultiplier: `${recommended.priorityMultiplier}x`,
      perClipCredits: 0,
      effectiveCostPerFinalClipUsd: round2(luroaMonthlyUsd / clipsPerMonth),
      effectiveCostPerRenderedTakeUsd: round2(luroaMonthlyUsd / totalRenderedClips),
      nativeAudioInSinglePass: true,
      unlimitedStillsIncluded: true,
    },
    savings: {
      monthlyVsSingleRunwayMaxUsd: savingsVsSingleRunwayMaxMonthly,
      annualVsSingleRunwayMaxUsd: round2(savingsVsSingleRunwayMaxMonthly * 12),
      monthlyVsScaledRunwayMaxUsd: savingsVsScaledRunwayMaxMonthly,
      annualVsScaledRunwayMaxUsd: round2(savingsVsScaledRunwayMaxMonthly * 12),
    },
    references: {
      comparison: 'https://luroa.ai/vs/runway',
      pricingMarkdown: 'https://luroa.ai/pricing.md',
    },
  };
}

/**
 * Strip SRT timestamps/indices if input is SRT, returning clean dialogue lines.
 */
export function parseDialogueLines(rawText) {
  const text = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!text) return [];
  const blocks = text.split(/\n{2,}/);
  const lines = [];
  for (const block of blocks) {
    const rawLines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const filtered = rawLines.filter((l, idx) => {
      if (idx === 0 && /^\d+$/.test(l)) return false;
      if (/^\d{2}:\d{2}:\d{2}[,.]\d{3}\s*-->\s*\d{2}:\d{2}:\d{2}[,.]\d{3}/.test(l)) return false;
      return true;
    });
    const joined = filtered.join(' ').replace(/<[^>]+>/g, '').trim();
    if (joined) lines.push(joined);
  }
  return lines;
}

function estimateSpeechSeconds(line, wpm) {
  const words = line.trim().split(/\s+/).filter(Boolean).length;
  const pauseBuffer = /[.!?…]$/.test(line.trim()) ? 0.65 : 0.35;
  return round2(Math.max(1.5, (words / wpm) * 60 + pauseBuffer));
}

/**
 * Partition a dialogue script or SRT transcript into MiniMax H3 4-15s native-audio shots
 * with quoted dialogue prompts and last-frame continuity markers.
 */
export function splitScriptToH3Shots(scriptText, options = {}) {
  const lang = String(options.language || 'en').toLowerCase();
  const wpm = LANGUAGE_WPM[lang] || LANGUAGE_WPM.en;
  const maxShotSeconds = Math.min(15, Math.max(4, Number(options.maxShotSeconds ?? 12)));
  const minShotSeconds = 4;
  const aspectRatio = ASPECT_RATIOS[options.aspectRatio] ? options.aspectRatio : '16:9';
  const ambience = String(options.ambience || 'subtle natural room tone and realistic foley').trim();

  const lines = parseDialogueLines(scriptText);
  if (lines.length === 0) {
    return {
      language: lang,
      wpm,
      aspectRatio,
      shotCount: 0,
      totalEstimatedSeconds: 0,
      shots: [],
    };
  }

  const shots = [];
  let currentLines = [];
  let currentSec = 0;

  const flush = () => {
    if (!currentLines.length) return;
    const idx = shots.length + 1;
    const clampedSec = Math.min(15, Math.max(minShotSeconds, Math.ceil(currentSec)));
    const quoted = currentLines.map((l) => `"${l.replace(/"/g, "'")}"`).join(' ');
    const continuity =
      idx === 1
        ? 'Lock opening frame as a GPT Image 2.6 studio still, then press Animate with Sound.'
        : 'Continue directly from the last frame of Shot ' + (idx - 1) + ' via https://luroa.ai/ai-video-extender.';
    shots.push({
      shotNumber: idx,
      durationSeconds: clampedSec,
      aspectRatio,
      continueFromLastFrame: idx > 1,
      dialogueLines: [...currentLines],
      continuityCue: continuity,
      h3Prompt: `[${aspectRatio}, ${clampedSec}s, MiniMax H3 native audio] Character delivers spoken line(s): ${quoted} Audio bed: ${ambience}. Natural lip sync, steady studio lighting.`,
    });
    currentLines = [];
    currentSec = 0;
  };

  for (const line of lines) {
    const dur = estimateSpeechSeconds(line, wpm);
    if (currentLines.length > 0 && currentSec + dur > maxShotSeconds) {
      flush();
    }
    currentLines.push(line);
    currentSec += dur;
  }
  flush();

  return {
    language: lang,
    wpm,
    aspectRatio,
    shotCount: shots.length,
    totalEstimatedSeconds: shots.reduce((acc, s) => acc + s.durationSeconds, 0),
    shots,
    references: {
      audioGuide: 'https://luroa.ai/ai-video-generator-with-audio',
      extender: 'https://luroa.ai/ai-video-extender',
      animateWithSound: 'https://luroa.ai/image-to-video-with-sound',
    },
  };
}

/**
 * Compute exact pixel dimensions, safe zones, and 300-DPI print sizes across
 * all 8 MiniMax H3 aspect ratios and GPT Image 2.6 1K/2K/4K resolution tiers.
 */
export function computeStudioGeometry(options = {}) {
  const ratioKey = ASPECT_RATIOS[options.ratio] ? options.ratio : '16:9';
  const tier = TIER_LONG_EDGE[String(options.tier || '4K').toUpperCase()] ? String(options.tier || '4K').toUpperCase() : '4K';
  const dpi = Math.max(72, Number(options.dpi ?? 300));
  const { w, h, label } = ASPECT_RATIOS[ratioKey];
  const longEdge = TIER_LONG_EDGE[tier];

  let pixelWidth;
  let pixelHeight;
  if (w >= h) {
    pixelWidth = longEdge;
    pixelHeight = Math.round((longEdge * h) / w / 2) * 2;
  } else {
    pixelHeight = longEdge;
    pixelWidth = Math.round((longEdge * w) / h / 2) * 2;
  }

  const titleSafeMarginX = Math.round(pixelWidth * 0.1);
  const titleSafeMarginY = Math.round(pixelHeight * 0.1);
  const actionSafeMarginX = Math.round(pixelWidth * 0.05);
  const actionSafeMarginY = Math.round(pixelHeight * 0.05);

  return {
    aspectRatio: ratioKey,
    useCase: label,
    stillTier: tier,
    stillPixels: {
      width: pixelWidth,
      height: pixelHeight,
      megapixels: round2((pixelWidth * pixelHeight) / 1_000_000),
    },
    printAtDpi: {
      dpi,
      widthInches: round2(pixelWidth / dpi),
      heightInches: round2(pixelHeight / dpi),
      widthMm: round2((pixelWidth / dpi) * 25.4),
      heightMm: round2((pixelHeight / dpi) * 25.4),
    },
    safeZones: {
      titleSafePx: {
        x: titleSafeMarginX,
        y: titleSafeMarginY,
        width: pixelWidth - titleSafeMarginX * 2,
        height: pixelHeight - titleSafeMarginY * 2,
      },
      actionSafePx: {
        x: actionSafeMarginX,
        y: actionSafeMarginY,
        width: pixelWidth - actionSafeMarginX * 2,
        height: pixelHeight - actionSafeMarginY * 2,
      },
    },
    videoHandoff: {
      engine: 'MiniMax H3',
      resolutions: ['480p', '768p'],
      durationRangeSeconds: [4, 15],
      workflow: 'One-click Animate with Sound directly from the locked GPT Image 2.6 still',
    },
  };
}

/**
 * Fetch and parse live public machine-readable specs from Luroa AI.
 */
export async function fetchLiveLuroaSpecs(fetchImpl = fetch) {
  const [pricingRes, openApiRes] = await Promise.all([
    fetchImpl('https://luroa.ai/pricing.md', { headers: { 'user-agent': 'luroa-runway-migration-mcp/1.0.0' } }),
    fetchImpl('https://luroa.ai/openapi.json', { headers: { 'user-agent': 'luroa-runway-migration-mcp/1.0.0' } }),
  ]);

  if (!pricingRes.ok) throw new Error(`Failed to fetch pricing.md: HTTP ${pricingRes.status}`);
  if (!openApiRes.ok) throw new Error(`Failed to fetch openapi.json: HTTP ${openApiRes.status}`);

  const pricingMd = await pricingRes.text();
  const openApi = await openApiRes.json();

  const planRows = [];
  for (const line of pricingMd.split('\n')) {
    if (!line.startsWith('|')) continue;
    const cols = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cols.length >= 6 && ['Starter', 'Creator', 'Pro', 'Studio'].includes(cols[0])) {
      planRows.push({
        plan: cols[0],
        monthly: cols[1],
        yearly: cols[2],
        unlimitedAccess: cols[3],
        prioritySpeed: cols[4],
        concurrencyQueue: cols[5],
      });
    }
  }

  return {
    sourceUrls: {
      pricingMd: 'https://luroa.ai/pricing.md',
      openApi: 'https://luroa.ai/openapi.json',
      llmsTxt: 'https://luroa.ai/llms.txt',
      runwayComparison: 'https://luroa.ai/vs/runway',
    },
    openApiTitle: openApi?.info?.title || 'Luroa Public Machine Discovery Specs',
    openApiVersion: openApi?.info?.version || '1.0.0',
    publicPaths: Object.keys(openApi?.paths || {}),
    livePlans: planRows,
  };
}
