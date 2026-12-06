#!/usr/bin/env python3
"""
Reorder the "To do" part of agents/queue.md so audiences take turns:
men, women, kids, anyone, men, women, kids, anyone ... with a pets topic only every 10th slot.
Lines that are not research:<n> stay at the top in their current order.
  python3 scripts/reorder-queue.py            # rewrite the queue (keeps queue.md.bak)
  python3 scripts/reorder-queue.py --dry-run  # print the first 30 and the counts
  python3 scripts/reorder-queue.py --first christmas,stocking,santa   # those topics go first, still taking turns
"""
import json, re, sys, shutil, collections
from pathlib import Path

root = Path(__file__).resolve().parent.parent
queue_path = root / 'agents/queue.md'
topics = json.loads((root / 'agents/research/topics.json').read_text())

def words(s): return set(re.findall(r"[a-z]+", s.lower().replace('’', "'").replace("'s", '')))
MEN = {'him', 'men', 'man', 'dad', 'dads', 'father', 'fathers', 'husband', 'husbands', 'boyfriend', 'boyfriends', 'groom', 'groomsmen', 'guy', 'guys', 'grandpa', 'brother', 'son', 'mens'}
WOMEN = {'her', 'women', 'woman', 'mom', 'moms', 'mother', 'mothers', 'wife', 'wives', 'girlfriend', 'girlfriends', 'bride', 'bridesmaid', 'bridesmaids', 'sister', 'grandma', 'daughter', 'lady', 'ladies', 'womens', 'bachelorette'}
KIDS = {'kid', 'kids', 'boy', 'boys', 'girl', 'girls', 'baby', 'babies', 'toddler', 'toddlers', 'teen', 'teens', 'tween', 'tweens', 'child', 'children', 'newborn', 'toys', 'toy', 'preschool'}
PETS = {'dog', 'dogs', 'cat', 'cats', 'pet', 'pets', 'puppy', 'horse', 'horses', 'animal', 'animals'}

def audience(t):
    cat = (t.get('source_category') or '').lower()
    if 'animal' in cat: return 'pets'
    if any(k in cat for k in ('for men', 'for dad', 'fathers day')): return 'men'
    if any(k in cat for k in ('for women', 'for mom')): return 'women'
    if any(k in cat for k in ('boys', 'girls', 'kids', 'teens')): return 'kids'
    w = words(t['source_title'])
    if re.search(r'\b\d+\s*year\s*old', t['source_title'], re.I) or w & KIDS: return 'kids'
    if w & MEN and not w & WOMEN: return 'men'
    if w & WOMEN and not w & MEN: return 'women'
    if w & PETS: return 'pets'
    return 'anyone'

text = queue_path.read_text()
head, rest = text.split('## To do', 1)
todo, done = rest.split('## Done', 1)
lines = [l for l in todo.split('\n') if l.startswith('- ')]
other = [l for l in lines if not re.match(r'- research:\d+', l)]
groups = collections.defaultdict(list)
for l in lines:
    m = re.match(r'- research:(\d+)', l)
    if m: groups[audience(topics[int(m.group(1))])].append(l)

THEMES = ['anniversary', 'birthday', 'christmas', 'valentine', 'wedding', 'easter', 'halloween', 'father', 'mother',
          'graduation', 'retirement', 'baby', 'funny', 'coffee', 'wine', 'beer', 'book', 'game', 'teacher', 'nurse']
def theme(line):
    title = topics[int(re.match(r'- research:(\d+)', line).group(1))]['source_title'].lower()
    return next((t for t in THEMES if t in title), 'other')

# Inside each audience, take turns between themes so one occasion never fills a whole week
for a, items in groups.items():
    by = collections.OrderedDict()
    for l in items: by.setdefault(theme(l), []).append(l)
    mixed = []
    while any(by.values()):
        for k in list(by):
            if by[k]: mixed.append(by[k].pop(0))
    groups[a] = mixed

order = ['men', 'women', 'kids', 'anyone']

def rotate(groups):
    out, slot = [], 0
    while any(groups.values()):
        slot += 1
        pick = 'pets' if slot % 10 == 0 and groups['pets'] else None
        if not pick:
            live = [a for a in order if groups[a]]
            pick = live[(slot - 1) % len(live)] if live else 'pets'
        out.append(groups[pick].pop(0))
    return out

first_words = []
if '--first' in sys.argv:
    first_words = [w.strip().lower() for w in sys.argv[sys.argv.index('--first') + 1].split(',') if w.strip()]
def is_first(line):
    title = topics[int(re.match(r'- research:(\d+)', line).group(1))]['source_title'].lower()
    return any(w in title for w in first_words)
front = collections.defaultdict(list, {a: [l for l in ls if is_first(l)] for a, ls in groups.items()})
back = collections.defaultdict(list, {a: [l for l in ls if not is_first(l)] for a, ls in groups.items()})
front_out = rotate(front)
out = front_out + rotate(back)
if first_words: print('moved to the front:', len(front_out))

counts = collections.Counter(audience(topics[int(re.match(r'- research:(\d+)', l).group(1))]) for l in out)
print('per audience:', dict(counts), '| other lines kept on top:', len(other))
if '--dry-run' in sys.argv:
    for l in out[:30] if not first_words else out[:len(front_out) + 2]:
        n = int(re.match(r'- research:(\d+)', l).group(1))
        print(f"{audience(topics[n]):7} {n:5} {topics[n]['source_title'][:70]}")
    sys.exit(0)
shutil.copy(queue_path, queue_path.with_suffix('.md.bak'))
first = todo.split('\n- ', 1)[0].rstrip('\n')
queue_path.write_text(head + '## To do' + first + '\n' + '\n'.join(other + out) + '\n\n## Done' + done)
print('queue rewritten,', len(other) + len(out), 'lines in To do')
