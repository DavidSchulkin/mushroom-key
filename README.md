# Mushroom Key

An offline iPhone web app that steps through David Arora's quick keys (from *All That the Rain Promises and More*) one question at a time and ends at the book's page range, shown from your own photos of the book.

- Install: open the GitHub Pages link in Safari → Share → Add to Home Screen. Open it once while online; after that it works with no signal.
- Book page photos are stored only on the phone (IndexedDB). They are never part of this repository.
- Safety: the key narrows a mushroom down to a group. It never confirms that anything is safe to eat.

## Two keys

- **Arora quick key** (`keys/arora.json`): the book's quick keys as printed, ending at page ranges.
- **David/Claude key** (`keys/dc.json`): Arora's key carried down to about 150 Northern California species. Amanitas are keyed out like any other group. Each species card has a checklist, lookalikes, a badge (Target edible, Edible, Experts only, Not edible, Toxic, Deadly), its own page in *All That the Rain Promises and More*, and a link to its California Fungi page.

`keys/dc.json` is generated. Edit the fragments in `keys/dc-src/` and run `python3 keys/dc-src/build.py`. Book page numbers in `arora-pages.json` come from the Arora (1991) references on each California Fungi (MykoWeb) species page.

## Photo credits

Glossary and species photos come from Wikimedia Commons and iNaturalist (research-grade observations, CC BY, CC BY-SA or CC0). Each photo's author, license and source link are listed in `glossary-photos.js` and `species-photos.js`, and shown under the photo in the app.
