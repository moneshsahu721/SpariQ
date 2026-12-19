import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import assert from 'node:assert/strict'

const folder = 'node_modules/.walkthrough'
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const frames = []
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, offline: true })
  const slide = await browser.newPage({ viewport: { width: 1440, height: 990 }, offline: true })
  await slide.setContent(`<style>
    body{margin:0;background:#0b352f;color:white;font-family:"Segoe UI",sans-serif}
    img{display:block;width:1440px;height:900px}
    footer{height:86px;display:flex;align-items:center;padding:0 50px;gap:26px}
    b{font-size:16px;text-transform:uppercase;letter-spacing:2px;color:#a8edcf;border-right:1px solid #58917e;padding-right:26px}
    span{font-size:23px;font-weight:500}
    div{height:4px;background:#ff703c}
  </style><img alt=""><div></div><footer><b>SpareSetu &nbsp; / &nbsp; Demo</b><span></span></footer>`)
  page.setDefaultTimeout(5000)
  await page.goto(pathToFileURL('SpareSetu.html').href)
  const btn = (name) => page.getByRole('button', { name, exact: true }).first()
  const click = (name) => btn(name).click()
  const wait = (t) => page.getByText(t, { exact: true }).first().waitFor()
  const scroll = (y) => page.evaluate((v) => scrollTo(0, v), y)
  async function scene(seconds, caption, target = null) {
    const item = typeof target === 'string' ? btn(target) : target
    if (item) {
      await item.scrollIntoViewIfNeeded()
      await item.evaluate(
        (el) => (el.style.cssText = 'outline:3px solid #ff733d;outline-offset:4px;border-radius:8px'),
      )
    }
    await page.mouse.move(1, 1)
    await page.waitForTimeout(190)
    const src = 'data:image/png;base64,' + (await page.screenshot()).toString('base64')
    const step = frames.length + 1
    await slide.evaluate(
      async ({ src, caption, step }) => {
        const img = document.querySelector('img')
        img.src = src
        document.querySelector('span').textContent = caption
        document.querySelector('div').style.width = (step / 24) * 100 + '%'
        await img.decode()
      },
      { src, caption, step },
    )
    const file = 'step-' + step + '.png'
    await slide.screenshot({ path: folder + '/' + file })
    frames.push({ file, seconds })
    if (item) await item.evaluate((el) => el.removeAttribute('style'))
    console.log(step, caption)
  }
  const clearToast = async () => {
    if (await btn('Dismiss').isVisible()) await click('Dismiss')
  }
  await scene(6, 'Aarav Motors has a stopped line. It needs a bearing from a nearby supplier.', 'Raise SOS')
  await click('Raise SOS')
  await scene(4, 'Start an emergency request or use the prepared bearing example.', 'Use sample bearing')
  await click('Use sample bearing')
  await scene(
    6,
    'The full code includes the suffix. Set the quantity, destination and deadline.',
    'Submit SOS',
  )
  await click('Submit SOS')
  await wait('SOS #1045')
  await scroll(205)
  await scene(6, 'Two exact listings, including one stale record. Neither supplier has checked the part yet.')
  await scroll(830)
  await scene(6, 'Missing identifiers, other manufacturers and different suffixes stay separate.')
  await scroll(0)
  await click('Supplier desk')
  await scene(5, 'Pragati Engineering receives the new SOS in its supplier inbox.', 'Confirm stock')
  await click('Confirm stock')
  await scene(
    6,
    'Three on hand. Two protected. Only one bearing can be released.',
    page.locator('dialog .quantities'),
  )
  await page.getByRole('checkbox').check()
  await page.locator('dialog').evaluate((el) => (el.scrollTop = el.scrollHeight))
  await scene(6, 'Check the physical item and quote replacement in kind with a deadline.', 'Confirm offer')
  await click('Confirm offer')
  await wait('Simulate dealer acceptance')
  await clearToast()
  await scroll(205)
  await scene(
    6,
    'The supplier confirmed stock. The dealer still needs to accept the replacement.',
    'Simulate dealer acceptance',
  )
  await click('Simulate dealer acceptance')
  await scene(4, 'Vidarbha Spares has now accepted responsibility for the replacement.', 'Review & reserve')
  await click('Review & reserve')
  await page.getByRole('checkbox').first().check()
  await page.getByRole('checkbox').last().check()
  await scene(
    6,
    'The buyer approves suitability and the quote. Only the replacement is billed as a part.',
    'Reserve for 30 min',
  )
  await click('Reserve for 30 min')
  await wait('Mark ready')
  await clearToast()
  await scene(
    6,
    'The timed hold leaves zero releasable bearings at Pragati Engineering.',
    page.locator('.quantities'),
  )
  await click('Dashboard')
  await page.locator('button.req-row').nth(1).click()
  await wait('Stock protected')
  await scroll(245)
  await scene(
    5,
    'A second SOS cannot reserve the same bearing. The protected minimum still applies.',
    'Stock protected',
  )
  await scroll(0)
  await click('Dashboard')
  await page.locator('button.req-row').first().click()
  await click('Mark ready')
  await scene(4, 'The supplier marks the part ready for collection. Handover is simulated.', 'Mark collected')
  await click('Mark collected')
  await scene(
    4,
    'Collection takes one bearing out of inventory. Two remain at the factory.',
    'Mark delivered',
  )
  await click('Mark delivered')
  await scene(4, 'The factory records delivery. Inspection is still pending.', 'Inspect receipt')
  await click('Inspect receipt')
  await page.getByRole('checkbox').check()
  await scene(5, 'Check quantity and condition. A rejected part would reopen sourcing.', 'Accept part')
  await click('Accept part')
  await scene(4, 'Acceptance and installation are separate records.', 'Record installation')
  await click('Record installation')
  await scene(4, 'The requesting factory reports when its line starts again.', 'Confirm restart')
  await click('Confirm restart')
  await wait('Restart reported')
  await scroll(230)
  await scene(
    6,
    'Aarav Motors has restarted. Pragati Engineering still has an open replacement.',
    'Mark ordered',
  )
  await scroll(810)
  await scene(6, 'The event log records demo actions. The net benefit uses illustrative assumptions.')
  await scroll(0)
  await click('Replenishment')
  await click('Mark ordered')
  await scene(
    4,
    'The dealer order is tracked until the supplier receives the matching spare.',
    'Mark received',
  )
  await click('Mark received')
  await scene(
    4,
    'The supplier checks the replacement before accepting it back into stock.',
    'Accept replacement',
  )
  await click('Accept replacement')
  await wait('Stock restored')
  await click('Supplier desk')
  await click('Stock (3)')
  await scene(
    6,
    'Three bearings on hand again. The production restart and the replacement are both complete.',
    page.locator('.quantities').first(),
  )
} finally {
  await browser.close()
}
assert.equal(frames.length, 24)
const total = frames.reduce((sum, f) => sum + f.seconds, 0)
writeFileSync(
  folder + '/shots.txt',
  frames.map((f) => "file '" + f.file + "'\nduration " + ((f.seconds * 120) / total).toFixed(4)).join('\n') +
    "\nfile '" +
    frames.at(-1).file +
    "'\n",
)
const result = spawnSync(
  ffmpeg.path,
  [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    folder + '/shots.txt',
    '-vf',
    'fps=24,format=yuv420p',
    '-t',
    '120',
    '-c:v',
    'libx264',
    '-threads',
    '4',
    '-preset',
    'veryfast',
    '-crf',
    '17',
    '-movflags',
    '+faststart',
    'SpareSetu-Walkthrough.mp4',
  ],
  { stdio: 'inherit' },
)
assert.equal(result.status, 0)
