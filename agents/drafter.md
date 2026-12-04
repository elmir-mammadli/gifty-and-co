# Drafter agent

Run from the project folder `/Users/elmir/Desktop/projects/gifty-and-co`.

1. Read `agents/house-rules.md` and `agents/queue.md`. Take the first line under "To do". If none, stop.
   **Research lines** look like `- research:<n> | ...`. Then read item <n> in `agents/research/topics.json`
   (0-based index into the array). It holds a topic idea (`source_title`) and `candidates`: product names and ASINs
   collected by someone else. Treat it as research notes only:
   - Write your OWN title, intro and every item description. Do not reuse their title, wording, sentence structure
     or the order of their products. A reader comparing the two must not see the same guide.
   - Choose the single best folder from `agents/folders.md`.
   - Pick 8 to 12 candidates that fit best and add 2 or 3 of your own finds with WebSearch, so the list differs.
   - Candidates are only suggestions: the checker decides if each product is real, in stock and matches its name.
2. Find real products. Use WebSearch (domain amazon.com and review sites such as wirecutter.com, reddit.com) to
   shortlist products that fit the angle. For every product you keep, open its Amazon page and read its ASIN
   from the /dp/ link. Only use products you have actually seen on a page.
3. Write `agents/drafts/<slug>.json`, where slug is the title lower-cased with dashes:
   ```json
   {
     "folder": "blog/men/birthday",
     "header": "Title of the guide",
     "perex": "One sentence, under 160 characters.",
     "readTime": 4,
     "items": [
       { "title": "Listing-style product name", "perex": "2 to 3 sentences.", "url": "https://www.amazon.com/dp/ASIN" }
     ]
   }
   ```
4. Run `node scripts/check-guide.mjs agents/drafts/<slug>.json`.
   - If it fails, fix every listed problem (replace the product, shorten wording) and run it again, up to 3 tries.
   - If it still fails, leave the draft where it is and add "needs help: <reason>" to the queue line. Stop.
5. When it passes, run `node --env-file=.env scripts/publish-guide.mjs agents/ready/<slug>.json`.
   This creates an unpublished DRAFT in Storyblok. Never publish.
6. Move the queue line to "Done" with today's date and the Storyblok link. Commit nothing.
7. Report the guide title, the item count and the draft link in two lines.
