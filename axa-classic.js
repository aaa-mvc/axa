#!/usr/bin/env node
// axa.js — AXA Daily Engine v0.1
// ArXiv → Capability Delta + Engineering Gap → Startup Insights
// Zero npm dependencies. Requires Node.js 18+ (built-in fetch).
//
// Usage:
//   node axa.js              # full pipeline
//   node axa.js --dry-run    # fetch + L1 filter only, no LLM calls
//   node axa.js --use-cache  # use cached arXiv data
//   node axa.js --force-overwrite  # regenerate all paper files (overwrites user edits)
//   node axa.js --date 2026-06-08  # specify date

const fs = require('fs');
const path = require('path');
// Helper: direct fs calls to avoid any scope/shadowing issues
const fsw = {
  read: (p, e) => require('fs').readFileSync(p, e),
  write: (p, d, e) => require('fs').writeFileSync(p, d, e),
  mkdir: (p, o) => require('fs').mkdirSync(p, o),
  exists: (p) => require('fs').existsSync(p),
};

// ============================================================
// CONFIGURATION
// ============================================================

const CONFIG = {
  // Output
  // All output goes into project root (same folder as axa.js)
  outputDir: __dirname,

  // arXiv
  arxivBase: 'http://export.arxiv.org/api/query',
  arxivCategories: ['cs.AI', 'cs.LG', 'cs.CV', 'cs.CL', 'cs.RO', 'cs.SE'],
  arxivMaxResults: 300,

  // LLM (DeepSeek as default, OpenAI-compatible)
  llm: {
    provider: 'deepseek',
    endpoint: 'https://api.deepseek.com/v1/chat/completions',
    model: 'deepseek-chat',
    temperature: 0.3,
    maxTokens: 16000,   // increased from 8000 — 30 paper objects need more room
  },

  // Costs estimate (DeepSeek pricing)
  costPer1KInput: 0.001,   // ¥
  costPer1KOutput: 0.002,  // ¥

  // Prompt files
  promptDir: path.join(__dirname, 'prompts'),
};

// ============================================================
// UTILITIES
// ============================================================

function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function timestampLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}`;
}

function loadPrompt(filename) {
  return fs.readFileSync(path.join(CONFIG.promptDir, filename), 'utf-8');
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function log(level, msg) {
  const ts = timestampLocal();
  const prefix = { info: '📘', ok: '✅', warn: '⚠️', err: '❌', llm: '🤖', cost: '💰' };
  console.log(`${prefix[level] || '•'} [${ts}] ${msg}`);
}

// ============================================================
// ARXIV FETCH
// ============================================================

async function fetchArxiv(dateStr) {
  // arXiv announces new papers at 8pm ET. For a given date, we query papers
  // submitted on that date in the specified categories.
  // Using search_query with cat: and submittedDate

  const catQuery = CONFIG.arxivCategories.map(c => `cat:${c}`).join('+OR+');

  // Build date range: papers announced on dateStr
  // arXiv API uses YYYYMMDD format for dates
  const d = dateStr.replace(/-/g, '');
  const url = `${CONFIG.arxivBase}?search_query=${catQuery}&sortBy=submittedDate&sortOrder=descending&max_results=${CONFIG.arxivMaxResults}&start=0`;

  log('info', `Fetching arXiv: ${CONFIG.arxivCategories.join(', ')}`);

  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`arXiv API returned ${resp.status}`);

  const xml = await resp.text();

  // Parse arXiv ATOM XML response
  const papers = parseArxivXML(xml);
  log('ok', `Fetched ${papers.length} papers from arXiv`);

  // arXiv announces Mon-Fri at 8pm ET (= Tue-Sat 8am Beijing).
  // Weekends: no new announcements. We use the most recent complete batch.
  // Group papers by published date and use the most recent date's batch.
  const byDate = {};
  for (const p of papers) {
    const d = p.published.substring(0, 10);
    if (!byDate[d]) byDate[d] = [];
    byDate[d].push(p);
  }

  const dates = Object.keys(byDate).sort().reverse();
  if (dates.length === 0) {
    log('err', 'No dates found in arXiv response');
    return [];
  }

  const mostRecentDate = dates[0];
  const batchPapers = byDate[mostRecentDate];

  log('ok', `Most recent arXiv batch: ${mostRecentDate} (${batchPapers.length} papers)`);
  if (dates.length > 1) {
    log('info', `Available dates: ${dates.slice(0, 5).join(', ')}`);
  }

  // If we asked for a specific date and it's not the most recent, note it
  if (dateStr !== mostRecentDate) {
    log('warn', `Requested ${dateStr} but most recent batch is ${mostRecentDate} (arXiv may not announce on weekends)`);
  }

  return batchPapers;
}

function parseArxivXML(xml) {
  const papers = [];

  // Simple state-machine parser for arXiv ATOM XML
  // Avoids XML parser dependency — arXiv format is consistent enough
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let match;

  while ((match = entryRegex.exec(xml)) !== null) {
    const entry = match[1];

    const id = extractTag(entry, 'id');
    // Extract arxiv ID from URL: http://arxiv.org/abs/2606.06877
    const arxivId = id ? id.split('/abs/').pop() : '';

    const title = cleanText(extractTag(entry, 'title'));
    const summary = cleanText(extractTag(entry, 'summary'));
    const published = extractTag(entry, 'published'); // e.g. 2026-06-08T17:00:00Z
    const updated = extractTag(entry, 'updated');

    // Categories
    const catMatches = entry.match(/<category term="([^"]+)"/g);
    const categories = catMatches ? catMatches.map(c => c.match(/term="([^"]+)"/)[1]) : [];
    const primaryCategory = categories.length > 0 ? categories[0] : '';

    // Authors
    const authorMatches = entry.match(/<name>([^<]+)<\/name>/g);
    const authors = authorMatches ? authorMatches.map(a => a.replace(/<\/?name>/g, '')) : [];
    const authorCount = authors.length;
    const authorsSummary = authors.slice(0, 3).join(', ') + (authorCount > 3 ? ` et al. (${authorCount} total)` : '');

    // Links
    const linkMatch = entry.match(/<link title="pdf" href="([^"]+)"/);
    const pdfUrl = linkMatch ? linkMatch[1] : '';

    // Commentary / affiliation — arXiv doesn't always provide, approximate from author names
    // For now, we use simple heuristics

    papers.push({
      arxiv_id: arxivId,
      title,
      summary,
      published,
      updated,
      primary_category: primaryCategory,
      categories,
      authors,
      author_count: authorCount,
      authors_summary: authorsSummary,
      pdf_url: pdfUrl,
      url: id || `https://arxiv.org/abs/${arxivId}`,
    });
  }

  return papers;
}

