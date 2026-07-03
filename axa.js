#!/usr/bin/env node
// axa.js — AXA Daily Engine v3.0 (Asset-first)
// ArXiv → Asset Discovery (A1-A6) → Asset Trend Clusters → Startup Insights
// Zero npm dependencies. Requires Node.js 18+ (built-in fetch).
//
// Usage:
//   node axa.js                 # full pipeline
//   node axa.js --dry-run       # fetch + L1 filter only, no LLM calls
//   node axa.js --use-cache     # use cached arXiv data
//   node axa.js --force-overwrite  # regenerate all paper files (overwrites user edits)
//   node axa.js --date 2026-06-12  # specify date
//   node axa.js --rescan-all    # rescan all cached papers with v3 prompt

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
    maxTokens: 16000,   // 15 paper objects per batch with full asset schema
  },

  // Costs estimate (DeepSeek pricing)
  costPer1KInput: 0.001,   // ¥
  costPer1KOutput: 0.002,  // ¥

  // Prompt files
  promptDir: path.join(__dirname, 'prompts'),

  // v3 Asset-first thresholds
  assetHighSignal: 40,   // asset_score ≥ 40 → high-signal
  assetCore: 70,         // asset_score ≥ 70 → core
  batchSize: 15,         // papers per LLM call
  maxPerBatch: 15,       // max papers per batch in JSON output

  // GitHub semantic validation (防止 AXA 误匹配无关仓库)
  githubMinSemanticSimilarity: 0.3,  // repo matches below this threshold are flagged as unverified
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
  const catQuery = CONFIG.arxivCategories.map(c => `cat:${c}`).join('+OR+');

  const url = `${CONFIG.arxivBase}?search_query=${catQuery}&sortBy=submittedDate&sortOrder=descending&max_results=${CONFIG.arxivMaxResults}&start=0`;

  log('info', `Fetching arXiv: ${CONFIG.arxivCategories.join(', ')}`);

  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`arXiv API returned ${resp.status}`);

  const xml = await resp.text();

  // Parse arXiv ATOM XML response
  const papers = parseArxivXML(xml);
  log('ok', `Fetched ${papers.length} papers from arXiv`);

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
      score--;
    }

    // N3: Survey / review (summarizes past work, no new capability)
    if (/^(?:a\s+)?(?:survey|review|comprehensive\s+(?:study|analysis|review)|systematic\s+(?:review|survey))/i.test(title)) {
      score--;
    }

    // N4: Very narrow domain optimization without broader AI implications
    if (/(?:scheduling|placement|allocation|caching|compression|quantization|pruning|distillation)/i.test(title)
        && score < 3) {
      score--;
    }

    // ============================================
    // PASS THRESHOLD: score >= 3 signals net
    // ============================================

    if (score >= 3) {
      p.signal_flags = flags;
      kept.push(p);
    } else {
      p.reject_reason = `Score ${score}/7 (<3) — ${flags.join(', ') || 'no signals'}`;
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
    // Try finding JSON array/object boundaries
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
// GITHUB SEARCH (for A6 Codebase verification)
// ============================================================

async function searchGitHub(arxivId, title) {
  // Search by arxiv ID first (most precise), then by title words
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
          'User-Agent': 'AXA-Daily-Engine/3.0',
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
          active: daysSincePush < 90,
          last_push: repo.pushed_at ? repo.pushed_at.substring(0, 10) : '',
          url: repo.html_url,
        };
      }
    } catch (e) { /* continue to next query */ }
  }
  return null;
}

// ============================================================
// GITHUB SEMANTIC VALIDATION (L1.5: 防止名称假阳性匹配)
// ============================================================

async function fetchRepoReadme(repoFullName) {
  try {
    const url = `https://api.github.com/repos/${repoFullName}/readme`;
    const resp = await fetch(url, {
      headers: {
        'Accept': 'application/vnd.github.v3.raw+json',
        'User-Agent': 'AXA-Daily-Engine/3.0',
      },
    });
    if (!resp.ok) return null;
    const text = await resp.text();
    return text.substring(0, 4000);  // 前4000字符足够语义判断
  } catch (e) {
    return null;
  }
}

