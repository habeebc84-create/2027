# Cloudflare Workers storefront preview

Use repository root for the Workers Builds project named `2027`. The checked-in Wrangler config runs `npm run build` and serves `dist/`; the normal deployment command is `npx wrangler deploy`. This does not change Vercel hosting. Workers serves the storefront and branded 404 only. Use the Vercel site for flows backed by `api/`, such as submitting or tracking a real order; Workers does not proxy those requests.

Local verification without publishing:
```sh
npm ci
npm test
node --test cloudflare/worker.test.js
npx wrangler deploy --dry-run
```

If Workers Builds still stops before running commands, open the failing build in the Cloudflare dashboard and follow the reported configuration or credential error. GitHub's check summary may not contain the Workers log.