function extractTag(str, tag) {
  const m = str.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return m ? m[1].trim() : '';
}

function cleanText(str) {
  return str
    .replace(/\s+/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

// ============================================================
// L1 HARD FILTER (Code-level, Boolean, No LLM)
// ============================================================

function l1HardFilter(papers) {
  // AXA L1: POSITIVE SIGNAL SCORING (not rejection-based)
  // Each paper needs ≥2 AXA-relevant signals to pass.
  // We don't care if a paper is "good" — we care if it signals an AI capability change.
  //
  // Target: cut ~70% → keep ~30% (~50 papers from 160)

  log('info', `L1 Hard Filter (signal scoring): ${papers.length} papers → ...`);

  const rejected = [];
  const kept = [];

  for (const p of papers) {
    const title = p.title.toLowerCase();
    const summary = p.summary.toLowerCase();
    const fullText = title + ' ' + summary;
    let score = 0;
    const flags = [];

    // ============================================
    // SIGNAL DETECTORS (each adds +1 to score)
    // ============================================

    // S1: CAPABILITY CHANGE — title/summary suggests AI can do something new
    if (/(?:can\s+(?:LLMs?|agents?|models?|VLMs?)\s+|why\s+can.?t|cannot\s+yet|fails?\s+to\b|towards?\s+(?:reliable|robust|safe|trustworthy|general|unified)|enabling|unlocking|enables?\s+(?:new|novel|unprecedented))/i.test(fullText)) {
      score++;
      flags.push('S1:capability_change');
    }

    // S2: AGENT / ACTION / ROBOT — papers about AI doing things in the world
    if (/(?:agent|multi.agent|tool.use|function.call|autonomous|robot|embodied|real.world|interactive|planning\s+and\s+execut|workflow|orchestrat|action|manipulat)/i.test(fullText)) {
      score++;
      flags.push('S2:agent_action');
    }

    // S3: NEW STRUCTURE — framework, system, benchmark, platform
    if (/(?:framework|system|benchmark|pipeline|platform|environment|infrastructure|sandbox|arena|simulator)/i.test(title)) {
      score++;
      flags.push('S3:new_structure');
    }

    // S4: OPEN ASSETS — code, dataset, benchmark explicitly released
    if (/(?:open.source|publicly\s+available|release|github|code\s+is\s+available|dataset\s+is\s+available|we\s+(?:release|open|introduce))/i.test(summary)) {
      score++;
      flags.push('S4:open_assets');
    }

    // S5: REAL-WORLD DOMAIN — healthcare, legal, finance, education, science
    if (/(?:healthcare|medical|clinical|hospital|patient|diagnos|legal|law|court|contract|financ|trading|education|teaching|scientific|chemistry|biology|physics|manufactur|supply.chain)/i.test(fullText)) {
      score++;
      flags.push('S5:real_world_domain');
    }

    // S6: REASONING / MEMORY / PERCEPTION — core cognitive capability
    if (/(?:reasoning|logical|deduction|induction|abduction|causal|planning|memory|retrieval|RAG|long.context|perception|multimodal|vision.language|audio.language|video.understanding)/i.test(fullText)) {
      score++;
      flags.push('S6:cognitive_capability');
    }

    // S7: SAFETY / ALIGNMENT / RELIABILITY — critical bottleneck areas
    if (/(?:safety|alignment|hallucination|factual|truthful|reliability|robustness|adversarial|jailbreak|red.team|security|privacy)/i.test(fullText)) {
      score++;
      flags.push('S7:safety_reliability');
    }

    // ============================================
    // NEGATIVE SIGNALS (each subtracts -1 from score)
    // ============================================

    // N1: Pure performance optimization (+X% numbers, no capability signal)
    if (/(?:outperforms?|surpasses?|achieves?\s+(?:a\s+)?(?:new\s+)?SOTA|state.of.the.art|superior\s+performance)/i.test(fullText.substring(0, 500))
        && !/(?:enabl|unlock|new\s+capability|first\s+to|novel\s+approach|paradigm)/i.test(fullText)) {
      score--;
    }

    // N2: Pure theory with no application horizon
    const hasApp = /(?:experiment|evaluat|benchmark|dataset|implement|system|deploy|application|real.world|user|clinical)/i.test(summary);
    if (!hasApp && p.summary.length > 300) {
      // Has content but no application — likely theoretical
      score--;
    }

    // N3: Survey / review (summarizes past work, no new capability)
    if (/^(?:a\s+)?(?:survey|review|comprehensive\s+(?:study|analysis|review)|systematic\s+(?:review|survey))/i.test(title)) {
      score--;
    }

    // N4: Very narrow domain optimization without broader AI implications
    if (/(?:scheduling|placement|allocation|caching|compression|quantization|pruning|distillation)/i.test(title)
        && score < 3) { // only penalize if not already highly scored
      score--;
    }

    // ============================================
    // PASS THRESHOLD: score >= 3 signals net
    // Higher bar = fewer papers = more signal density
    // ============================================

    if (score >= 3) {
      p.signal_flags = flags;
      kept.push(p);
    } else {
      p.reject_reason = `Score ${score}/7 (<2) — ${flags.join(', ') || 'no signals'}`;
      rejected.push(p);
    }
  }

  const pct = ((kept.length / papers.length) * 100).toFixed(0);
  log('ok', `L1 Pass: ${kept.length} kept (${pct}%), ${rejected.length} rejected`);
  return { kept, rejected };
}

// ============================================================
// LLM CALL
// ============================================================

function loadApiKey() {
  // Priority: env var > config.json > error
  if (process.env.DEEPSEEK_API_KEY) {
    return process.env.DEEPSEEK_API_KEY;
  }
  const configPath = path.join(CONFIG.outputDir, 'config.json');
  if (fs.existsSync(configPath)) {
    try {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      if (config.deepseek_api_key) {
        return config.deepseek_api_key;
      }
    } catch (e) { /* corrupt config — fall through */ }
  }
  return null;
}

async function callLLM(systemPrompt, userContent) {
  const apiKey = loadApiKey();
  if (!apiKey) {
    throw new Error(
      'DeepSeek API Key not found.\n' +
      '  Set once:  node axa.js --set-key sk-your-key\n' +
      '  Or per-run: $env:DEEPSEEK_API_KEY="sk-..."'
    );
  }

  const body = {
    model: CONFIG.llm.model,
    temperature: CONFIG.llm.temperature,
    max_tokens: CONFIG.llm.maxTokens,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
  };

  const response = await fetch(CONFIG.llm.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`LLM API error ${response.status}: ${errText.substring(0, 200)}`);
  }

  const data = await response.json();

  // Track costs
  const inputTokens = data.usage?.prompt_tokens || 0;
  const outputTokens = data.usage?.completion_tokens || 0;
  const cost = (inputTokens / 1000) * CONFIG.costPer1KInput + (outputTokens / 1000) * CONFIG.costPer1KOutput;

  return {
    content: data.choices[0].message.content,
    inputTokens,
    outputTokens,
    cost,
  };
}

// ============================================================
// JSON EXTRACTION FROM LLM OUTPUT
// ============================================================

function extractJSON(text) {
  // Try direct parse first
  try {
    return JSON.parse(text);
  } catch (e1) {
    // Try extracting from markdown code block
    const codeMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (codeMatch) {
      try {
        return JSON.parse(codeMatch[1]);
      } catch (e2) {
        // continue
      }
    }
    // Try finding JSON array/object boundaries (relaxed — allows incomplete)
    // First try: full JSON match
    const fullMatch = text.match(/[\[\{][\s\S]*[\]\}]/);
    if (fullMatch) {
      try {
        return JSON.parse(fullMatch[0]);
      } catch (e3) {
        // Maybe truncated — try to salvage by finding last complete object
        const salvaged = salvageTruncatedJSON(fullMatch[0]);
        if (salvaged) return salvaged;
      }
    }

    // Last resort: try to find any valid JSON array
    const arrayStart = text.indexOf('[');
    if (arrayStart >= 0) {
      const salvaged = salvageTruncatedJSON(text.substring(arrayStart));
      if (salvaged) return salvaged;
    }

    log('warn', 'Could not extract JSON from LLM output');
    return null;
  }
}

function salvageTruncatedJSON(text) {
  // For truncated JSON arrays: find the last complete object (closing brace)
  // and close the array there.
  const lastComplete = text.lastIndexOf('}');
  if (lastComplete < 0) return null;

  // Find the start of this object (matching opening brace)
  let depth = 0;
  let objStart = -1;
  for (let i = lastComplete; i >= 0; i--) {
    if (text[i] === '}') depth++;
    else if (text[i] === '{') {
      depth--;
      if (depth === 0) { objStart = i; break; }
    }
  }

  if (objStart < 0) return null;

  // Build a valid JSON array with all complete objects
  let salvaged = text.substring(0, lastComplete + 1);
  // Find where the array actually starts
  const arrStart = salvaged.indexOf('[');
  if (arrStart < 0) return null;

  salvaged = salvaged.substring(arrStart);
  // Close the array
  salvaged += ']';

  try {
    const result = JSON.parse(salvaged);
    if (Array.isArray(result) && result.length > 0) {
      log('ok', `Salvaged ${result.length} paper objects from truncated JSON`);
      return result;
    }
  } catch (e) {
    // failed
  }
  return null;
}

// ============================================================
// CORE PIPELINE
// ============================================================

async function runPipeline(dateStr, options = {}) {
  const { dryRun = false } = options;

  log('info', `🚀 AXA Pipeline starting for ${dateStr}`);
  console.log('═'.repeat(60));

  let totalCost = 0;

  // --- STEP 1: FETCH ---
  let papers;

  if (options.useCache && fs.existsSync(path.join(CONFIG.outputDir, 'cache', `${dateStr}.json`))) {
    papers = JSON.parse(fs.readFileSync(path.join(CONFIG.outputDir, 'cache', `${dateStr}.json`), 'utf-8'));
    log('ok', `Loaded ${papers.length} papers from cache`);
  } else {
    papers = await fetchArxiv(dateStr);
    // Cache
    ensureDir(path.join(CONFIG.outputDir, 'cache'));
    fs.writeFileSync(path.join(CONFIG.outputDir, 'cache', `${dateStr}.json`), JSON.stringify(papers, null, 2));
  }

  if (papers.length === 0) {
    log('err', 'No papers found. Aborting.');
    return;
  }

  // --- STEP 2: L1 HARD FILTER ---
  const { kept, rejected } = l1HardFilter(papers);

  if (dryRun) {
    log('info', '--dry-run mode: stopping after L1 filter');
    log('info', `Would send ${kept.length} papers to LLM for L2/L3 filtering`);
    console.log('\n--- L1 SURVIVORS ---');
    kept.slice(0, 20).forEach((p, i) => {
      console.log(`  ${i+1}. [${p.arxiv_id}] ${p.title.substring(0, 100)}`);
      console.log(`     Flags: ${(p.signal_flags||[]).join(', ') || 'none'}`);
    });
    if (kept.length > 20) console.log(`  ... and ${kept.length - 20} more`);

    console.log('\n--- RECENTLY REJECTED (first 5) ---');
    rejected.slice(0, 5).forEach(p => {
      console.log(`  ✗ [${p.arxiv_id}] ${p.title.substring(0, 100)}`);
      console.log(`     Reason: ${p.reject_reason}`);
    });
    return;
  }

  // --- STEP 3: L2/L3 VIA LLM (BATCHED) ---
  // Split into batches of BATCH_SIZE to avoid overwhelming single LLM call
  const BATCH_SIZE = 15;
  const batches = [];
  for (let i = 0; i < kept.length; i += BATCH_SIZE) {
    batches.push(kept.slice(i, i + BATCH_SIZE));
  }

  log('info', `Processing ${kept.length} papers in ${batches.length} batch(es) of ~${BATCH_SIZE}`);

  const allPaperObjects = [];
  const scorerPrompt = loadPrompt('paper-scorer.md');

  for (let bi = 0; bi < batches.length; bi++) {
    const batch = batches[bi];
    const paperListText = batch.map((p, i) => {
      const idx = bi * BATCH_SIZE + i + 1;
      return `[#${idx}] ID: ${p.arxiv_id}\nTitle: ${p.title}\nAbstract: ${p.summary.substring(0, 500)}\nCategories: ${p.categories.join(', ')}\nAuthors: ${p.authors_summary}\n`;
    }).join('\n---\n');

    log('llm', `Call 1-${bi+1}/${batches.length}: Scoring ${batch.length} papers`);
    const scorerResult = await callLLM(scorerPrompt, paperListText);
    totalCost += scorerResult.cost;
    log('ok', `Batch ${bi+1}: ${scorerResult.inputTokens}→${scorerResult.outputTokens} tokens, ¥${scorerResult.cost.toFixed(3)}`);

    const batchObjects = extractJSON(scorerResult.content);
    if (batchObjects && Array.isArray(batchObjects)) {
      allPaperObjects.push(...batchObjects);
    } else {
      log('warn', `Batch ${bi+1}: Could not parse JSON — saving raw output to debug/`);
      ensureDir(path.join(CONFIG.outputDir, 'debug'));
      fs.writeFileSync(path.join(CONFIG.outputDir, 'debug', `${dateStr}_batch${bi+1}_raw.txt`), scorerResult.content);
    }
  }

  log('ok', `L2/L3 Complete: ${allPaperObjects.length} paper objects generated`);

  // Filter to high-signal papers (final_signal >= 50)
  const highSignal = allPaperObjects.filter(p => p.final_signal >= 50);
  const core = allPaperObjects.filter(p => p.final_signal >= 70);

  log('ok', `L2/L3 Complete: ${allPaperObjects.length} analyzed, ${highSignal.length} high-signal, ${core.length} core (final_signal >= 70)`);

  // --- STEP 4: TREND CLUSTERING ---
  log('llm', `Call 2: Trend clustering (${highSignal.length} papers)`);

  const clusterPrompt = loadPrompt('trend-cluster.md');
  const clusterInput = JSON.stringify(highSignal, null, 2);
  const clusterResult = await callLLM(clusterPrompt, clusterInput);
  totalCost += clusterResult.cost;

  log('ok', `Call 2 complete: ${clusterResult.inputTokens}→${clusterResult.outputTokens} tokens, ¥${clusterResult.cost.toFixed(3)}`);

  const clusters = extractJSON(clusterResult.content);

  // --- STEP 5: STARTUP MAPPING (on top 3 clusters) ---
  let startupOpportunities = [];

  if (clusters && Array.isArray(clusters) && clusters.length > 0) {
    const topClusters = clusters.slice(0, 3);
    log('llm', `Call 3: Startup mapping (${topClusters.length} clusters)`);

    for (const cluster of topClusters) {
      const mapperPrompt = loadPrompt('startup-mapper.md');
      const mapperInput = JSON.stringify(cluster, null, 2);
      const mapperResult = await callLLM(mapperPrompt, mapperInput);
      totalCost += mapperResult.cost;

      const opp = extractJSON(mapperResult.content);
      if (opp) startupOpportunities.push(opp);
    }

    log('ok', `Call 3 complete: ${startupOpportunities.length} startup maps generated`);
  }

  // --- STEP 6: COMPUTE DISTRIBUTIONS ---
  const capabilityDist = { reasoning: 0, generation: 0, perception: 0, action: 0, memory: 0, interaction: 0 };
  const problemDist = { efficiency: 0, capability_limit: 0, reliability: 0, safety: 0, scaling: 0 };

  for (const p of allPaperObjects) {
    if (p.capability_tags) {
      for (const tag of p.capability_tags) {
        if (capabilityDist.hasOwnProperty(tag)) capabilityDist[tag]++;
      }
    }
    if (p.problem_type && problemDist.hasOwnProperty(p.problem_type)) {
      problemDist[p.problem_type]++;
    }
  }

  // --- STEP 7: GENERATE DAILY REPORT ---
  const report = generateReport({
    dateStr,
    totalCount: papers.length,
    l1Kept: kept.length,
    analyzedCount: allPaperObjects.length,
    highSignalCount: highSignal.length,
    coreCount: core.length,
    capabilityDist,
    problemDist,
    corePapers: core,
    highSignalPapers: highSignal,
    clusters: clusters || [],
    startupOpportunities,
    totalCost,
    rejectedSample: rejected.slice(0, 5),
  });

  // --- STEP 7: GITHUB MATCHING (dual-source verification) ---
  // For high-signal papers (创业可行性 >= 60), search GitHub for matching repos.
  // Adds: github, github_stars, github_active fields to paper objects.
  const MIN_GITHUB_SCORE = 60;
  const GITHUB_RATE_LIMIT_MS = 2000; // 2s between requests (30/min, GitHub allows 60/hr without token)

  async function searchGitHub(arxivId, title) {
    // Search by arxiv ID first (most precise), then by first 3 title words
    const queries = [
      arxivId,
      title.split(' ').slice(0, 6).join(' '),
      title.split(' ').slice(0, 3).join(' '),
    ];
    for (const q of queries) {
      try {
        const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=3`;
        const resp = await fetch(url, {
          headers: {
            'Accept': 'application/vnd.github.v3+json',
            'User-Agent': 'AXA-Daily-Engine/0.2',
          },
        });
        if (!resp.ok) continue;
        const data = await resp.json();
        if (data.items && data.items.length > 0) {
          const repo = data.items[0];
          const lastPush = new Date(repo.pushed_at);
          const daysSincePush = (Date.now() - lastPush.getTime()) / (1000 * 60 * 60 * 24);
          return {
            repo: repo.full_name,
            stars: repo.stargazers_count,
            description: (repo.description || '').substring(0, 120),
            active: daysSincePush < 90, // active if pushed in last 90 days
            last_push: repo.pushed_at ? repo.pushed_at.substring(0, 10) : '',
            url: repo.html_url,
          };
        }
      } catch (e) { /* continue to next query */ }
    }
    return null;
  }

  const githubCandidates = core.filter(p => (p.startup_readiness || 0) >= MIN_GITHUB_SCORE);
  if (githubCandidates.length > 0) {
    log('info', `GitHub matching: ${githubCandidates.length} high-signal papers to search...`);
    let ghMatches = 0;
    for (let i = 0; i < githubCandidates.length; i++) {
      const p = githubCandidates[i];
      const result = await searchGitHub(p.arxiv_id, p.title);
      if (result) {
        p.github = result.repo;
        p.github_stars = result.stars;
        p.github_active = result.active;
        p.github_last_push = result.last_push;
        p.github_url = result.url;
        ghMatches++;
      }
      // Rate limit: small delay between requests
      if (i < githubCandidates.length - 1) {
        await new Promise(r => setTimeout(r, GITHUB_RATE_LIMIT_MS));
      }
    }
    log('ok', `GitHub: ${ghMatches}/${githubCandidates.length} matched (创业可行性 >= ${MIN_GITHUB_SCORE})`);
  }

  // --- STEP 8: WRITE OUTPUT ---
  ensureDir(path.join(CONFIG.outputDir, 'Daily'));
  ensureDir(path.join(CONFIG.outputDir, 'Papers'));

  const reportPath = path.join(CONFIG.outputDir, 'Daily', `${dateStr}.md`);
  fs.writeFileSync(reportPath, report, 'utf-8');
  log('ok', `Daily report: ${reportPath}`);

  // Write individual paper objects
  let newCount = 0, skipCount = 0;
  for (const p of highSignal) {
    // File naming: {创业可行性}_{能力变化}_{工程鸿沟}_{综合信号}__{date}__{title}.md
    // Startup readiness first → Obsidian auto-sorts by entrepreneurial potential.
    const sr = String(p.startup_readiness || 0).padStart(2, '0');
    const cs = String(p.capability_shift || 0).padStart(2, '0');
    const eg = String(p.engineering_gap_size || 0).padStart(2, '0');
    const fs = String(p.final_signal || 0).padStart(2, '0');
    const scorePrefix = `${sr}_${cs}_${eg}_${fs}`;
    // Slugify title: remove arXiv ID prefix, keep alphanumeric + hyphens, cap at 80 chars
    const rawTitle = (p.title || 'untitled').replace(/^\d+\.\d+v?\d*:\s*/, '');
    const slug = rawTitle.replace(/[^\w\s-]/g, '').replace(/[-\s]+/g, '-').replace(/^-|-$/g, '');
    const titleSlug = slug.length > 80 ? slug.substring(0, 80).replace(/-$/, '') : slug;
    const filename = `${scorePrefix}__${dateStr}__${titleSlug}.md`;

    const paperPath = path.join(CONFIG.outputDir, 'Papers', filename);

    // PROTECT USER EDITS: if file already exists, skip to preserve manual changes.
    // Use --force-overwrite flag to regenerate all files.
    let fileExists = false;
    try {
      require('fs').accessSync(paperPath, require('fs').constants.F_OK);
      fileExists = true;
    } catch (e) { /* file doesn't exist */ }
    if (fileExists && !options.forceOverwrite) {
      skipCount++;
      continue;
    }

    const paperMD = generatePaperMD(p, dateStr);
    require('fs').writeFileSync(paperPath, paperMD, 'utf-8');
    newCount++;
  }
  log('ok', `${newCount} new paper objects written, ${skipCount} skipped (preserved user edits)`);
  if (skipCount > 0) {
    log('info', 'Use --force-overwrite to regenerate all paper files');
  }

  // --- SUMMARY ---
  console.log('═'.repeat(60));
  log('ok', `🚀 AXA Pipeline Complete`);
  log('cost', `Total: ¥${totalCost.toFixed(3)} (${allPaperObjects.length} papers analyzed, ${core.length} core)`);
  log('info', `Report: file:///${reportPath.replace(/\\/g, '/')}`);

  // Return for potential chaining
  return {
    papers,
    allPaperObjects,
    highSignal,
    core,
    clusters,
    startupOpportunities,
    totalCost,
    reportPath,
  };
}

// ============================================================
// REPORT GENERATION
// ============================================================

function generateReport(ctx) {
  const {
    dateStr, totalCount, l1Kept, analyzedCount,
    highSignalCount, coreCount,
    capabilityDist, problemDist,
    corePapers, highSignalPapers,
    clusters, startupOpportunities,
    totalCost, rejectedSample,
  } = ctx;

  let md = `# AXA Daily Report | ${dateStr}\n\n`;

  // --- 宏观概览 ---
  md += `## 📊 宏观概览\n`;
  md += `- 当日论文总数：${totalCount}\n`;
  md += `- L1 硬过滤后：${l1Kept}\n`;
  md += `- 进入 LLM 分析：${analyzedCount}\n`;
  md += `- 高信号论文（final_signal ≥ 50）：${highSignalCount}\n`;
  md += `- **核心论文（final_signal ≥ 70）：${coreCount}**\n`;
  md += `- 总成本：¥${totalCost.toFixed(3)}\n`;
  md += `\n`;

  // --- 能力标签分布 ---
  md += `## 📈 能力标签分布\n`;
  for (const [tag, count] of Object.entries(capabilityDist)) {
    const bar = '█'.repeat(Math.min(count, 30));
    md += `- **${tag}**: ${count} ${bar}\n`;
  }
  md += `\n`;

  // --- 问题类型分布 ---
  md += `## 📈 问题类型分布\n`;
  for (const [type, count] of Object.entries(problemDist)) {
    md += `- **${type}**: ${count}\n`;
  }
  md += `\n`;

  // --- 核心论文 ---
  if (corePapers.length > 0) {
    md += `## 🔥 核心论文（1-3%）\n\n`;
    for (const p of corePapers) {
      md += `### [${p.arxiv_id}](${p.url || `https://arxiv.org/abs/${p.arxiv_id}`}) — ${p.title || ''}\n`;
      md += `- **Capability Delta**: ${p.capability_delta || 'N/A'}\n`;
      md += `- **Engineering Gap**: ${p.engineering_gap || '未识别'}\n`;
      md += `- **Signal Score**: ${p.final_signal}/100\n`;
      md += `- **Time to Market**: ${p.time_to_market || 'N/A'}\n`;
      md += `- **Use Cases**: ${(p.potential_use_cases || []).join('；')}\n`;
      md += `\n`;
    }
  }

  // --- 趋势簇 ---
  if (clusters && clusters.length > 0) {
    md += `## 🧩 能力趋势簇\n\n`;
    for (const c of clusters) {
      const emoji = c.trend_direction === 'emerging' ? '🟢' : c.trend_direction === 'growing' ? '🟡' : '🔵';
      md += `### ${c.cluster_name || 'Unnamed Cluster'} ${emoji}\n`;
      md += `- **能力演化**: ${c.capability_evolution || ''}\n`;
      md += `- **论文数**: ${c.papers_count || 0}\n`;
      md += `- **为什么是现在**: ${c.why_now || ''}\n`;
      md += `- **收敛信号**: ${c.convergence_signal || 'N/A'}\n`;
      md += `- **方向**: ${c.trend_direction || 'N/A'}\n`;
      if (c.key_capability_delta_summary) {
        md += `- **能力变化总结**: ${c.key_capability_delta_summary}\n`;
      }
      md += `\n`;
    }
  }

  // --- 创业机会 ---
  if (startupOpportunities && startupOpportunities.length > 0) {
    md += `## 💡 创业机会\n\n`;
    for (const opp of startupOpportunities) {
      md += `### ${opp.cluster_name || 'Opportunity'}\n`;
      md += `- **未来能力**: ${opp.future_capability || ''}\n`;
      md += `- **受影响行业**: ${(opp.affected_industries || []).join('、')}\n`;
      md += `- **当前瓶颈**: ${opp.current_bottleneck || ''}\n`;
      md += `\n`;

      if (opp.startup_opportunities) {
        for (const idea of opp.startup_opportunities) {
          md += `#### 🚀 ${idea.idea_name || 'Idea'}\n`;
          md += `- **一句话**: ${idea.one_liner || ''}\n`;
          md += `- **切入点**: ${idea.wedge || ''}\n`;
          md += `- **目标客户**: ${idea.icp || ''}\n`;
          md += `- **产品形态**: ${idea.product_form || ''}\n`;
          md += `- **为什么是现在**: ${idea.why_now || ''}\n`;
          md += `- **护城河**: ${idea.moat_hint || ''}\n`;
          md += `\n`;
        }
      }

      if (opp.contrarian_take && opp.contrarian_take !== 'none identified') {
        md += `#### 🔮 反共识观点\n`;
        md += `${opp.contrarian_take}\n\n`;
      }
    }
  }

  // --- 人类判断 ---
  md += `## 📝 人类判断\n`;
  md += `- 我觉得哪个热点是"假热点"：\n`;
  md += `- 我觉得哪个方向"被低估"：\n`;
  md += `- 今天想到的一个产品 idea：\n`;
  md += `\n`;

  // --- 三层信号 ---
  md += `## 🔗 三层信号（今日快照）\n`;
  md += `- **arXiv → GitHub**：今日能力变化在 GitHub 上有回响吗？→ [有 / 无]\n`;
  md += `- **GitHub → arXiv**：GitHub 上今天重要的新项目，有论文支撑吗？→ [有 / 无 / GitHub 层尚未上线]\n`;
  md += `- **AI 自媒体热点**：→ [今日热点关键词]\n`;
  md += `  → 和今日 AXA 核心论文的关联度：[高/中/低/无]\n`;
  md += `\n`;

  // --- 沉默信号 ---
  md += `## 🔇 沉默信号\n`;
  for (const tag of ['reasoning', 'generation', 'perception', 'action', 'memory', 'interaction']) {
    if (capabilityDist[tag] === 0) {
      md += `- 能力标签 **${tag}** 今日零核心论文 ⚠️\n`;
    }
  }
  md += `\n`;

  // --- 署名 Footer ---
  md += `---\n`;
  md += `*📡 数据来源：arXiv.org (cs.AI/cs.LG/cs.CV/cs.CL/cs.RO/cs.SE)*\n`;
  md += `*🔧 引擎：AXA Daily Engine v0.1 · ArXiv → Capability Delta + Engineering Gap → Startup Insights*\n`;
  md += `*🤖 LLM：DeepSeek API · 成本：¥${totalCost.toFixed(3)}*\n`;
  md += `*📅 生成时间：${timestampLocal()}*\n`;

  return md;
}

function generatePaperMD(p, dateStr) {
  // ── YAML frontmatter (Dataview-compatible) ──
  let md = '---\n';
  md += `arxiv: "${p.arxiv_id || ''}"\n`;
  md += `title: "${(p.title || '').replace(/"/g, '\\"')}"\n`;
  md += `创业可行性: ${p.startup_readiness || 0}\n`;
  md += `能力变化: ${p.capability_shift || 0}\n`;
  md += `工程鸿沟: ${p.engineering_gap_size || 0}\n`;
  md += `综合信号: ${p.final_signal || 0}\n`;
  md += `日期: "${dateStr}"\n`;
  md += `url: "${p.url || 'https://arxiv.org/abs/' + p.arxiv_id}"\n`;
  md += `分类: "${p.primary_category || ''}"\n`;
  md += `研究类型: "${p.research_type || ''}"\n`;
  md += `领域: "${(p.domain_tags || []).join(', ')}"\n`;
  md += `能力: "${(p.capability_tags || []).join(', ')}"\n`;
  md += `问题: "${p.problem_type || ''}"\n`;
  if (p.github) {
    // Obsidian-clickable: [repo_name](url)
    md += `github: "[${p.github}](${p.github_url || ''})"\n`;
    md += `github_stars: ${p.github_stars || 0}\n`;
    md += `github_active: ${p.github_active || false}\n`;
  }
  md += '---\n\n';

  // ── Body ──
  md += `# ${p.title || p.arxiv_id}\n\n`;
  md += `**${p.arxiv_id}** · ${p.primary_category || ''} · ${dateStr}\n\n`;
  md += `## 🔥 Capability Delta\n${p.capability_delta || 'N/A'}\n\n`;
  md += `## 🔧 Engineering Gap\n${p.engineering_gap || '未识别'}\n\n`;

  // GitHub (dual-source verification)
  if (p.github) {
    md += `## 🐙 GitHub 验证\n`;
    md += `- **仓库**: [${p.github}](${p.github_url})\n`;
    md += `- **Stars**: ${p.github_stars || 0} ⭐\n`;
    md += `- **活跃**: ${p.github_active ? '✅ 最近 90 天有提交' : '⚠️ 不活跃'}\n`;
    md += `- **最后推送**: ${p.github_last_push || 'N/A'}\n\n`;
  }

  md += `## 💡 创业种子\n`;
  md += `- **商业场景**: ${(p.potential_use_cases || []).join('；')}\n`;
  md += `- **产品形态**: ${p.product_form_hint || ''}\n`;
  md += `- **上市时间**: ${p.time_to_market || ''}\n\n`;

  md += `## 📝 人类注释\n\n\n`;
  md += `---\n*Generated by AXA Daily Engine v0.2*\n`;

  return md;
}

// ============================================================
// MAIN
// ============================================================

async function main() {
  const args = process.argv.slice(2);

  // --set-key: one-time config save, then exit
  const keyIdx = args.indexOf('--set-key');
  if (keyIdx !== -1 && keyIdx + 1 < args.length) {
    const apiKey = args[keyIdx + 1];
    const configPath = path.join(CONFIG.outputDir, 'config.json');
    const config = fs.existsSync(configPath) ? JSON.parse(fs.readFileSync(configPath, 'utf-8')) : {};
    config.deepseek_api_key = apiKey;
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    console.log('✅ API Key saved to D:\\Brain\\AXA\\config.json');
    console.log('   You can now run: node axa.js');
    process.exit(0);
  }

  const dryRun = args.includes('--dry-run');
  const useCache = args.includes('--use-cache');
  const forceOverwrite = args.includes('--force-overwrite');

  // Parse --date flag
  let dateStr = todayLocal();
  const dateIdx = args.indexOf('--date');
  if (dateIdx !== -1 && dateIdx + 1 < args.length) {
    dateStr = args[dateIdx + 1];
  }

  console.log('═'.repeat(60));
  console.log('  AXA Daily Engine v0.1');
  console.log('  ArXiv → Capability Delta + Engineering Gap → Startup Insights');
  console.log('═'.repeat(60));
  log('info', `Date: ${dateStr}`);
  log('info', `Mode: ${dryRun ? 'DRY RUN (no LLM calls)' : 'FULL PIPELINE'}`);

  if (!dryRun) {
    log('info', `LLM: ${CONFIG.llm.provider} / ${CONFIG.llm.model}`);
  }

  try {
    await runPipeline(dateStr, { dryRun, useCache, forceOverwrite });
  } catch (err) {
    log('err', `Pipeline failed: ${err.message}`);
    console.error(err);
    process.exit(1);
  }
}

main();
