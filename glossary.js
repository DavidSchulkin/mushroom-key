/* Field glossary. `match` lists the phrases that become tappable in key text (longest wins). */
'use strict';

const S = (body, vb = '0 0 200 140') =>
  `<svg viewBox="${vb}" class="gfig" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

/* Shared drawings: side view of a mushroom, labelled with an arrow to the feature. */
const ARROW = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}" class="ga"/><circle cx="${x2}" cy="${y2}" r="3.5" class="gdot"/>`;
const LABEL = (x, y, t) => `<text x="${x}" y="${y}" class="gl">${t}</text>`;
const CAP = `<path d="M40 60 Q100 0 160 60 Z"/>`;
const STALK = `<path d="M90 60 L88 120 M110 60 L112 120"/>`;

const FIG = {
  volva: S(`${CAP}${STALK}<path d="M78 112 Q74 132 100 134 Q126 132 122 112 Q116 104 112 118 M78 112 Q84 104 88 118" class="hl"/>${ARROW(150, 110, 121, 118)}${LABEL(150, 104, 'volva')}`),
  ring: S(`${CAP}${STALK}<path d="M88 76 Q78 88 82 92 L118 92 Q122 88 112 76" class="hl"/>${ARROW(150, 100, 118, 88)}${LABEL(146, 116, 'ring')}`),
  partialveil: S(`<path d="M40 60 Q100 0 160 60"/><path d="M40 60 Q100 74 160 60" class="hl"/><path d="M90 66 L88 125 M110 66 L112 125"/>${ARROW(170, 90, 140, 66)}${LABEL(150, 108, 'veil over gills')}`),
  patches: S(`${CAP}${STALK}<path d="M70 35 l8 -2 l-2 8 Z M100 22 l9 0 l-4 8 Z M126 36 l8 2 l-6 6 Z M88 44 l7 -1 l-2 7 Z" class="hl"/>${ARROW(170, 20, 133, 39)}${LABEL(150, 14, 'patches')}`),
  free: S(`<path d="M20 60 Q100 -10 180 60 L20 60"/><path d="M30 60 Q60 72 86 60" class="hl"/><path d="M114 60 Q140 72 170 60" class="hl"/><path d="M90 60 L90 130 M110 60 L110 130"/>${ARROW(132, 104, 112, 63)}${LABEL(116, 122, 'gap: free')}`),
  attached: S(`<path d="M20 60 Q100 -10 180 60 L20 60"/><path d="M30 60 Q60 74 90 72" class="hl"/><path d="M110 72 Q140 74 170 60" class="hl"/><path d="M90 60 L90 130 M110 60 L110 130"/>${ARROW(140, 104, 112, 72)}${LABEL(118, 122, 'joined')}`),
  decurrent: S(`<path d="M20 50 Q100 0 180 50"/><path d="M20 50 Q70 56 92 100" class="hl"/><path d="M180 50 Q130 56 108 100" class="hl"/><path d="M92 100 L92 132 M108 100 L108 132"/>${ARROW(140, 112, 122, 80)}${LABEL(118, 130, 'runs down')}`),
  primitive: S(`<path d="M20 40 Q60 70 60 120 M50 40 Q74 70 72 120 M80 40 Q88 70 84 120" stroke-width="6"/><path d="M38 70 L66 76 M66 92 L78 94" stroke-width="2.5"/><path d="M120 40 L120 120 M134 40 L134 120 M148 40 L148 120 M162 40 L162 120" stroke-width="1.5"/>${LABEL(14, 136, 'blunt, forked')}${LABEL(116, 136, 'thin blades')}`),
  pores: S(`<rect x="20" y="20" width="160" height="100" rx="10"/>${Array.from({ length: 24 }, (_, i) => `<circle cx="${38 + (i % 6) * 25}" cy="${38 + Math.floor(i / 6) * 22}" r="7" class="hl"/>`).join('')}`),
  spines: S(`<path d="M30 50 Q100 0 170 50 Z"/>${Array.from({ length: 10 }, (_, i) => `<path d="M${42 + i * 13} 50 L${44 + i * 13} 68" class="hl"/>`).join('')}<path d="M92 68 L90 125 M108 68 L110 125"/>${ARROW(160, 100, 155, 64)}${LABEL(140, 118, 'spines')}`),
  sporeprint: S(`<path d="M20 120 L180 120"/><path d="M50 100 Q100 30 150 100 Z"/><ellipse cx="100" cy="112" rx="46" ry="5" class="hl"/>${LABEL(20, 136, 'cap gills-down on paper')}`),
  chalk: S(`<path d="M40 70 L40 110 L92 110 L96 96 L88 86 L94 76 L90 70 Z"/><path d="M110 70 L106 76 L112 86 L104 96 L108 110 L160 110 L160 70 Z"/>${LABEL(46, 132, 'clean, crumbly snap')}`),
  fibrous: S(`<path d="M40 70 L40 110 L92 110 M40 70 L92 70"/><path d="M92 74 L104 70 M92 82 L106 84 M92 92 L104 90 M92 104 L106 108" class="hl"/><path d="M160 70 L160 110 L110 110 M160 70 L110 70"/>${LABEL(52, 132, 'stringy fibers')}`),
  sporecase: S(`<path d="M100 22 C150 22 160 80 140 108 Q100 124 60 108 C40 80 50 22 100 22 Z"/><path d="M100 40 C130 40 136 80 124 100 Q100 110 76 100 C64 80 70 40 100 40 Z" class="hl"/>${LABEL(36, 136, 'cut: solid white inside')}`),
  amanitabutton: S(`<path d="M100 18 C150 18 160 80 140 108 Q100 124 60 108 C40 80 50 18 100 18 Z"/><path d="M62 62 Q100 24 138 62 Z M92 62 L92 104 M108 62 L108 104" class="hl"/>${LABEL(26, 136, 'cap + gills outline = Amanita')}`),
};

