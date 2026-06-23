"""Convert AXA paper files from table format to YAML frontmatter.

Before:
  # arxiv_id: Title
  ## 评分速览
  | 维度 | 分数 |
  | 能力变化 | 50/100 |
  ...
  - **日期**: 2026-06-11

After:
  ---
  arxiv: "id"
  title: "..."
  创业可行性: 65
  能力变化: 50
  工程鸿沟: 55
  综合信号: 55
  日期: 2026-06-11
  ...
  ---
  # Title
  (content...)

Also renames files: {创业}_{能力}_{工程}_{综合}__{日期}__{title}.md
"""
import re
from pathlib import Path

PAPERS = Path(r"D:\Brain\AXA(ArXiv）\Papers")


def convert_file(filepath: Path, dry_run: bool = True) -> tuple[bool, str, str]:
    content = filepath.read_text(encoding="utf-8")
    lines = content.split("\n")

    # Extract title from line 1: "# arxiv_id: Title"
    title_match = re.match(r'^#\s+(\S+)\s*:\s*(.*)', lines[0])
    if not title_match:
        return False, "", ""
    arxiv_id = title_match.group(1)
    title = title_match.group(2).strip()

    # Extract scores from table
    scores = {}
    for i, line in enumerate(lines):
        for dim in ["能力变化", "工程鸿沟", "创业可行性", "综合信号"]:
            m = re.search(rf'\*\*{dim}\*\*\s*\|\s*(\d+)/100', line)
            if m:
                scores[dim] = int(m.group(1))

    # Extract metadata
    meta = {}
    meta_pairs = [
        ("日期", "日期"),
        ("URL", "url"),
        ("分类", "分类"),
        ("研究类型", "研究类型"),
        ("领域标签", "领域"),
        ("能力标签", "能力"),
        ("问题类型", "问题"),
    ]
    for i, line in enumerate(lines[:20]):
        for key, tag in meta_pairs:
            m = re.search(rf'-\s*\*\*{key}\*\*:\s*(.*)', line)
            if m and tag not in meta:
                meta[tag] = m.group(1).strip()

    # Build YAML frontmatter
    fm_lines = ["---"]
    fm_lines.append(f'arxiv: "{arxiv_id}"')
    fm_lines.append(f'title: "{title}"')
    for dim in ["创业可行性", "能力变化", "工程鸿沟", "综合信号"]:
        if dim in scores:
            fm_lines.append(f"{dim}: {scores[dim]}")
    fm_lines.append(f'日期: "{meta.get("日期", "")}"')
    for tag in ["url", "分类", "研究类型", "领域", "能力", "问题"]:
        if tag in meta and meta[tag]:
            fm_lines.append(f'{tag}: "{meta[tag]}"')
    fm_lines.append("---")

    # Build new body — remove the old table and metadata section
    body_start = 0
    for i, line in enumerate(lines):
        if line.startswith("##") and "评分速览" not in line and body_start == 0:
            body_start = i
            break
    if body_start == 0:
        # Fallback: find first non-table, non-metadata section
        for i, line in enumerate(lines[1:], 1):
            if line.startswith("##") and "评分" not in line:
                body_start = i
                break
        if body_start == 0:
            body_start = 15  # default skip

    new_body = "\n".join(lines[body_start:]).strip()
    new_content = "\n".join(fm_lines) + "\n\n" + new_body + "\n"

    if dry_run:
        return True, filepath.name, ""

    filepath.write_text(new_content, encoding="utf-8")

    # Rename file: put 创业可行性 first
    if scores:
        sr = scores.get("创业可行性", 0)
        cs = scores.get("能力变化", 0)
        eg = scores.get("工程鸿沟", 0)
        fs = scores.get("综合信号", 0)
        date = meta.get("日期", "")
        # Extract title slug from old filename
        old_stem = filepath.stem
        # Find title part (after date)
        parts = old_stem.split("__")
        title_part = parts[-1] if len(parts) > 1 else old_stem

        if date:
            new_stem = f"{sr:02d}_{cs:02d}_{eg:02d}_{fs:02d}__{date}__{title_part}"
        else:
            new_stem = f"{sr:02d}_{cs:02d}_{eg:02d}_{fs:02d}__{title_part}"
        new_path = filepath.with_stem(new_stem)
        try:
            filepath.rename(new_path)
        except Exception:
            pass

    return True, filepath.name, new_content[:100]


if __name__ == "__main__":
    import sys
    dry_run = "--execute" not in sys.argv

    count = 0
    for f in sorted(PAPERS.glob("*.md")):
        ok, old, preview = convert_file(f, dry_run=dry_run)
        if ok:
            count += 1
            if dry_run and count <= 5:
                print(f"  {old}")
                print(f"  → frontmatter: {preview[:120]}...")
                print()

    print(f"\n  Papers: {count}")
    if dry_run:
        print("  (DRY RUN — use --execute to actually convert)")
