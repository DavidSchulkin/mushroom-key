# Mushroom Key

An offline iPhone web app that steps through David Arora's quick keys (from *All That the Rain Promises and More*) one question at a time and ends at the book's page range, shown from your own photos of the book.

- Install: open the GitHub Pages link in Safari → Share → Add to Home Screen. Open it once while online; after that it works with no signal.
- Book page photos are stored only on the phone (IndexedDB). They are never part of this repository.
- Safety: the key narrows a mushroom down to a group. It never confirms that anything is safe to eat.

## Two keys

- **Arora quick key** (`keys/arora.json`): the book's quick keys as printed, ending at page ranges.
- **David/Claude key** (`keys/dc.json`): starts with a death cap gate (dig up and slice), adds a spore print step with a "not printed yet" route and a puffball slice check, splits morels from false morels, and goes to species level for chanterelles, candy caps, and hedgehogs (plus lion's mane, bear's head, black trumpet, yellowfoot, bleeding milk cap). Each species card has a must-have checklist, toxic lookalikes, a badge (Target edible, Learning, Toxic, Deadly), the book pages, and links to its sources. Groups not built yet still end at Arora's page range.
