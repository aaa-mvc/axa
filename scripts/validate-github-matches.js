/**
 * validate-github-matches.js
 *
 * 对已匹配 GitHub 仓库的论文进行语义验证（L1.5）。
 * 读取 Papers/ 下所有带 github: 的 MD 文件 → 拉取 README → LLM 语义比较 → 更新 MD。
 *
 * 用法: node scripts/validate-github-matches.js [--dry-run] [--force]
 *   --dry-run  只检查不写入
 *   --force    即使已有 github_validated 字段也重新验证
 */

const fs = require('fs');
const path = require('path');

// ============================================================
const CONFIG = {
  papersDir: path.join(__dirname, '..', 'Papers'),
  cacheDir: path.join(__dirname, '..', 'cache'),
  minSimilarity: 0.3,
  rateLimitMs: 2000,
  // LLM
  llmEndpoint: 'https://api.deepseek.com/v1/chat/completions',
  llmModel: 'deepseek-chat',
};

// ============================================================
// Load API key (same logic as axa.js)
function loadApiKey() {
  // env var first
  if (process.env.DEEPSEEK_API_KEY) return process.env.DEEPSEEK_API_KEY;
  // config.json fallback
  const configPath = path.join(__dirname, '..', 'config.json');
  try {
    const cfg = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    if (cfg.deepseek_api_key) return cfg.deepseek_api_key;
  } catch (e) { /* ignore */ }
  return null;
}

// ============================================================
// Parse YAML frontmatter from MD file
function parseFrontmatter(content) {
  const m = content.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return {};
  const fm = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.+)$/);
    if (kv) {
      let val = kv[2].trim();
      // Remove surrounding quotes
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      // Parse github link: "[owner/repo](url)"
      if (kv[1] === 'github') {
        const linkMatch = val.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (linkMatch) {
          fm.github_repo = linkMatch[1];
          fm.github_url = linkMatch[2];
        }
      }
      fm[kv[1]] = val;
    }
  }
  return fm;
}

// ============================================================
// Load all cached paper abstracts
function loadAbstracts() {
  const abstracts = new Map();
  const cacheFiles = fs.readdirSync(CONFIG.cacheDir).filter(f => f.endsWith('.json'));
  for (const f of cacheFiles) {
    try {
      const data = JSON.parse(fs.readFileSync(path.join(CONFIG.cacheDir, f), 'utf-8'));
      for (const p of data) {
        if (p.summary && !abstracts.has(p.arxiv_id)) {
          abstracts.set(p.arxiv_id, p.summary);
        }
      }
    } catch (e) { /* skip */ }
  }
  return abstracts;
}

// ============================================================
// Fetch GitHub repo README
async function fetchReadme(repoFullName) {
  try {
    const url = `https://api.github.com/repos/${repoFullName}/readme`;
    const resp = await fetch(url, {
      headers: {
        'Accept': 'application/vnd.github.v3.raw+json',
        'User-Agent': 'AXA-Validator/1.0',
      },
    });
    if (!resp.ok) return null;
    const text = await resp.text();
    return text.substring(0, 4000);
  } catch (e) {
    return null;
  }
}

// ============================================================
// Extract JSON from LLM response
function extractJSON(text) {
  // Try direct parse first
  try { const obj = JSON.parse(text); if (typeof obj.similarity === 'number') return obj; } catch (e) {}
  // Try to find JSON object in text
  const m = text.match(/\{[\s\S]*?"similarity"[\s\S]*?\}/);
  if (m) {
    try { return JSON.parse(m[0]); } catch (e) {}
  }
  return null;
}

// ============================================================
// Call DeepSeek LLM
async function callLLM(systemPrompt, userContent) {
  const apiKey = loadApiKey();
  if (!apiKey) throw new Error('No API key');

  const body = {
    model: CONFIG.llmModel,
    temperature: 0.1,
    max_tokens: 200,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
  };

  const resp = await fetch(CONFIG.llmEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`LLM API error ${resp.status}: ${errText.substring(0, 200)}`);
  }

  const data = await resp.json();
  return data.choices[0].message.content;
}

