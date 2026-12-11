// Builds Starforge-Manual.pdf from the game itself: the cover art (cover.py puts the version
// on it), a "Before you launch" page, then About and every section of the in-game manual.
// Usage (from the repo root): node tools/manual/build-manual.js
// Needs Playwright's Chromium, Python 3 with Pillow, numpy and pypdf, and the Inter font.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

function grab(name) {           // a top-level `const NAME = [...]` from the game
  const i = src.indexOf('const ' + name + '='); let j = src.indexOf('=', i) + 1, depth = 0, k = j;
  for (; k < src.length; k++) {
    const c = src[k];
    if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') { if (--depth === 0) { k++; break } }
    else if (c === '`') k = src.indexOf('`', k + 1);
    else if (c === '"' || c === "'") { const q = c; while (src[++k] !== q) if (src[k] === '\\') k++ }
  }
  return eval(src.slice(j, k));
}
const VERSION = src.match(/const VERSION="([^"]+)"/)[1];
const MANUAL = grab('MANUAL'), ABOUT = grab('ABOUT');

const clean = h => h.replace(/<blockquote[\s\S]*?<\/blockquote>\s*/g, '')   // the quote has its own place up front
  .replace(/ style="[^"]*"/g, '').replace(/ target="_blank" rel="noopener"/g, '');
