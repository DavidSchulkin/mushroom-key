"""Build keys/dc.json from the fragment files in keys/dc-src/.

Each fragment has "nodes" (question screens), optional raw "endings", and compact "species"
keyed by the California Fungi page name (Genus_species). An option's "next" of "sp:Genus_species"
points at that species card. Book pages come from arora-pages.json (Arora 1991 page numbers listed
on each California Fungi species page) unless a species gives "pages".
Run: python3 keys/dc-src/build.py
"""
import json, glob, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'dc.json')
pages = json.load(open(os.path.join(HERE, 'arora-pages.json')))
BADGES = {
  "target": {"label": "Target edible", "desc": "One of the species you harvest."},
  "edible": {"label": "Edible", "desc": "Rated edible by the sources below."},
  "caution": {"label": "Experts only", "desc": "Edible per the sources, but easy to confuse with something dangerous."},
  "inedible": {"label": "Not edible", "desc": "Bitter, tough, unknown, or not recommended."},
  "toxic": {"label": "Toxic", "desc": "Causes poisoning."},
  "deadly": {"label": "Deadly", "desc": "Can kill."},
}
nodes, endings, sources, species = {}, {}, {}, {}
for f in sorted(glob.glob(os.path.join(HERE, '*.json'))):
    if f.endswith('arora-pages.json'): continue
    d = json.load(open(f))
    for k, v in d.get('nodes', {}).items():
        assert k not in nodes, f'duplicate node {k}'; nodes[k] = v
    for k, v in d.get('endings', {}).items():
        assert k not in endings, f'duplicate ending {k}'; endings[k] = v
    sources.update(d.get('sources', {}))
    for k, v in d.get('species', {}).items():
        assert k not in species, f'duplicate species {k}'; species[k] = v

def norm(s): return ' '.join(re.sub(r'[^a-z ]', ' ', s.lower()).split()[:2])
index = {}
for k, v in species.items():
    sci = v.get('sci') or k.replace('_', ' ')
    index[k] = 'sp_' + k; index[norm(sci)] = 'sp_' + k
for k, v in endings.items():
    if v.get('sci'): index.setdefault(norm(v['sci']), k)

for k, v in species.items():
    sci = v.get('sci') or k.replace('_', ' ')
    pg = v.get('pages') or pages.get(k)
    assert pg, f'no book pages for {k}'
    sid = 'caf_' + k
    sources[sid] = {"t": f"California Fungi: {sci}", "u": f"https://www.mykoweb.com/CAF/species/{k}.html"}
    e = {"kind": "species", "badge": v['badge'], "name": v.get('name') or sci, "sci": sci, "pages": pg,
         ("features" if v['badge'] in ('toxic', 'deadly') else "checklist"): v['features']}
    for opt in ('note', 'lookalikes', 'danger'):
        if opt in v: e[opt] = v[opt]
    e['src'] = [sid] + v.get('src', [])
    endings['sp_' + k] = e

def badge_of(eid): return endings[eid].get('badge', 'inedible')
for k, e in endings.items():
    for l in e.get('lookalikes', []):
        if 'ref' in l:
            r = l.pop('ref'); eid = index.get(r) or index.get(norm(r.replace('_', ' ')))
            assert eid, f'{k}: unknown lookalike ref {r}'
            t = endings[eid]; l['name'] = t['name']; l['sci'] = t.get('sci', ''); l['level'] = badge_of(eid)
            if l['name'] == l['sci']: l['sci'] = ''
        l['level'] = {'target': 'edible'}.get(l['level'], l['level'])
        assert l['level'] in BADGES, (k, l)
    for s in e.get('src', []): assert s in sources, (k, s)
    if e.get('badge'): assert e['badge'] in BADGES, (k, e['badge'])

for n in nodes.values():
    for o in n['options']:
        if o['next'].startswith('sp:'): o['next'] = 'sp_' + o['next'][3:]
start = 'root'
seen, stack = set(), [start]
while stack:
    x = stack.pop()
    if x in seen: continue
    seen.add(x)
    if x in nodes: stack += [o['next'] for o in nodes[x]['options']]
    else: assert x in endings, f'dangling target {x}'
unused = sorted(set(nodes) | set(endings) - seen)
unused = [u for u in set(nodes) | set(endings) if u not in seen]
if unused: print('pruning unreachable:', ', '.join(sorted(unused)), file=sys.stderr)
nodes = {k: v for k, v in nodes.items() if k in seen}
endings = {k: v for k, v in endings.items() if k in seen}
used_src = {s for e in endings.values() for s in e.get('src', [])}
out = {"id": "dc", "title": "David/Claude key",
       "subtitle": "Arora's quick key carried down to species for Northern California",
       "start": start, "badges": BADGES, "nodes": nodes,
       "sources": {k: v for k, v in sorted(sources.items()) if k in used_src}, "endings": endings}
json.dump(out, open(OUT, 'w'), indent=1, ensure_ascii=False)
sp = [e for e in endings.values() if e.get('kind') == 'species']
print(f'{len(nodes)} questions, {len(sp)} species cards, {len(endings) - len(sp)} other endings')
