import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';

test('landing page renders for guests and signed-in users', async () => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    server: { middlewareMode: true, hmr: false, ws: false },
  });
  try {
    const { LandingPage } = await server.ssrLoadModule('/src/components/LandingPage.jsx');
    const { AuthContext } = await server.ssrLoadModule('/src/contexts/AuthContext.jsx');
    for (const [auth, expected] of [[{}, 'Browse problems'], [{ user: { firstName: 'Nitin' } }, 'Welcome, Nitin!']]) {
      const html = renderToStaticMarkup(React.createElement(StaticRouter, { location: '/' },
        React.createElement(AuthContext.Provider, { value: { auth } }, React.createElement(LandingPage))));
      assert.ok(html.includes(expected));
    }
  } finally {
    await server.close();
  }
});
