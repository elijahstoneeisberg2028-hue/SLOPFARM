// node stills.cjs <Comp> <outPrefix> <scale> f1 f2 ... [--props=file.json]  (bundles once, renders many stills)
const path = require('path');
const ROOT = path.resolve(__dirname, '..').split(path.sep).join('/');
const req = require('module').createRequire(ROOT + '/package.json');
const { bundle } = req('@remotion/bundler');
const { selectComposition, renderStill } = req('@remotion/renderer');
(async () => {
  const args = process.argv.slice(2);
  const propsArg = args.find(a => a.startsWith('--props='));
  const inputProps = propsArg ? JSON.parse(require('fs').readFileSync(propsArg.slice(8), 'utf8')) : {};
  const [comp, prefix, scale, ...frames] = args.filter(a => a !== propsArg);
  const serveUrl = await bundle({ entryPoint: ROOT + '/src/index.ts', publicDir: ROOT + '/public' });
  const opts = { chromiumOptions: { gl: 'angle' } };
  const composition = await selectComposition({ serveUrl, id: comp, inputProps, ...opts });
  for (const f of frames) {
    const out = `${prefix}_${f}.png`;
    await renderStill({ serveUrl, composition, inputProps, frame: Number(f), output: out, scale: Number(scale), ...opts, logLevel: 'error' });
    console.log(out);
  }
})().catch(e => { console.error(e); process.exit(1); });
