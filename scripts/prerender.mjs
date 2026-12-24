// After `vite build`: draws Rewind, About, an empty teardown page and an empty Dissected feed with the app's own components into dist/pre/*.txt.
// The Worker puts them into the page it sends (pageText in worker/index.js), so they can be read without JavaScript.
import { mkdir, writeFile } from 'node:fs/promises';
import './browser.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const OUT = new URL('../dist/pre/', import.meta.url);
const ID = '987654321'; // stands in for the teardown's id
const PLAY = "<script>if(localStorage.predictions!=='read')document.getElementById('root').className='pre-play'</script>"; // see .pre-play in style.css

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  localStorage.predictions = 'read'; // the plain list, not the game
  const { default: App, loadOpened } = await vite.ssrLoadModule('/src/App.jsx');
  const draw = async (path, has) => {
    location.pathname = path;
    await loadOpened();
    const html = renderToStaticMarkup(createElement(App));
    if (!html.includes(has)) throw new Error(`prerender: ${path} came out without "${has}"`);
    return html;
  };
  const card = '<div class="skel skel-card" aria-hidden="true"><i></i><i></i><i></i></div>';
  const pages = {
    about: await draw('/about', 'What makes HNPeek different'),
    rewind: await draw('/rewind', 'tm-item'),
    gems: await draw('/rewind/gems', 'gem-q'),
    predictions: PLAY + await draw('/rewind/predictions', 'ar-out'),
    dissected: (await draw(`/dissected/${ID}`, card)).replace(card, '<!--card-->').replaceAll(ID, '__ID__'),
    feed: (await draw('/dissected', card)).replace(card, '<!--card-->'),
  };
  await mkdir(OUT, { recursive: true });
  for (const [name, html] of Object.entries(pages)) await writeFile(new URL(`${name}.txt`, OUT), html);
  console.log(`[prerender] ${Object.keys(pages).join(', ')}`);
} finally {
  await vite.close();
}