async function validateRepoMatch(paperTitle, paperAbstract, repoFullName, repoDescription) {
  // ── 拉取 README ──
  const readme = await fetchRepoReadme(repoFullName);
  if (!readme) {
    return { similarity: 1.0, method: 'fallback', note: 'README不可获取，信任GitHub搜索匹配' };
  }

  // ── 构建对比文本 ──
  const paperText = `Title: ${paperTitle}\nAbstract: ${paperAbstract.substring(0, 800)}`;
  const repoText = `Description: ${repoDescription || '(none)'}\nREADME: ${readme.substring(0, 3000)}`;

  // ── LLM 语义相似度判断 ──
  try {
    const systemPrompt = [
      '你是论文-代码仓库语义匹配验证器。判断一篇论文与一个GitHub仓库是否属于同一个项目。',
      '评分标准：',
      '1.0 = 仓库就是这篇论文的官方代码实现（核心方法名、系统名出现在README中）',
      '0.7-0.9 = 高度相关（仓库实现了论文的核心思想，但不一定是官方代码）',
      '0.4-0.6 = 部分相关（领域相同但具体内容不同）',
      '0.1-0.3 = 弱相关（共享一些术语但目标完全不同）',
      '0.0 = 完全无关（如：论文是RAG系统，仓库是可观测性平台——仅名称巧合相似）',
      '只返回JSON，不要markdown代码块: {"similarity": <0.0-1.0>, "reason": "<一句话中文理由>"}',
    ].join('\n');

    const userContent = `【论文】\n${paperText}\n\n【GitHub仓库】\n${repoText}`;

    const result = await callLLM(systemPrompt, userContent);
    const parsed = extractJSON(result.content);
    if (parsed && typeof parsed.similarity === 'number') {
      return {
        similarity: parsed.similarity,
        method: 'llm',
        reason: parsed.reason || '',
        cost: result.cost,
      };
    }
  } catch (e) {
    // LLM 调用失败 → 回退到信任匹配
  }

  return { similarity: 1.0, method: 'fallback', note: 'LLM验证失败，信任GitHub搜索匹配' };
}

// ============================================================
// CORE PIPELINE
// ============================================================

