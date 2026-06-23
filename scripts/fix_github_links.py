"""Fix existing papers: change github field to Obsidian-clickable format."""
import re
from pathlib import Path

papers = Path(r'D:\Brain\AXA-ArXiv\Papers')
fixed = 0
for f in papers.glob('*.md'):
    content = f.read_text(encoding='utf-8')
    fm_text = content.split('---')[1]
    # Skip if already in link format or no github
    if 'github: "[[' not in content and 'github: "' not in fm_text:
        continue
    if 'github: "[' in content:
        continue

    repo_match = re.search(r'github:\s*"(.+?)"', fm_text)
    url_match = re.search(r'github_url:\s*"(.+?)"', fm_text)
    stars_match = re.search(r'github_stars:\s*(\d+)', fm_text)
    active_match = re.search(r'github_active:\s*(true|false)', fm_text)

    if repo_match and url_match:
        repo = repo_match.group(1)
        url = url_match.group(1)
        stars = stars_match.group(1) if stars_match else '0'
        active = active_match.group(1) if active_match else 'false'

        new_fm = re.sub(r'github:\s*".*?"\n', '', fm_text)
        new_fm = re.sub(r'github_url:\s*".*?"\n', '', new_fm)
        new_fm = re.sub(r'github_last_push:\s*".*?"\n', '', new_fm)
        new_fm = re.sub(r'github_stars:\s*\d+\n', '', new_fm)
        new_fm = re.sub(r'github_active:\s*(?:true|false)\n', '', new_fm)

        new_fm += f'github: "[{repo}]({url})"\n'
        new_fm += f'github_stars: {stars}\n'
        new_fm += f'github_active: {active}\n'

        new_content = '---' + new_fm + '---' + content.split('---', 2)[2]
        f.write_text(new_content, encoding='utf-8')
        fixed += 1
        print(f'Fixed: {f.name[:60]}...')

print(f'Done: {fixed} papers fixed')