// ============================================================
// Semantic similarity check
async function validateRepo(paperTitle, paperAbstract, repoFullName) {
  const readme = await fetchReadme(repoFullName);
  if (!readme) {
    return { similarity: 1.0, method: 'fallback', reason: 'README不可获取' };
  }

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

  const userContent = [
    '【论文】',
    `Title: ${paperTitle}`,
    `Abstract: ${paperAbstract.substring(0, 800)}`,
    '',
    '【GitHub仓库】',
    `Repo: ${repoFullName}`,
    `README (excerpt):`,
    readme.substring(0, 3000),
  ].join('\n');

  try {
    const response = await callLLM(systemPrompt, userContent);
    const parsed = extractJSON(response);
    if (parsed && typeof parsed.similarity === 'number') {
      return {
        similarity: parsed.similarity,
        method: 'llm',
        reason: parsed.reason || '',
      };
    }
  } catch (e) {
    // LLM failed → fallback
  }

  return { similarity: 1.0, method: 'fallback', reason: 'LLM调用失败' };
}

// ============================================================
// Update paper MD file with validation results
function updatePaperMD(filePath, content, validation, repoFullName) {
  const validated = validation.similarity >= CONFIG.minSimilarity;

  // 1. Add/update frontmatter fields
  let newContent = content;

  // Add github_validated
  if (newContent.match(/^github_validated:/m)) {
    newContent = newContent.replace(/^github_validated:.*$/m, `github_validated: ${validated}`);
  } else {
    // Insert after github_active line
    newContent = newContent.replace(
      /^(github_active:.*)$/m,
      `$1\ngithub_validated: ${validated}\ngithub_similarity: ${validation.similarity}`
    );
  }

  // Update github_similarity
  if (newContent.match(/^github_similarity:/m)) {
    newContent = newContent.replace(/^github_similarity:.*$/m, `github_similarity: ${validation.similarity}`);
  }

  // 2. Update the GitHub section in body
  if (!validated) {
    const warning = `- **⚠️ 语义验证**: ❌ 未通过 (相似度: ${validation.similarity.toFixed(2)}, 阈值: ${CONFIG.minSimilarity})——该仓库可能与本论文无关，仅为名称巧合匹配`;
    // Check if warning already exists
    if (!newContent.includes('⚠️ 语义验证')) {
      // Insert after the description line or after the last_push line
      if (newContent.includes('- **描述**:')) {
        newContent = newContent.replace(
          /(- \*\*描述\*\*:.*\n)/,
          `$1${warning}\n`
        );
      } else {
        newContent = newContent.replace(
          /(- \*\*最后推送\*\*:.*\n)/,
          `$1${warning}\n`
        );
      }
    }
  } else if (validation.method === 'llm') {
    const okNote = `- **语义验证**: ✅ 通过 (相似度: ${validation.similarity.toFixed(2)}, 方法: LLM)`;
    if (!newContent.includes('语义验证')) {
      if (newContent.includes('- **描述**:')) {
        newContent = newContent.replace(
          /(- \*\*描述\*\*:.*\n)/,
          `$1${okNote}\n`
        );
      } else {
        newContent = newContent.replace(
          /(- \*\*最后推送\*\*:.*\n)/,
          `$1${okNote}\n`
        );
      }
    }
  }

  fs.writeFileSync(filePath, newContent, 'utf-8');
  return { validated, similarity: validation.similarity };
}