async function runPipeline(dateStr, options = {}) {
  const { dryRun = false } = options;

  log('info', `🚀 AXA v3 Asset-first Pipeline starting for ${dateStr}`);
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
    log('info', `Would send ${kept.length} papers to LLM for Asset Discovery`);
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

  // --- STEP 3: ASSET DISCOVERY VIA LLM (BATCHED) ---
  const BATCH_SIZE = CONFIG.batchSize;
  const batches = [];
  for (let i = 0; i < kept.length; i += BATCH_SIZE) {
    batches.push(kept.slice(i, i + BATCH_SIZE));
  }

  log('info', `Processing ${kept.length} papers in ${batches.length} batch(es) of ~${BATCH_SIZE}`);

  const allAssetObjects = [];
  const zeroAssetPapers = [];  // papers with no assets — recorded in daily summary only
  const scorerPrompt = loadPrompt('asset-scorer.md');

  for (let bi = 0; bi < batches.length; bi++) {
    const batch = batches[bi];
    const paperListText = batch.map((p, i) => {
      const idx = bi * BATCH_SIZE + i + 1;
      return `[#${idx}] ID: ${p.arxiv_id}\nTitle: ${p.title}\nAbstract: ${p.summary.substring(0, 600)}\nCategories: ${p.categories.join(', ')}\nAuthors: ${p.authors_summary}\n`;
    }).join('\n---\n');

    log('llm', `Call 1-${bi+1}/${batches.length}: Asset Discovery for ${batch.length} papers`);
    const scorerResult = await callLLM(scorerPrompt, paperListText);
    totalCost += scorerResult.cost;
    log('ok', `Batch ${bi+1}: ${scorerResult.inputTokens}→${scorerResult.outputTokens} tokens, ¥${scorerResult.cost.toFixed(3)}`);

    const batchObjects = extractJSON(scorerResult.content);
    if (batchObjects && Array.isArray(batchObjects)) {
      // Track which papers got asset analysis vs. zero-asset
      const analyzedIds = new Set(batchObjects.map(o => o.arxiv_id));
      for (const p of batch) {
        if (!analyzedIds.has(p.arxiv_id)) {
          // Paper was in the input but not in LLM output → zero-asset
          zeroAssetPapers.push(p);
        }
      }
      allAssetObjects.push(...batchObjects);
    } else {
      log('warn', `Batch ${bi+1}: Could not parse JSON — saving raw output to debug/`);
      ensureDir(path.join(CONFIG.outputDir, 'debug'));
      fs.writeFileSync(path.join(CONFIG.outputDir, 'debug', `${dateStr}_batch${bi+1}_raw.txt`), scorerResult.content);
    }
  }

  log('ok', `Asset Discovery Complete: ${allAssetObjects.length} papers with assets, ${zeroAssetPapers.length} zero-asset papers`);

  // Filter by asset_score thresholds
  const highSignal = allAssetObjects.filter(p => p.asset_score >= CONFIG.assetHighSignal);
  const core = allAssetObjects.filter(p => p.asset_score >= CONFIG.assetCore);

  log('ok', `Signals: ${highSignal.length} high-signal (≥${CONFIG.assetHighSignal}), ${core.length} core (≥${CONFIG.assetCore})`);

  // --- STEP 4: TREND CLUSTERING ---
  log('llm', `Call 2: Asset Trend Clustering (${highSignal.length} papers)`);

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
  // Asset type distribution
  const assetDist = { A1: 0, A2: 0, A3: 0, A4: 0, A5: 0, A6: 0 };
  const confidenceDist = { high: 0, medium: 0, low: 0 };
  const capabilityDist = { reasoning: 0, generation: 0, perception: 0, action: 0, memory: 0, interaction: 0 };
  const problemDist = { efficiency: 0, capability_limit: 0, reliability: 0, safety: 0, scaling: 0 };

  for (const p of allAssetObjects) {
    if (p.asset_types) {
      for (const t of p.asset_types) {
        if (assetDist.hasOwnProperty(t)) assetDist[t]++;
      }
    }
    if (p.confidence && confidenceDist.hasOwnProperty(p.confidence)) {
      confidenceDist[p.confidence]++;
    }
    if (p.capability_tags) {
      for (const tag of p.capability_tags) {
        if (capabilityDist.hasOwnProperty(tag)) capabilityDist[tag]++;
      }
    }
    if (p.problem_type && problemDist.hasOwnProperty(p.problem_type)) {
      problemDist[p.problem_type]++;
    }
  }

  // --- STEP 7: GITHUB MATCHING (for A6 and papers with github hints) ---
  const GITHUB_RATE_LIMIT_MS = 2000;

  // Build paper abstract lookup from the original kept array (LLM output doesn't include summary)
  const paperAbstractMap = new Map();
  for (const p of kept) {
    if (p.summary) paperAbstractMap.set(p.arxiv_id, p.summary);
  }

  // Trigger GitHub search for: (a) A6 assets, (b) papers where LLM found a github repo
  const githubCandidates = allAssetObjects.filter(p =>
    (p.asset_types && p.asset_types.includes('A6')) || (p.github && p.github.repo)
  );

  if (githubCandidates.length > 0) {
    log('info', `GitHub matching: ${githubCandidates.length} candidates (A6 assets or LLM-identified repos)...`);
    let ghMatches = 0, ghNew = 0, ghValidated = 0, ghRejected = 0;
    for (let i = 0; i < githubCandidates.length; i++) {
      const p = githubCandidates[i];

      // If LLM already found a repo, verify it; otherwise search fresh
      if (p.github && p.github.repo) {
        ghMatches++;
        // LLM-provided github info is preserved but may be overwritten by API verification
        const apiResult = await searchGitHub(p.arxiv_id, p.title);
        if (apiResult) {
          // API result takes precedence (more accurate stars/activity data)
          p.github = apiResult;
          ghNew++;
        }
      } else {
        const result = await searchGitHub(p.arxiv_id, p.title);
        if (result) {
          p.github = result;
          ghMatches++;
          ghNew++;
        }
      }

      // ── L1.5: 语义相似度验证（防止名称假阳性匹配）──
      if (p.github && p.github.repo) {
        const paperAbstract = paperAbstractMap.get(p.arxiv_id);
        if (paperAbstract) {
          const validation = await validateRepoMatch(
            p.title, paperAbstract, p.github.repo, p.github.description
          );
          p.github.validated = validation.similarity >= CONFIG.githubMinSemanticSimilarity;
          p.github.similarity = validation.similarity;
          p.github.similarity_method = validation.method;

          if (p.github.validated) {
            ghValidated++;
          } else {
            ghRejected++;
            log('warn', `⚠ GitHub匹配可疑: ${p.arxiv_id} → ${p.github.repo} (语义相似度: ${validation.similarity.toFixed(2)})`);
            if (validation.reason) {
              console.log(`    理由: ${validation.reason}`);
            }
          }

          // Accumulate LLM verification cost
          if (validation.cost) {
            totalCost += validation.cost;
          }
        } else {
          // No abstract available (shouldn't happen) — accept on good faith
          p.github.validated = true;
          p.github.similarity = 1.0;
          p.github.similarity_method = 'fallback';
          ghValidated++;
        }
      }

      // Rate limit
      if (i < githubCandidates.length - 1) {
        await new Promise(r => setTimeout(r, GITHUB_RATE_LIMIT_MS));
      }
    }
    log('ok', `GitHub: ${ghMatches}/${githubCandidates.length} matched (${ghNew} new), ${ghValidated} validated, ${ghRejected} rejected (sim < ${CONFIG.githubMinSemanticSimilarity})`);
  }

  // --- STEP 8: WRITE OUTPUT ---
  ensureDir(path.join(CONFIG.outputDir, 'Daily'));
  ensureDir(path.join(CONFIG.outputDir, 'Papers'));

  const reportPath = path.join(CONFIG.outputDir, 'Daily', `${dateStr}.md`);
  const report = generateReport({
    dateStr,
    totalCount: papers.length,
    l1Kept: kept.length,
    analyzedCount: allAssetObjects.length,
    highSignalCount: highSignal.length,
    coreCount: core.length,
    zeroAssetCount: zeroAssetPapers.length,
    assetDist,
    confidenceDist,
    capabilityDist,
    problemDist,
    corePapers: core,
    highSignalPapers: highSignal,
    zeroAssetPapers,
    clusters: clusters || [],
    startupOpportunities,
    totalCost,
    rejectedSample: rejected.slice(0, 5),
  });
  fs.writeFileSync(reportPath, report, 'utf-8');
  log('ok', `Daily report: ${reportPath}`);

  // Append distributions to time-series tracking file
  appendDistributionTrend(dateStr, assetDist, confidenceDist, capabilityDist, problemDist, allAssetObjects.length);

  // Write individual paper files (asset papers only, high-signal ≥ threshold)
  let newCount = 0, skipCount = 0;
  for (const p of highSignal) {
    // File naming: {inverted_score}__{date}__{slugified_title}.md
    // inverted = 99 - asset_score → high scores sort first in Obsidian.
    const inverted = Math.max(0, 99 - (p.asset_score || 0));
    const scorePrefix = String(inverted).padStart(2, '0');

    // Slugify title: remove arXiv ID prefix, keep alphanumeric + hyphens, cap at 80 chars
    const rawTitle = (p.title || 'untitled').replace(/^\d+\.\d+v?\d*:\s*/, '');
    const slug = rawTitle.replace(/[^\w\s-]/g, '').replace(/[-\s]+/g, '-').replace(/^-|-$/g, '');
    const titleSlug = slug.length > 80 ? slug.substring(0, 80).replace(/-$/, '') : slug;
    // Add G marker for papers with GitHub repos
    const hasGithub = p.github && p.github.repo;
    const ghMarker = hasGithub ? 'G' : '';
    const filename = `${scorePrefix}${ghMarker}__${dateStr}__${titleSlug}.md`;

    const paperPath = path.join(CONFIG.outputDir, 'Papers', filename);

    // PROTECT USER EDITS: if file already exists, skip to preserve manual changes.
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
  if (zeroAssetPapers.length > 0) {
    log('info', `${zeroAssetPapers.length} zero-asset papers recorded in daily report only (no individual files)`);
  }
  if (skipCount > 0) {
    log('info', 'Use --force-overwrite to regenerate all paper files');
  }

  // --- SUMMARY ---
  console.log('═'.repeat(60));
  log('ok', `🚀 AXA v3 Pipeline Complete`);
  log('cost', `Total: ¥${totalCost.toFixed(3)} (${allAssetObjects.length} assets discovered, ${core.length} core)`);
  log('info', `Report: file:///${reportPath.replace(/\\/g, '/')}`);

  return {
    papers,
    allAssetObjects,
    highSignal,
    core,
    zeroAssetPapers,
    clusters,
    startupOpportunities,
    totalCost,
    reportPath,
  };
}

// ============================================================
// DISTRIBUTION TREND TRACKING
// ============================================================

function appendDistributionTrend(dateStr, assetDist, confidenceDist, capabilityDist, problemDist, totalAssets) {
  const trendPath = path.join(CONFIG.outputDir, 'Daily', 'distribution-trend.csv');
  const header = 'date,total_assets,conf_high,conf_med,conf_low,cap_reasoning,cap_generation,cap_perception,cap_action,cap_memory,cap_interaction,prob_efficiency,prob_capability_limit,prob_reliability,prob_safety,prob_scaling,asset_A1,asset_A2,asset_A3,asset_A4,asset_A5,asset_A6';
  const exists = fs.existsSync(trendPath);
  if (!exists) {
    fs.writeFileSync(trendPath, header + '\n', 'utf-8');
  }
  const row = [
    dateStr, totalAssets,
    confidenceDist.high || 0, confidenceDist.medium || 0, confidenceDist.low || 0,
    capabilityDist.reasoning || 0, capabilityDist.generation || 0, capabilityDist.perception || 0, capabilityDist.action || 0, capabilityDist.memory || 0, capabilityDist.interaction || 0,
    problemDist.efficiency || 0, problemDist.capability_limit || 0, problemDist.reliability || 0, problemDist.safety || 0, problemDist.scaling || 0,
    assetDist.A1 || 0, assetDist.A2 || 0, assetDist.A3 || 0, assetDist.A4 || 0, assetDist.A5 || 0, assetDist.A6 || 0
  ].join(',');
  fs.appendFileSync(trendPath, row + '\n', 'utf-8');
  log('ok', `Distribution trend appended: ${trendPath}`);
}

// ============================================================
// REPORT GENERATION (v3 Asset-first)
// ============================================================

function generateReport(ctx) {
  const {
    dateStr, totalCount, l1Kept, analyzedCount,
    highSignalCount, coreCount, zeroAssetCount,
    assetDist, confidenceDist,
    capabilityDist, problemDist,
    corePapers, highSignalPapers,
    zeroAssetPapers,
    clusters, startupOpportunities,
    totalCost, rejectedSample,
  } = ctx;

  let md = `# AXA Asset Report | ${dateStr}\n\n`;

  // --- 宏观概览 ---
  md += `## 📊 宏观概览\n`;
  md += `- 当日论文总数：${totalCount}\n`;
  md += `- L1 硬过滤后：${l1Kept}\n`;
  md += `- 进入 Asset Discovery：${analyzedCount}\n`;
  md += `- 高信号资产（asset_score ≥ ${CONFIG.assetHighSignal}）：${highSignalCount}\n`;
  md += `- **核心资产（asset_score ≥ ${CONFIG.assetCore}）：${coreCount}**\n`;
  md += `- 零资产论文：${zeroAssetCount}\n`;
  md += `\n`;

  // --- 资产类型分布 ---
  md += `## 📦 资产类型分布\n`;
  const assetLabelMap = { A1: '数据集 (A1)', A2: '基准 (A2)', A3: '环境 (A3)', A4: '分类法 (A4)', A5: '协议 (A5)', A6: '代码库 (A6)' };
  const maxAsset = Math.max(1, ...Object.values(assetDist));
  for (const [type, count] of Object.entries(assetDist)) {
    const bar = '█'.repeat(Math.min(count, 30));
    const label = assetLabelMap[type] || type;
    md += `- **${label}**: ${count} ${bar}\n`;
  }
  md += `\n`;

  // --- 核心资产论文 ---
  if (corePapers.length > 0) {
    md += `## 🔥 核心资产论文（Top ~${corePapers.length}篇）\n\n`;
    for (const p of corePapers) {
      const assetLabel = (code) => ({ A1: '数据集', A2: '基准', A3: '环境', A4: '分类法', A5: '协议', A6: '代码库' })[code] || code;
      const assetTypes = (p.asset_types || []).map(assetLabel).join(', ');
      const primaryLabel = assetLabel(p.primary_asset || '');
      md += `### [${p.arxiv_id}](${p.url || `https://arxiv.org/abs/${p.arxiv_id}`}) — ${p.title || ''}\n`;
      md += `- **资产类型**: ${assetTypes} | 主资产: ${primaryLabel}\n`;
      md += `- **资产评分**: ${p.asset_score}/100 · 置信度: ${p.confidence || 'N/A'}\n`;
      md += `- **新颖度**:${p.novelty} | **可复用性**:${p.reusability} | **时效性**:${p.timeliness} | **类型加分**:${p.type_bonus}\n`;
      md += `- **资产概要**: ${p.asset_summary || 'N/A'}\n`;
      if (p.github && p.github.repo) {
        md += `- **GitHub**: [${p.github.repo}](${p.github.url}) · ⭐${p.github.stars || 0} · ${p.github.active ? '✅活跃' : '⚠️不活跃'}\n`;
      }
      md += `\n`;
    }
  }

  // --- 资产趋势簇 ---
  if (clusters && clusters.length > 0) {
    md += `## 🧩 资产趋势簇\n\n`;
    for (const c of clusters) {
      const emoji = c.trend_direction === 'emerging' ? '🟢' : c.trend_direction === 'growing' ? '🟡' : '🔵';
      md += `### ${c.cluster_name || 'Unnamed Cluster'} ${emoji}\n`;
      md += `- **资产涌现**: ${c.asset_evolution || c.capability_evolution || ''}\n`;
      md += `- **主导资产类型**: ${(c.dominant_asset_types || []).join(', ')}\n`;
      md += `- **论文数**: ${c.papers_count || 0}\n`;
      md += `- **为什么是现在**: ${c.why_now || ''}\n`;
      md += `- **收敛信号**: ${c.convergence_signal || 'N/A'}\n`;
      md += `- **方向**: ${c.trend_direction || 'N/A'}\n`;
      if (c.key_asset_summary || c.key_capability_delta_summary) {
        md += `- **资产总结**: ${c.key_asset_summary || c.key_capability_delta_summary}\n`;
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
      md += `- **缺失资产**: ${(opp.missing_assets || []).join(', ') || opp.current_bottleneck || 'N/A'}\n`;
      md += `- **资产缺口**: ${opp.asset_gap_summary || opp.engineering_gap_summary || ''}\n`;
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
          if (idea.disclaimer) md += `- *${idea.disclaimer}*\n`;
          md += `\n`;
        }
      }

      if (opp.contrarian_take && opp.contrarian_take !== 'none identified') {
        md += `#### 🔮 反共识观点\n`;
        md += `${opp.contrarian_take}\n\n`;
      }
    }
    md += `> 💡 以上创业机会均为 AXA 引擎基于论文资产的创意推演，仅供启发思路，不代表成熟产品或投资建议。\n\n`;
  }

  // --- 高信号资产论文列表 ---
  if (highSignalPapers.length > 0) {
    md += `## 📡 高信号资产论文（完整列表）\n\n`;
    md += `| 序号 | 评分 | 资产类型 | 论文ID | 标题 |\n`;
    md += `|---|-------|-------|-----|-------|\n`;
    highSignalPapers.forEach((p, i) => {
      const tlabel = (code) => ({ A1: '数', A2: '基', A3: '环', A4: '类', A5: '协', A6: '码' })[code] || code;
      const types = (p.asset_types || []).map(tlabel).join('');
      const titleShort = (p.title || '').substring(0, 60);
      md += `| ${i+1} | ${p.asset_score} | ${types} | [${p.arxiv_id}](${p.url}) | ${titleShort} |\n`;
    });
    md += `\n`;
  }

  // --- 署名 Footer ---
  md += `---\n`;
  md += `*📡 数据来源：ArXiv.org 公开预印本（cs.AI / cs.LG / cs.CV / cs.CL / cs.RO / cs.SE），本文资产评分与创业分析为 AXA 引擎的独立解读，不代表原作者或 ArXiv 立场。*\n`;
  md += `*🔧 引擎：AXA Daily Engine v3.0*\n`;
  md += `*📅 生成时间：${timestampLocal()}*\n`;

  return md;
}

