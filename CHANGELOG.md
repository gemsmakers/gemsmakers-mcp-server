# Changelog

## 2.0.1

- Added descriptions to every input across all nine tools, including units, pagination and examples.
- Published GemsMakers icons in two sizes and the same server identity over HTTP and stdio.
- Reject zero purity and nonpositive spot prices and submerged weights before calling the API.
- Added checks for missing input descriptions, icon sizes and hosted MCP ping responses.
- Included the runnable lesson example and citation file in the npm package.

## 2.0.0

- Added a stateless Streamable HTTP endpoint alongside stdio, with request size and rate limits.
- Published shareable Classroom activities, a printable pulsar worksheet and a teacher key.
- Generated the public manifest and classroom library from the MCP definitions.
- Added discovery across music, games, space, fashion, science and archaeology, with canonical links and optional game controls.
- Added page details, 29 featured experiences and a guided activity for every pair of categories.
- Added archaeological dating and the offline `gemsmakers://collections` resource.
- Kept the five v1 calculator names and argument names. Strict validation now rejects unknown fields and invalid input combinations. The beam load description now specifies N/m, matching the API.
- Added a 15-minute catalog cache, labeled fallback, request limits, automated checks and stdio tests. Requires Node.js 20 or newer.

## 1.0.0

- Introduced five calculation tools over MCP stdio.
