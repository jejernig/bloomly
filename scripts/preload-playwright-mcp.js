/**
 * Playwright MCP alias preloader.
 *
 * Ensures that invoking `npx playwright mcp ...` maps to the standard
 * `playwright test` command while capturing intent for logging/hooks.
 */

const commandIndex = process.argv.findIndex((arg) => arg === 'mcp');

if (commandIndex !== -1) {
  // Swap the custom MCP command for the native Playwright "test" command.
  process.argv[commandIndex] = 'test';

  // Surface the mapping so downstream tooling can adjust behavior/logging.
  process.env.PLAYWRIGHT_MCP_EXECUTION = '1';

  // Provide a lightweight console cue for visibility.
  console.log('[playwright-mcp] Rewriting CLI invocation to `playwright test`');
}

// Ensure Supabase-dependent modules can initialise during test runs.
const envDefaults = {
  NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key',
  SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
};

for (const [key, value] of Object.entries(envDefaults)) {
  if (!process.env[key]) {
    process.env[key] = value;
  }
}

// Provide Jest-style globals for legacy Playwright specs that reference them.
import('@playwright/test')
  .then(({ test }) => {
    const g = globalThis;

    if (!g) {
      return;
    }

    g.describe = test.describe;
    g.it = Object.assign(
      (...args) => test(...args),
      {
        only: test.only,
        skip: test.skip,
        fixme: test.fixme,
        fail: test.fail,
      },
    );
    g.beforeAll = test.beforeAll;
    g.afterAll = test.afterAll;
    g.beforeEach = test.beforeEach;
    g.afterEach = test.afterEach;
    console.log('[playwright-mcp] Injected Jest-style globals for Playwright.');
  })
  .catch((error) => {
    console.log('[playwright-mcp] Failed to inject globals:', error);
  });