// ============================================================
// PAPER MD GENERATION (v3 Asset-first)
// ============================================================

function generatePaperMD(p, dateStr) {
  // ── YAML frontmatter (Dataview-compatible) ──
  let md = '---\n';
  md += `arxiv: "${p.arxiv_id || ''}"\n`;
  md += `title: "${(p.title || '').replace(/"/g, '\\"')}"\n`;
  md += `asset_score: ${p.asset_score || 0}\n`;
  md += `asset_types: [${(p.asset_types || []).join(', ')}]\n`;
  md += `primary_asset: ${p.primary_asset || 'N/A'}\n`;
  md += `confidence: ${p.confidence || 'medium'}\n`;
  md += `date: "${dateStr}"\n`;
  md += `url: "${p.url || 'https://arxiv.org/abs/' + p.arxiv_id}"\n`;
  md += `category: "${p.primary_category || ''}"\n`;
  if (p.capability_tags && p.capability_tags.length > 0) {
    md += `capability_tags: [${p.capability_tags.join(', ')}]\n`;
  }
  if (p.problem_type) {
    md += `problem_type: ${p.problem_type}\n`;
  }
  if (p.github && p.github.repo) {
    md += `github: "[${p.github.repo}](${p.github.url || ''})"\n`;
    md += `github_stars: ${p.github.stars || 0}\n`;
    md += `github_active: ${p.github.active || false}\n`;
    md += `github_validated: ${p.github.validated !== false}\n`;
    if (p.github.similarity !== undefined) {
      md += `github_similarity: ${p.github.similarity}\n`;
    }
  }
  md += '---\n\n';

  // ── Body ──
  md += `# ${p.title || p.arxiv_id}\n\n`;
  md += `**${p.arxiv_id}** · ${p.primary_category || ''} · ${dateStr}\n\n`;

  // Asset Profile
  md += `## 🏷️ Asset Profile\n`;
  const assetTypeNames = { A1: '数据集', A2: '基准', A3: '环境', A4: '分类法', A5: '协议', A6: '代码库' };
  const typeLabels = (p.asset_types || []).map(t => `${t} ${assetTypeNames[t] || ''}`).join(', ');
  md += `- **Asset Types**: ${typeLabels || 'N/A'}\n`;
  md += `- **Primary Asset**: ${p.primary_asset || 'N/A'} ${assetTypeNames[p.primary_asset] || ''}\n`;
  md += `- **资产评分**: ${p.asset_score || 0}/100 · 置信度: ${p.confidence || 'N/A'}\n`;
  md += `- **新颖度**: ${p.novelty || 'N/A'} | **可复用性**: ${p.reusability || 'N/A'} | **时效性**: ${p.timeliness || 'N/A'} | **类型加分**: ${p.type_bonus || 'N/A'}\n\n`;

  // Asset Summary
  md += `## 💎 Asset Summary\n${p.asset_summary || 'N/A'}\n\n`;

  // References (third-party assets cited)
  if (p.references && p.references.length > 0) {
    md += `## 🔗 References\n`;
    md += `> 本论文引用的前人资产（非本论文资产）\n\n`;
    for (const ref of p.references) {
      const rel = ref.relationship || 'cites';
      md += `- [[${ref.arxiv_id || ''}]] (${ref.asset_type || ''}, ${rel})\n`;
    }
    md += `\n`;
  }

  // GitHub (A6 Codebase or verified repo)
  if (p.github && p.github.repo) {
    md += `## 🐙 GitHub\n`;
    md += `- **仓库**: [${p.github.repo}](${p.github.url || ''})\n`;
    md += `- **Stars**: ${p.github.stars || 0} ⭐\n`;
    md += `- **活跃**: ${p.github.active ? '✅ 最近 90 天有提交' : '⚠️ 不活跃'}\n`;
    md += `- **最后推送**: ${p.github.last_push || 'N/A'}\n`;
    if (p.github.description) {
      md += `- **描述**: ${p.github.description}\n`;
    }
    if (p.github.validated === false) {
      md += `- **⚠️ 语义验证**: ❌ 未通过 (相似度: ${p.github.similarity?.toFixed(2) || 'N/A'}, 阈值: ${CONFIG.githubMinSemanticSimilarity})——该仓库可能与本论文无关，仅为名称巧合匹配\n`;
    } else if (p.github.similarity !== undefined && p.github.similarity_method === 'llm') {
      md += `- **语义验证**: ✅ 通过 (相似度: ${p.github.similarity.toFixed(2)}, 方法: LLM)\n`;
    }
    md += `\n`;
  }

  // Classification
  md += `## 🏷️ Classification\n`;
  md += `- **Capability Tags**: ${(p.capability_tags || []).join(', ') || 'N/A'}\n`;
  md += `- **Problem Type**: ${p.problem_type || 'N/A'}\n`;
  md += `\n`;

  md += `## 📝 人类注释\n\n\n`;
  md += `---\n*Generated by AXA v3 Asset-first Engine*\n`;

  return md;
}

