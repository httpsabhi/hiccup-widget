## Tiny by design

| | Size |
|---|---|
| `widget.js` (minified, gzip) | **~21 KB** (<22 KB budget, enforced in CI) |
| `html2canvas-pro` | lazy-loaded only when someone takes a screenshot |
| `rrweb` (session replay) | lazy-loaded only if you opt in with `data-record="true"` |

The widget adds no weight to your first paint beyond that one script. Shadow DOM keeps its styles out of your page.

Check it yourself: `node scripts/check-widget-size.mjs widget.js`