const GLOSSARY = [
  { id: 'gills', term: 'Gills', match: ['gills', 'gill'], def: 'Thin, knife-like blades radiating from the stalk on the underside of the cap. Spores form on them.', fig: 'attached' },
  { id: 'volva', term: 'Volva', match: ['volva', 'sack at the base', 'sack at the stalk base', 'a sack'], def: 'A cup, sack, collar or scaly rings at the very base of the stalk, left by the universal veil. Often buried: dig the whole base out. A key Amanita feature.', fig: 'volva', warn: 'A volva is the classic sign of deadly Amanitas. Always dig up the base.' },
  { id: 'uveil', term: 'Universal veil', match: ['wrapped in a veil', 'universal veil'], def: 'A membrane that wraps the whole young mushroom like an egg. As it grows, the veil tears, leaving a volva at the base and often patches or warts on the cap.', fig: 'amanitabutton' },
  { id: 'pveil', term: 'Partial veil', match: ['veil'], def: 'A membrane stretching from the cap edge to the stalk, covering the young gills. When the cap opens it tears, often leaving a ring on the stalk.', fig: 'partialveil' },
  { id: 'ring', term: 'Ring (annulus)', match: ['ring', 'ring zone'], def: 'A skirt, collar or band on the stalk: what is left of the partial veil. Can be fragile and fall off in older mushrooms, so check young ones too.', fig: 'ring' },
  { id: 'patches', term: 'Cap patches or warts', match: ['patches', 'flakes'], def: 'Bits of universal veil left on top of the cap. They can wash off in rain, so their absence proves nothing.', fig: 'patches' },
  { id: 'free', term: 'Free gills', match: ['free from the stalk', 'free'], def: 'Gills that stop short of the stalk, leaving a small gap. Look at a cap cut in half.', fig: 'free' },
  { id: 'attached', term: 'Attached gills', match: ['gills attached', 'attached'], def: 'Gills that join the stalk at their inner ends.', fig: 'attached' },
  { id: 'decurrent', term: 'Running down the stalk (decurrent)', match: ['running down the stalk', 'run down the stalk', 'down the stalk'], def: 'Gills or ridges that continue down onto the stalk instead of ending where they meet it.', fig: 'decurrent' },
  { id: 'primitive', term: 'Primitive gills (false gills)', match: ['primitive', 'cross-veined', 'cross-veins', 'forked'], def: 'Thick, blunt, shallow ridges that fork and are often linked by cross-veins, as in chanterelles. Compare true gills: thin, sharp-edged blades you could slice with.', fig: 'primitive' },
  { id: 'bladelike', term: 'Bladelike gills', match: ['bladelike', 'thin-edged'], def: 'True gills: thin, sharp-edged and knife-like, separate from one another.', fig: 'primitive' },
  { id: 'pores', term: 'Pores and tubes', match: ['pores', 'tubes', 'tube layer', 'pore'], def: 'A spongy layer of tightly packed tubes under the cap; the tube openings look like tiny holes. A hand lens helps.', fig: 'pores' },
  { id: 'spines', term: 'Spines or teeth', match: ['spines', 'teeth'], def: 'Soft, downward-hanging points under the cap, like tiny icicles, instead of gills or pores. Hedgehogs have these.', fig: 'spines' },
  { id: 'sporeprint', term: 'Spore print', match: ['spore print', 'spores'], def: 'Cut off the stalk and set the cap gills-down on paper half white, half black. Cover with a cup and wait 2 to 12 hours. The dust left behind shows the true spore color, which gill color alone can hide.', fig: 'sporeprint' },
  { id: 'chalk', term: 'Chalk-like (brittle) break', match: ['chalk', 'brittle', 'snaps'], def: 'The stalk snaps cleanly and crumbles like chalk or an apple, with no stringy fibers. Typical of Russulas and milk caps.', fig: 'chalk' },
  { id: 'fibrous', term: 'Fibrous break', match: ['fibers', 'fibrous'], def: 'The stalk tears with stringy fibers, like string cheese or celery, instead of snapping cleanly.', fig: 'fibrous' },
  { id: 'latex', term: 'Milk (latex)', match: ['milk or juice', 'milk', 'latex'], def: 'Liquid that beads up where the gills or flesh are cut, in milk caps. Note its color and whether it changes color after a few minutes.' },
  { id: 'sporecase', term: 'Spore case', match: ['spore case'], def: 'A round to oval ball that is solid and white inside when young and fills with spore dust when old, like puffballs. Always cut it in half top to bottom.', fig: 'sporecase', warn: 'If a cut "puffball" shows the outline of a cap and gills inside, it is an Amanita button. Deadly.' },
  { id: 'button', term: 'Button', match: ['buttons', 'button'], def: 'A young, unopened mushroom. Amanita buttons can look like puffballs until cut in half.', fig: 'amanitabutton' },
  { id: 'bracket', term: 'Shelf or bracket', match: ['bracket', 'shelf'], def: 'A fruiting body growing sideways out of wood like a shelf, usually without a central stalk.' },
  { id: 'handlens', term: 'Hand lens', match: ['hand lens'], def: 'A small magnifier, usually 10x, for seeing pores, gill edges and fine hairs.' },
  { id: 'scabers', term: 'Scabers', match: ['scabers'], def: 'Small, rough, dark tufts dotting the stalk of Leccinum boletes, like coarse pepper.' },
  { id: 'netted', term: 'Net (reticulation)', match: ['netted', 'white net', 'red net', 'no net'], def: 'A raised, lace-like net pattern on the upper stalk of some boletes. Rub a thumb over it: it feels slightly ridged.' },
  { id: 'grooved', term: 'Grooved margin (striate)', match: ['grooved'], def: 'Fine parallel lines or grooves around the cap edge, like the spokes of a wheel. In Amanitas it helps separate grisettes and the coccora from the death cap.' },
  { id: 'stalk', term: 'Stalk (stipe)', match: [], def: 'The stem that holds up the cap.' },
];

const GLOSS_BY_ID = Object.fromEntries(GLOSSARY.map(g => [g.id, g]));