// ============================================================
// RESCAN ALL (v3 full rescan of cached papers)
// ============================================================

async function rescanAll() {
  log('info', '🔄 --rescan-all: Full rescan of all cached papers with v3 Asset-first prompt');
  console.log('═'.repeat(60));

  // Load all cached papers
  const cacheDir = path.join(CONFIG.outputDir, 'cache');
  if (!fs.existsSync(cacheDir)) {
    log('err', 'No cache directory found. Run normal pipeline first to populate cache.');
    return;
  }

  const cacheFiles = fs.readdirSync(cacheDir).filter(f => f.endsWith('.json'));
  if (cacheFiles.length === 0) {
    log('err', 'No cache files found.');
    return;
  }

  log('info', `Found ${cacheFiles.length} cache files: ${cacheFiles.join(', ')}`);

  // Load and deduplicate all papers
  const seen = new Set();
  const allPapers = [];
  for (const f of cacheFiles) {
    const papers = JSON.parse(fs.readFileSync(path.join(cacheDir, f), 'utf-8'));
    for (const p of papers) {
      if (!seen.has(p.arxiv_id)) {
        seen.add(p.arxiv_id);
        allPapers.push(p);
      }
    }
  }

  log('ok', `Loaded ${allPapers.length} unique papers from ${cacheFiles.length} cache files`);

  // Run L1 hard filter on all papers (some may not have been filtered before)
  const { kept, rejected } = l1HardFilter(allPapers);
  log('info', `After L1: ${kept.length} kept, ${rejected.length} rejected`);

  // Process through LLM in batches
  const BATCH_SIZE = CONFIG.batchSize;
  const batches = [];
  for (let i = 0; i < kept.length; i += BATCH_SIZE) {
    batches.push(kept.slice(i, i + BATCH_SIZE));
  }

  log('info', `Processing ${kept.length} papers in ${batches.length} batches`);
  let totalCost = 0;
  const allAssetObjects = [];
  const zeroAssetPapers = [];
  const scorerPrompt = loadPrompt('asset-scorer.md');

  for (let bi = 0; bi < batches.length; bi++) {
    const batch = batches[bi];
    const paperListText = batch.map((p, i) => {
      const idx = bi * BATCH_SIZE + i + 1;
      return `[#${idx}] ID: ${p.arxiv_id}\nTitle: ${p.title}\nAbstract: ${p.summary ? p.summary.substring(0, 600) : 'N/A'}\nCategories: ${(p.categories || []).join(', ')}\nAuthors: ${p.authors_summary || 'N/A'}\n`;
    }).join('\n---\n');

    log('llm', `Rescan batch ${bi+1}/${batches.length}: ${batch.length} papers`);
    const scorerResult = await callLLM(scorerPrompt, paperListText);
    totalCost += scorerResult.cost;
    log('ok', `Batch ${bi+1}: ${scorerResult.inputTokens}→${scorerResult.outputTokens} tokens, ¥${scorerResult.cost.toFixed(3)}`);

    const batchObjects = extractJSON(scorerResult.content);
    if (batchObjects && Array.isArray(batchObjects)) {
      const analyzedIds = new Set(batchObjects.map(o => o.arxiv_id));
      for (const p of batch) {
        if (!analyzedIds.has(p.arxiv_id)) {
          zeroAssetPapers.push(p);
        }
      }
      allAssetObjects.push(...batchObjects);
    } else {
      log('warn', `Batch ${bi+1}: Could not parse JSON — saving raw output to debug/rescan_batch${bi+1}_raw.txt`);
      ensureDir(path.join(CONFIG.outputDir, 'debug'));
      fs.writeFileSync(path.join(CONFIG.outputDir, 'debug', `rescan_batch${bi+1}_raw.txt`), scorerResult.content);
    }
  }

  log('ok', `Rescan complete: ${allAssetObjects.length} assets discovered, ${zeroAssetPapers.length} zero-asset`);

  // Filter by thresholds
  const highSignal = allAssetObjects.filter(p => p.asset_score >= CONFIG.assetHighSignal);
  const core = allAssetObjects.filter(p => p.asset_score >= CONFIG.assetCore);
  log('ok', `Signals: ${highSignal.length} high-signal, ${core.length} core`);

  // GitHub matching for A6 assets
  const githubCandidates = allAssetObjects.filter(p =>
    (p.asset_types && p.asset_types.includes('A6')) || (p.github && p.github.repo)
  );
  if (githubCandidates.length > 0) {
    log('info', `GitHub matching: ${githubCandidates.length} candidates...`);
    let ghMatches = 0;
    const GITHUB_RATE_LIMIT_MS = 2000;
    for (let i = 0; i < githubCandidates.length; i++) {
      const p = githubCandidates[i];
      const result = await searchGitHub(p.arxiv_id, p.title);
      if (result) {
        p.github = result;
        ghMatches++;
      }
      if (i < githubCandidates.length - 1) {
        await new Promise(r => setTimeout(r, GITHUB_RATE_LIMIT_MS));
      }
    }
    log('ok', `GitHub: ${ghMatches}/${githubCandidates.length} matched`);
  }

  // Wipe old Papers directory and regenerate
  const papersDir = path.join(CONFIG.outputDir, 'Papers');
  if (fs.existsSync(papersDir)) {
    const oldFiles = fs.readdirSync(papersDir).filter(f => f.endsWith('.md'));
    log('info', `Removing ${oldFiles.length} old-format paper files...`);
    for (const f of oldFiles) {
      fs.unlinkSync(path.join(papersDir, f));
    }
    log('ok', `Old paper files removed.`);
  }
  ensureDir(papersDir);

  // Build arxiv_id → original paper lookup for date resolution
  const paperLookup = {};
  for (const p of kept) {
    paperLookup[p.arxiv_id] = p;
  }

  // Write new paper files
  let newCount = 0;
  for (const p of highSignal) {
    // Inverted score: 99 - asset_score → high scores sort first
    const inverted = Math.max(0, 99 - (p.asset_score || 0));
    const scorePrefix = String(inverted).padStart(2, '0');
    const rawTitle = (p.title || 'untitled').replace(/^\d+\.\d+v?\d*:\s*/, '');
    const slug = rawTitle.replace(/[^\w\s-]/g, '').replace(/[-\s]+/g, '-').replace(/^-|-$/g, '');
    const titleSlug = slug.length > 80 ? slug.substring(0, 80).replace(/-$/, '') : slug;
    // Resolve date: LLM output → original paper → published date → fallback
    const original = paperLookup[p.arxiv_id];
    const paperDate = (original && original.published ? original.published.substring(0, 10) : 'unknown');
    // Add G marker for papers with GitHub repos
    const hasGithub = p.github && p.github.repo;
    const ghMarker = hasGithub ? 'G' : '';
    const filename = `${scorePrefix}${ghMarker}__${paperDate}__${titleSlug}.md`;

    const paperMD = generatePaperMD(p, paperDate);
    fs.writeFileSync(path.join(papersDir, filename), paperMD, 'utf-8');
    newCount++;
  }

  log('ok', `${newCount} paper files written (v3 format)`);

  // Write rescan summary report
  const summaryPath = path.join(CONFIG.outputDir, 'Daily', `RESCAN-v3-${todayLocal()}.md`);
  let summary = `# AXA v3 全量回扫报告 | ${todayLocal()}\n\n`;
  summary += `## 📊 回扫统计\n`;
  summary += `- 输入论文总数：${allPapers.length}\n`;
  summary += `- L1 硬过滤后：${kept.length}\n`;
  summary += `- Asset Discovery 识别：${allAssetObjects.length}\n`;
  summary += `- 高信号资产（≥${CONFIG.assetHighSignal}）：${highSignal.length}\n`;
  summary += `- 核心资产（≥${CONFIG.assetCore}）：${core.length}\n`;
  summary += `- 零资产论文：${zeroAssetPapers.length}\n`;
  summary += `- 总成本：¥${totalCost.toFixed(3)}\n`;
  summary += `- 生成文件：${newCount} 篇\n\n`;

  // Asset type distribution
  const assetDist = { A1: 0, A2: 0, A3: 0, A4: 0, A5: 0, A6: 0 };
  for (const p of allAssetObjects) {
    if (p.asset_types) {
      for (const t of p.asset_types) {
        if (assetDist.hasOwnProperty(t)) assetDist[t]++;
      }
    }
  }
  summary += `## 📦 资产类型分布（全量）\n`;
  for (const [type, count] of Object.entries(assetDist)) {
    summary += `- **${type}**: ${count}\n`;
  }
  summary += `\n`;

  summary += `## 🗑️ 零资产论文（${zeroAssetPapers.length}篇）\n\n`;
  for (const p of zeroAssetPapers) {
    summary += `- [${p.arxiv_id}](${p.url || `https://arxiv.org/abs/${p.arxiv_id}`}) ${p.title}\n`;
  }
  summary += `\n---\n*Generated by AXA v3 Asset-first Engine · Rescan mode*\n`;

  fs.writeFileSync(summaryPath, summary, 'utf-8');
  log('ok', `Rescan summary: ${summaryPath}`);

  console.log('═'.repeat(60));
  log('ok', `🔄 Rescan Complete — ${newCount} files in Papers/, ${zeroAssetPapers.length} zero-asset in report`);
  log('cost', `Total: ¥${totalCost.toFixed(3)}`);

  return { allPapers, allAssetObjects, highSignal, core, zeroAssetPapers, totalCost };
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
    console.log('✅ API Key saved to D:\\Brain\\AXA-ArXiv\\config.json');
    console.log('   You can now run: node axa.js');
    process.exit(0);
  }

  const dryRun = args.includes('--dry-run');
  const useCache = args.includes('--use-cache');
  const forceOverwrite = args.includes('--force-overwrite');
  const isRescan = args.includes('--rescan-all');

  // Parse --date flag
  let dateStr = todayLocal();
  const dateIdx = args.indexOf('--date');
  if (dateIdx !== -1 && dateIdx + 1 < args.length) {
    dateStr = args[dateIdx + 1];
  }

  console.log('═'.repeat(60));
  console.log('  AXA Daily Engine v3.0 (Asset-first)');
  console.log('  ArXiv → Asset Discovery (A1-A6) → Asset Trends → Startup Insights');
  console.log('═'.repeat(60));

  if (isRescan) {
    log('info', 'Mode: RESCAN ALL (full cache reprocessing with v3 prompt)');
    try {
      await rescanAll();
    } catch (err) {
      log('err', `Rescan failed: ${err.message}`);
      console.error(err);
      process.exit(1);
    }
    return;
  }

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