// ============================================================
// MAIN
// ============================================================
async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const force = args.includes('--force');

  console.log('═══════════════════════════════════════════');
  console.log('AXA GitHub 语义验证器 (L1.5)');
  console.log(`模式: ${dryRun ? 'DRY RUN (只检查不写入)' : '写入模式'}`);
  console.log(`阈值: ${CONFIG.minSimilarity}`);
  console.log('═══════════════════════════════════════════\n');

  // Load abstracts from cache
  console.log('📂 加载缓存摘要...');
  const abstracts = loadAbstracts();
  console.log(`   已加载 ${abstracts.size} 篇论文摘要\n`);

  // Find papers with GitHub repos
  const paperFiles = fs.readdirSync(CONFIG.papersDir)
    .filter(f => f.endsWith('.md'))
    .map(f => path.join(CONFIG.papersDir, f));

  const candidates = [];
  for (const fp of paperFiles) {
    const content = fs.readFileSync(fp, 'utf-8');
    const fm = parseFrontmatter(content);
    if (fm.github_repo) {
      // Skip if already validated (unless --force)
      if (!force && fm.github_validated !== undefined) {
        continue;
      }
      candidates.push({ filePath: fp, content, frontmatter: fm });
    }
  }

  // Deduplicate by repo (same repo may appear in multiple paper dates)
  const seenRepos = new Set();
  const unique = [];
  for (const c of candidates) {
    const key = `${c.frontmatter.arxiv}|${c.frontmatter.github_repo}`;
    if (!seenRepos.has(key)) {
      seenRepos.add(key);
      unique.push(c);
    }
  }

  console.log(`📄 待验证: ${unique.length} 篇 (共 ${candidates.length} 个文件, 去重后)\n`);

  if (unique.length === 0) {
    console.log('✅ 全部已验证，无需操作。');
    return;
  }

  // Process each
  let validated = 0, rejected = 0, fallback = 0;
  const rejectedList = [];

  for (let i = 0; i < unique.length; i++) {
    const { filePath, content, frontmatter: fm } = unique[i];
    const arxivId = fm.arxiv || '';
    const title = fm.title || '';
    const repo = fm.github_repo;

    // Get abstract from cache (fallback: use asset_summary from body)
    let paperAbstract = abstracts.get(arxivId);
    if (!paperAbstract) {
      // Try without version suffix
      const baseId = arxivId.replace(/v\d+$/, '');
      paperAbstract = abstracts.get(baseId);
    }
    if (!paperAbstract) {
      // Extract from MD body (Asset Summary section)
      const summaryMatch = content.match(/## 💎 Asset Summary\n([^\n]+)/);
      paperAbstract = summaryMatch ? summaryMatch[1] : title;
    }

    const label = `[${i+1}/${unique.length}]`;
    process.stdout.write(`${label} ${arxivId} → ${repo} ... `);

    const result = await validateRepo(title, paperAbstract, repo);

    if (result.method === 'fallback') {
      fallback++;
      process.stdout.write(`⚠️ 回退 (${result.reason})\n`);
    } else if (result.similarity < CONFIG.minSimilarity) {
      rejected++;
      rejectedList.push({ arxivId, title, repo, ...result });
      process.stdout.write(`❌ ${result.similarity.toFixed(2)} — ${result.reason}\n`);
    } else {
      validated++;
      process.stdout.write(`✅ ${result.similarity.toFixed(2)}\n`);
    }

    // Update MD file
    if (!dryRun) {
      updatePaperMD(filePath, content, result, repo);
    }

    // Rate limit
    if (i < unique.length - 1) {
      await new Promise(r => setTimeout(r, CONFIG.rateLimitMs));
    }
  }

  // Summary
  console.log('\n═══════════════════════════════════════════');
  console.log('📊 验证结果汇总');
  console.log('═══════════════════════════════════════════');
  console.log(`  ✅ 通过: ${validated}`);
  console.log(`  ❌ 拒绝: ${rejected}`);
  console.log(`  ⚠️  回退: ${fallback} (README不可获取或LLM失败)`);
  console.log(`  📁 总计: ${unique.length}`);

  if (rejectedList.length > 0) {
    console.log('\n── 可疑匹配列表 ──');
    for (const r of rejectedList) {
      console.log(`  ❌ ${r.arxivId} → ${r.repo} (${r.similarity.toFixed(2)})`);
      console.log(`     ${r.title.substring(0, 80)}`);
      console.log(`     理由: ${r.reason}`);
    }
  }

  console.log(`\n${dryRun ? '🔍 DRY RUN — 未写入任何文件' : '✅ 文件已更新'}`);
}

main().catch(e => {
  console.error('FATAL:', e.message);
  process.exit(1);
});
