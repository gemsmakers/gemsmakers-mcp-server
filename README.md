<!-- mcp-name: io.github.gemsmakers/mcp-server -->
# GemsMakers MCP Server

Find a playable instrument, a browser game or an interactive lab on [GemsMakers](https://gemsmakers.com/). Ask a follow-up about the controls, or combine two interests in one short activity. The server returns direct links for your browser and can run six calculations through the [GemsMakers API](https://gemsmakers.com/developers.php).

**Try this first.** Ask your assistant, “Can I hear a spinning star?” Open the [Pulsar Observatory](https://gemsmakers.com/pulsarstarsounds.php) and compare the rhythms of Vela and the Crab pulsar. Then visit the [Crab Nebula lab](https://gemsmakers.com/pulsar-wind-nebula-crab-synchrotron-lab.php) to explore what powers the glow. What do you hear when radio pulses are mapped to sound?

## Try the six collections

| Collection | Ask your MCP client | Example result |
| --- | --- | --- |
| [Music](https://gemsmakers.com/music.php) | Can I play an oud on my phone and record a loop? | [Virtual Oud](https://gemsmakers.com/virtual-oud.php) |
| [Games](https://gemsmakers.com/gaming.php) | Find the dolphin game and show me its controls. | [Ocean Journey 3D](https://gemsmakers.com/oceanjourney.php) |
| [Space](https://gemsmakers.com/space.php) | Show me how a black hole bends light. | [How Black Holes Work](https://gemsmakers.com/how-black-holes-work/) |
| [Fashion](https://gemsmakers.com/fashion.php) | Where can I check what fits in a handbag? | [Handbag Size & Fit Studio](https://gemsmakers.com/handbag-size-fit-3d/) |
| [Science](https://gemsmakers.com/science.php) | Let me change the cargo to see why a ship floats. | [Ship buoyancy lab](https://gemsmakers.com/how-do-ships-float/) |
| [Archaeology](https://gemsmakers.com/archaeology.php) | Find an ancient instrument I can try. | [Jiahu flute lab](https://gemsmakers.com/jiahu-9000yr-crane-bone-flute-lab.php) |

## Run the review branch

Use Node.js 20 or newer and npm. No API key is required. This branch contains the v2 preview. Installing the public npm package may give you an earlier version.

```sh
git clone --branch v2.0 https://github.com/gemsmakers/gemsmakers-mcp-server.git
cd gemsmakers-mcp-server
npm ci --ignore-scripts
node -p "require('node:path').resolve('index.js')"
```

Copy the path printed by that last command into your client's stdio configuration. For clients using the `mcpServers` format, the entry looks like this.

```json
{
  "mcpServers": {
    "gemsmakers": {
      "command": "node",
      "args": ["/absolute/path/to/gemsmakers-mcp-server/index.js"]
    }
  }
}
```

If your client asks for a command and arguments separately, use `node` and the same absolute path. Start the server from the client. Running `node index.js` in a terminal waits quietly for JSON-RPC messages on stdin.

## Discover and explore

| Tool | Example arguments | What comes back |
| --- | --- | --- |
| `search_tools` | `{"query":"3D oud","limit":3}` | Ranked links, matching terms and available activities or controls |
| `get_tool_details` | `{"url":"https://gemsmakers.com/virtual-oud.php"}` | Available features, steps and FAQs from a known catalog page |
| `find_activities` | `{"category":"music","with_category":"fashion"}` | A rhythm exercise followed by a runway walk at the same tempo |

- Use `music`, `games`, `space`, `fashion`, `science` or `archaeology` as a category. The spelling `archeology` also works. For discovery across collections, omit the category. A space-themed audio studio can live in music.
- Pass short topic words in `query`. Matching uses whole words, selected aliases and topic tags. Results with the best word coverage come first. Omit the query to browse. Supply `next_offset` as the next `offset` until it is null. The default page size is 6, with a maximum of 20.
- Game results omit the FPS settings optimizer and sensitivity converter by default. Set `include_utilities` to `true` to include them. The [arcade feed](https://gemsmakers.com/arcade-feed.json.php) supplies controls for selected titles.
- Choose any two different categories for one of 15 curated activities. Choose one to see its five pairings. Omit both for the full list.
- Read the MCP resource `gemsmakers://collections` for all six directory links and 29 featured starting points. The resource and paired activities work offline. Opening a page requires internet access.

## Calculate

| Tool | Example arguments |
| --- | --- |
| `archaeological_dating` | `{"rd_number":250000}` |
| `bullion_melt` | `{"weight_g":10,"karat":18,"spot_per_oz":2500}` |
| `specific_gravity` | `{"weight_air":10,"weight_water":9}` |
| `watch_beat_math` | `{"bph":28800}` |
| `beam_deflection` | `{"load_n":1000,"length_m":2,"elasticity_gpa":200,"inertia_cm4":100}` |
| `fossil_age_overlap` | `{"taxa":"Scaphites,Belemnitella"}` |

The dating tool accepts a UK Registered Design number, a backstamp, a lozenge class or an assay office with a date letter. The resulting earliest date is an estimate. It cannot establish authenticity or an exact production date. For `beam_deflection`, the existing API field `load_n` means uniform load in **N/m**. Divide a total uniform load in newtons by the span in meters before calling. Engineering examples are for education.

## Data and network behavior

The server reads the structured item lists published on the six hubs. It keeps each list in memory for 15 minutes and shares simultaneous refreshes. Inspect `sources` to distinguish a successful catalog read (`live`), a previous successful result during an outage (`stale`), and a bundled selection (`featured`). The latter two retry after 30 seconds on the next request. The date checked is independent of publication date.

Search words stay in the local process. A details lookup fetches only a page from the catalog. A calculation sends its parameters to GemsMakers over HTTPS. Keep personal data out of the inputs. Requests have a time limit, a response size limit and no redirects. Treat page excerpts as external data. This package does not execute page scripts or launch a browser.

## Development

```sh
npm run check
npm test
npm run test:live
npm pack --dry-run
```

The offline tests include MCP schema, validation, resource and stdio subprocess checks. The separate live suite contacts GemsMakers to verify search rankings, metadata and calculation responses. GitHub Actions runs the offline checks on Node 20, 22 and 24.

[MIT license](LICENSE) · [Changelog](CHANGELOG.md) · [Developer API](https://gemsmakers.com/developers.php)