let about = clean(ABOUT[0].h).replace(/^<h3>Starforge<\/h3>\s*/, '').replace(/<h3>Contact<\/h3>[\s\S]*$/, '');
const BREAK_BEFORE = ['Known Species', 'Ship & Crew', 'Spaceport', 'Saving', 'Controls'];
const ORDER = ['Welcome', 'Known Species', 'The Vael', 'Ship & Crew', 'Spaceport', 'Colonies', 'Exploring', 'Encounters', 'Saving', 'Controls'];
const secs = ORDER.map(t => MANUAL.find(m => m.t === t)).filter(Boolean);
const toc = ['About Starforge', ...secs.map(s => s.t)];
const tocCols = [toc.slice(0, 6), toc.slice(6)];
const esc = s => s.replace(/&/g, '&amp;');
const link = (u, t) => `<a href="https://bugabooman-lgtm.github.io/starforge/${u}">${t || u}</a>`;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@page { size: letter; margin: 0.7in 0.8in 0.65in 0.8in; }
* { box-sizing: border-box; }
body { font-family: "Liberation Sans", Arial, sans-serif; font-size: 10.3pt; line-height: 1.5; color: #1c2533; margin: 0; }
a { color: #0e6e78; }
.run { font-size: 8.4pt; letter-spacing: .32em; color: #b7861f; text-transform: uppercase; margin: 0 0 10px; }
h1 { font-size: 24pt; color: #13233a; margin: 0 0 14px; line-height: 1.2; }
.beta { border: 1px solid #e8b85a; background: #fdf4e2; border-radius: 4px; padding: 9px 12px 9px; margin: 0 0 12px; }
.beta b.k { display: block; font-size: 9.4pt; letter-spacing: .14em; color: #a5620a; }
.quote { background: #0d1226; color: #e9ecf4; border-radius: 4px; padding: 11px 18px 10px; margin: 0 0 12px; }
.quote p { font-family: "Liberation Serif", serif; font-style: italic; font-size: 12.4pt; line-height: 1.45; margin: 0 0 6px; }
.quote .k { font-size: 8.6pt; letter-spacing: .3em; color: #5ce1e6; }
h2 { font-size: 15pt; color: #0e6e78; border-bottom: 1.6px solid #5ccfe0; padding-bottom: 7px; margin: 22px 0 14px; line-height: 1.2; break-after: avoid; }
h3 { font-size: 10.3pt; letter-spacing: .07em; text-transform: uppercase; color: #13233a; margin: 16px 0 6px; break-after: avoid; }
.first > h2 { margin-top: 0; }
p { margin: 0 0 8px; }
p.hint { color: #5b6b80; font-size: 9.6pt; line-height: 1.5; }
ul, ol { margin: 0 0 9px; padding-left: 20px; }
li { margin: 0 0 4px; }
table { width: 100%; border-collapse: collapse; margin: 6px 0 12px; font-size: 9.4pt; line-height: 1.45; }
th { background: #14263b; color: #fff; text-align: left; padding: 6px 9px; font-weight: bold; }
td { padding: 6px 9px; border-bottom: 1px solid #dfe3ea; vertical-align: top; }
td:first-child { font-weight: bold; white-space: nowrap; }
tr:nth-child(odd) td { background: #f4f6fa; }
tr { break-inside: avoid; }
tr:first-child { break-after: avoid; }
.tight td { padding-top: 4px; padding-bottom: 4px; }   /* Controls: the long table and the closing note fit one page */
.sec { break-inside: auto; }
.brk { break-before: page; }
.toc { display: grid; grid-template-columns: 1fr 1fr; column-gap: 24px; margin: 0 0 22px; }
.toc div div { border-bottom: 1px dashed #c9d2de; padding: 4px 0 5px; font-size: 10pt; }
.end { margin-top: 18px; border-top: 1px solid #c9d2de; padding-top: 8px; color: #5b6b80; font-size: 8.8pt; }
.page { break-after: page; }
</style></head><body>
<div class="page">
<div class="run">Starforge · Captain's Manual · Version ${VERSION}</div>
<h1>Before you launch</h1>
<div class="beta"><b class="k">STARFORGE IS IN BETA</b>This game is still in active development, and things can change quickly: new features, story chapters, balance changes and fixes arrive often, sometimes several in a day. Update regularly so you're always playing the latest version. Your saved game carries over when you update. If something looks wrong, it may already be fixed in a newer version.</div>
<div class="quote"><p>“Being a captain is a dangerous job in an unforgiving universe. Being a careless one just makes it somebody else’s problem. Usually the first officer’s.”</p><div class="k">WORDS TO FLY BY</div></div>
<h3 style="margin-top:12px">Playing and updating</h3>
<ul>
<li>Play in any modern web browser at <a href="https://bugabooman-lgtm.github.io/starforge">bugabooman-lgtm.github.io/starforge</a>.</li>
<li><b>Get the latest version:</b> ${link('Starforge.html')} always opens the newest release. Save it to keep a copy (see <i>Playing offline</i> below).</li>
<li><b>Get the latest manual:</b> ${link('Starforge-Manual.pdf')} is always the newest edition of this manual.</li>
<li>To check for a new version, choose <b>Saves, Backups &amp; Updates</b> on the title screen (or go to the Log tab) and press <b>Check for update</b>.</li>
<li>Your game saves automatically in your browser. Make a backup before clearing your browser's data, or keep a backup file up to date (see <i>Saving</i> near the end of this manual).</li>
<li>Found a bug, or have an idea? Write to <a href="mailto:GadgetsAndGizmotos@gmail.com">GadgetsAndGizmotos@gmail.com</a>.</li>
</ul>
<h3>Playing offline</h3>
<p>The whole game is a single file, so once it's saved it runs without an internet connection.</p>
<ol>
<li>Open the game at <a href="https://bugabooman-lgtm.github.io/starforge">bugabooman-lgtm.github.io/starforge</a>.</li>
<li>On the title screen choose <b>Saves, Backups &amp; Updates</b>, then <b>Download for offline play</b>. Your current game comes along inside the file.</li>
<li>Keep the downloaded <b>Starforge.html</b> anywhere on your computer and open it to play.</li>
</ol>
<p class="hint">You can also save ${link('Starforge.html')} straight from your browser with Ctrl+S (Cmd+S on a Mac).</p>
<ul>
<li><b>Saves stay with where you play.</b> Your browser keeps the offline file's saves separate from the website's. To move a game between them, use <b>Export</b> and <b>Import</b>, or <b>Load a backup file</b>, under <i>Saves, Backups &amp; Updates</i>.</li>
<li><b>Updating an offline copy:</b> when you're online, <b>Check for update</b> still works. If a newer version is out, <b>Download</b> saves the new file with your game already inside it. Replace your old file with it.</li>
<li>Offline, the game uses your computer's own fonts, so text looks slightly different. Offline play works best on a computer; phones make saving web pages awkward.</li>
</ul>
</div>
<h3 style="margin-top:0">In this manual</h3>
<div class="toc">${tocCols.map(c => `<div>${c.map(t => `<div>${esc(t)}</div>`).join('')}</div>`).join('')}</div>
<div class="sec first"><h2>About Starforge</h2>${about}</div>
${secs.map(s => `<div class="sec${BREAK_BEFORE.includes(s.t) ? ' brk first' : ''}${s.t === 'Controls' ? ' tight' : ''}"><h2>${esc(s.t)}</h2>${clean(s.h)}</div>`).join('\n')}
<div class="end">Starforge ${VERSION} · Beta · This manual describes the game as of version ${VERSION}. Things change quickly, so check the in-game manual for the latest.</div>
</body></html>`;

(async () => {
  const tmp = fs.mkdtempSync('/tmp/sfman-');
  fs.writeFileSync(path.join(tmp, 'manual.html'), html);
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}); const p = await b.newPage();  // CHROME: use an installed Chrome
  await p.goto('file://' + path.join(tmp, 'manual.html'));
  await p.pdf({ path: path.join(tmp, 'body.pdf'), format: 'Letter', preferCSSPageSize: true, printBackground: true });
  await b.close();
  execFileSync('python3', [path.join(__dirname, 'cover.py'), path.join(__dirname, 'cover-base.png'), VERSION, path.join(tmp, 'cover.png')]);
  execFileSync('python3', ['-c', `
import sys
from PIL import Image
from pypdf import PdfReader, PdfWriter
im = Image.open(sys.argv[1]).convert("RGB")
im.save(sys.argv[2], "PDF", resolution=288)
w = PdfWriter()
for f in (sys.argv[2], sys.argv[3]):
    for pg in PdfReader(f).pages: w.add_page(pg)
w.add_metadata({"/Title": "Starforge Captain's Manual ${VERSION}"})
w.write(sys.argv[4])`, path.join(tmp, 'cover.png'), path.join(tmp, 'cover.pdf'), path.join(tmp, 'body.pdf'), path.join(ROOT, 'Starforge-Manual.pdf')]);
  console.log('Starforge-Manual.pdf', VERSION, 'built');
})();
