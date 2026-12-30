# Contributing to GemsMakers

A good contribution starts with a reproducible question. For example, which page should be first for “hear a spinning star”? Include the expected link and explain what makes it a good match.

## Run the project

Use Node.js 20 or newer. From a checkout of the repository, run the following commands.

```sh
npm ci --ignore-scripts
npm run check
npm test
```

The default suite works offline and starts a local loopback server. Use `npm run test:live` to compare with the public directories. The separate `npm run test:hosted` suite compares the checkout with the deployed release. Run it only when those versions should match.

## Improve a search or lesson

1. Add a small test to `test/unit.test.js` with the expected URL. Include a counterexample if a similarly spelled word gave an unrelated hit.
2. Review `src/featured.js` for the suggested steps and `src/discover.js` for ranking. Check both pages in a browser. Each activity should connect two different subjects and ask something students can answer by making observations.
3. Run `npm run generate` to regenerate the discovery manifest and lesson data. The check command flags stale copies. Keep the generated files in your change.
4. For classroom changes, preview with `php -S 127.0.0.1:8080 -t .` and open [the local classroom](http://127.0.0.1:8080/classroom/). Use PHP 8 or newer. The local preview works without any production configuration. Test keyboard controls, a small screen, the share link and print mode.
5. Describe what changed and how you tested it. For a science or history correction, include a reliable source and distinguish measurements from models.

## Report a problem

[Open an issue](https://github.com/gemsmakers/gemsmakers-mcp-server/issues/new/choose) with your client, transport, server version and the smallest example you can share. Remove credentials, personal information and full chat transcripts. For security concerns, use [the site's contact page](https://gemsmakers.com/contact.php) and leave sensitive details out of public issues.

## Maintainers

GemsMakers maintains the server and public site. Git history records individual contributions. Review changes to fetch targets, public calculation parameters and rate limits before releasing.

Keep the version and release date in `CITATION.cff` aligned with the published software. Publish only a tested version tag matching `package.json`. The **Publish a release** workflow is manually dispatched for one target at a time. The registry target checks the live service and publishes the remote in `server.json` using GitHub OIDC. The npm target uses a trusted publisher configured for this repository and `release.yml`. It requires authorization for direct publishing. Do not add a registry token to source control.
