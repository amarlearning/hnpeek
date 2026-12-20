// Runs only for /api/* (see run_worker_first in wrangler.jsonc). Everything else is static assets.
export default {
  fetch: () => Response.json({ error: 'not found' }, { status: 404 }),
};
