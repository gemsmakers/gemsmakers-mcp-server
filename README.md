<!-- mcp-name: io.github.gemsmakers/mcp-server -->
# GemsMakers MCP Server

[![MCP checks](https://github.com/gemsmakers/gemsmakers-mcp-server/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/gemsmakers/gemsmakers-mcp-server/actions/workflows/ci.yml) · [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.gemsmakers%2Fmcp-server/versions/latest) · [Release downloads](https://github.com/gemsmakers/gemsmakers-mcp-server/releases) · [Classroom](https://gemsmakers.com/classroom/) · [API documentation](https://gemsmakers.com/developers.php#mcp)

Find a playable instrument, a browser game or an interactive lab on [GemsMakers](https://gemsmakers.com/). Ask a follow-up about the controls, or combine two interests in one short activity. The server returns direct links for your browser and can run six calculations through the [GemsMakers API](https://gemsmakers.com/developers.php).

## Connect in a minute

Create a remote **Streamable HTTP** connection in your MCP client. No API key is required.

```text
https://gemsmakers.com/mcp
```

The endpoint accepts MCP POST requests. For browser instructions, use the [setup guide](https://gemsmakers.com/developers.php#mcp). For clients supporting an HTTP entry in `mcpServers`, the URL goes in the `url` field. Other clients may ask you to choose a transport in their settings.

> Give me a ten-minute activity that combines music and space. Include a worksheet.

Use `find_activities` with `{"category":"music","with_category":"space"}`. [Compare two pulsars in your browser](https://gemsmakers.com/classroom/#music-space) or [print the student sheet and teacher key](https://gemsmakers.com/classroom/GemsMakers-Pulsar-Lab.pdf). The audio model turns spin rates into rhythms. You can also solve the activity by counting marks.

[![How many times does Vela turn in the time it takes Crab to rotate 30 times?](https://gemsmakers.com/classroom/pulsars.png)](https://gemsmakers.com/classroom/)

### Client setup

For [Codex](https://developers.openai.com/codex/mcp/), run the following in your terminal.

```sh
codex mcp add gemsmakers --url https://gemsmakers.com/mcp
codex mcp get gemsmakers
```

For [Claude Code](https://code.claude.com/docs/en/mcp), run this in the project where you want to use it.

```sh
claude mcp add --transport http gemsmakers https://gemsmakers.com/mcp
```

For a [VS Code workspace](https://code.visualstudio.com/docs/agents/reference/mcp-configuration), merge the entry into the `servers` object in `.vscode/mcp.json`.

```json
{
  "servers": {
    "gemsmakers": {
      "type": "http",
      "url": "https://gemsmakers.com/mcp"
    }
  }
}
```

### Make a request without an AI account

From a source checkout of the main branch, install the locked dependencies. The [example client](https://github.com/gemsmakers/gemsmakers-mcp-server/blob/main/examples/lesson.js) prints a lesson link, two steps, a question and a worksheet when available.

```sh
npm ci --ignore-scripts
npm run lesson -- music space
npm run lesson -- --local fashion archaeology
```

The first request uses the public service. The second starts a local stdio process and works offline after setup. The example is available in the current source tree. For the published release, use the install options below.

## Try the six collections

| Collection | Ask your MCP client | Example result |
| --- | --- | --- |
| [Music](https://gemsmakers.com/music.php) | Can I play an oud on my phone and record a loop? | [Virtual Oud](https://gemsmakers.com/virtual-oud.php) |
| [Games](https://gemsmakers.com/gaming.php) | Find the dolphin game and show me its controls. | [Ocean Journey 3D](https://gemsmakers.com/oceanjourney.php) |
| [Space](https://gemsmakers.com/space.php) | Show me how a black hole bends light. | [How Black Holes Work](https://gemsmakers.com/how-black-holes-work/) |
| [Fashion](https://gemsmakers.com/fashion.php) | Where can I check what fits in a handbag? | [Handbag Size & Fit Studio](https://gemsmakers.com/handbag-size-fit-3d/) |
| [Science](https://gemsmakers.com/science.php) | Let me change the cargo to see why a ship floats. | [Ship buoyancy lab](https://gemsmakers.com/how-do-ships-float/) |
| [Archaeology](https://gemsmakers.com/archaeology.php) | Find an ancient instrument I can try. | [Jiahu flute lab](https://gemsmakers.com/jiahu-9000yr-crane-bone-flute-lab.php) |

## Install a local stdio server

Use Node.js 20 or newer. For [npm](https://www.npmjs.com/package/gemsmakers-mcp-server), set the command to `npx` and pass `-y` and `gemsmakers-mcp-server@2.0.1` as separate arguments.

```sh
npx -y gemsmakers-mcp-server@2.0.1
```

You can also run the release archive directly from GitHub.

```sh
npx --yes --package=https://github.com/gemsmakers/gemsmakers-mcp-server/releases/download/v2.0.1/gemsmakers-mcp-server-2.0.1.tgz gemsmakers-mcp-server
```

For a local checkout with locked dependency versions, use the tagged source.

```sh
git clone --branch v2.0.1 https://github.com/gemsmakers/gemsmakers-mcp-server.git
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
- Choose any two different categories for one of 15 curated activities. Choose one to see its five pairings. Omit both for the full list. Each activity has a shareable `lesson_url`. Music plus space also includes a `worksheet_url`.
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

For `bullion_melt`, give a positive spot price per troy ounce in USD. Set `karat` or `purity_pct` (for example, `92.5` for sterling silver). Karat takes priority if both are provided. Omitting both assumes pure metal. The tool rejects zero purity to prevent a misleading pure-metal result.

The dating tool accepts a UK Registered Design number, a backstamp, a lozenge class or an assay office with a date letter. The resulting earliest date is an estimate. It cannot establish authenticity or an exact production date. For `beam_deflection`, the existing API field `load_n` means uniform load in **N/m**. Divide a total uniform load in newtons by the span in meters before calling. Engineering examples are for education.

## Data and network behavior

The server reads the structured item lists published on the six hubs. It keeps each list in memory for 15 minutes and shares simultaneous refreshes. Inspect `sources` to distinguish a successful catalog read (`live`), a previous successful result during an outage (`stale`), and a bundled selection (`featured`). The latter two retry after 30 seconds on the next request. The date checked is independent of publication date.

With stdio, search words stay in the local process. With hosted HTTP, your client sends the tool arguments to GemsMakers. The server shares public listings across clients, keeps no conversation session and does not log request bodies. The site may record ordinary HTTP access logs. A details lookup fetches only a page from the catalog. A calculation sends its parameters to GemsMakers over HTTPS. Keep personal data out of the inputs. Requests have a time limit, a response size limit and no redirects. Treat page excerpts as external data. This package does not execute page scripts or launch a browser.

## Run HTTP on your own computer

Run `npm run serve` after installing dependencies. The server listens at `http://127.0.0.1:3829/mcp`. Set `PORT` to change the loopback port. Each POST is independent. The service expects one JSON message up to 16 KiB and supports 12 concurrent requests and up to 90 POSTs per address per minute. It validates Host and Origin and does not offer a separate GET stream. Leave `MCP_TRUST_PROXY` unset for local use. The hosted deployment sets it to `1` behind a single trusted reverse proxy that appends the connecting address to `X-Forwarded-For`.

## Development

```sh
npm run check
npm test
npm run test:live
npm pack --dry-run
```

The offline tests cover MCP schemas, validation, resources, an actual stdio subprocess and HTTP clients on loopback. The separate live suite contacts GemsMakers to verify search rankings, metadata and calculation responses. GitHub Actions runs the offline checks on Node 20, 22 and 24.

Run `npm run generate` after changing tool schemas or lesson data. See [contributing](https://github.com/gemsmakers/gemsmakers-mcp-server/blob/main/CONTRIBUTING.md) for the classroom preview and optional public endpoint checks.

[Cite this software](https://github.com/gemsmakers/gemsmakers-mcp-server/blob/main/CITATION.cff) · [MIT license](LICENSE) · [Changelog](CHANGELOG.md) · [Developer API](https://gemsmakers.com/developers.php)
