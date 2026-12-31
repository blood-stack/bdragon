// Compose assets/social-preview.png (1280x640) from the real popup capture.
// Run: node scripts/social-preview.mjs
// Needs Google Chrome and a checkout whose package.json resolves @playwright/test;
// PLAYWRIGHT_FROM=/path/to/checkout/package.json is required.
// The popup comes from scripts/capture, so this card never invents UI.
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const out = fileURLToPath(new URL('../assets/social-preview.png', import.meta.url))
const shots = fileURLToPath(new URL('../assets/popup.png', import.meta.url))
const fonts = fileURLToPath(new URL('../assets/fonts/', import.meta.url))
const from = process.env.PLAYWRIGHT_FROM
if (!from) throw new Error("Set PLAYWRIGHT_FROM to a package.json that resolves @playwright/test")
const { chromium } = createRequire(from)('@playwright/test')

const data = async (path) => `data:image/png;base64,${(await readFile(path)).toString('base64')}`
const font = async (name) => `data:font/woff2;base64,${(await readFile(fonts + name)).toString('base64')}`
const popups = await data(shots)
const regular = await font('hack-regular.woff2')
const bold = await font('hack-bold.woff2')

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1280, height: 640 } })
await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Hack; src: url(${regular}) format("woff2"); font-weight: 400 }
@font-face { font-family: Hack; src: url(${bold}) format("woff2"); font-weight: 700 }
:root { --ground: #0a0a0a; --surface: #131211; --rule: #343230; --red: #ea2a43; --red-text: #ff4258; --ink: #f4f2ee; --body: #a8a5a0 }
* { box-sizing: border-box }
body { margin: 0; height: 640px; background: var(--ground); color: var(--body); font: 400 17px/1.7 Hack, monospace;
  display: grid; grid-template-columns: 552px minmax(0, 1fr); gap: 36px; padding: 42px 40px; align-items: center }
.kicker { font: 700 13px/1.2 Hack, monospace; text-transform: uppercase; letter-spacing: .06em; color: var(--ink) }
.kicker b { color: var(--red-text) }
h1 { margin: 18px 0 0; font: 700 96px/0.95 Hack, monospace; color: var(--ink); letter-spacing: -.03em }
.rule { margin: 22px 0; height: 2px; background: var(--red); width: 96px }
p { margin: 0 }
.pitch { font-size: 25px; line-height: 1.3; color: var(--ink) }
.pitch em { font-style: normal; color: var(--red-text) }
.note { margin-top: 14px; font-size: 16px; line-height: 1.45; white-space: nowrap }
.proof { margin-top: 18px; font-size: 16px; color: var(--red-text); white-space: nowrap }
.urls { margin-top: 30px; font: 700 15px/1.8 Hack, monospace; color: var(--body); letter-spacing: .01em }
.urls p + p { font-size: 20px; color: var(--red-text) }
figure { margin: 0; background: var(--surface); border: 1px solid var(--rule); border-radius: 4px; padding: 16px }
figure img { display: block; width: 100%; height: auto; max-height: 548px; object-fit: contain; object-position: center }
</style></head><body>
<div>
  <p class="kicker"><b>bloodstack</b> / desktop</p>
  <h1>bdragon</h1>
  <div class="rule"></div>
  <p class="pitch">Drag the <em>whole picture</em>, not a thumbnail.</p>
  <p class="note">For Linux X11, in place of dragon -x.</p>
  <p class="note">Several files travel in one drag.</p>
  <p class="proof">bdragon -x photo.jpg</p>
  <p class="urls">github.com/blood-stack/bdragon</p>
</div>
<figure><img src="${popups}" alt=""></figure>
</body></html>`)
await page.evaluate(async () => {
  await document.fonts.ready
  if ([...document.fonts].some(face => face.status !== 'loaded')) throw new Error('Missing Hack font')
})
await page.waitForTimeout(300)
const png = await page.screenshot({ type: 'png' })
await writeFile(out, png)
console.log(`wrote ${out} (${png.length} bytes)`)
await browser.close()
