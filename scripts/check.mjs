import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const url = pathToFileURL('SpareSetu.html').href
const errors = []
async function check(width) {
  const p = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 800 }, offline: true })
  p.setDefaultTimeout(3500)
  p.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)))
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 120))
  })
  const button = (name) => p.getByRole('button', { name, exact: true })
  const click = (name) => button(name).click()
  const text = (value) => p.getByText(value, { exact: true }).first().waitFor()
  const close = () => click('Close')
  const screenshot = async (name) => {
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
    await p.screenshot({ path: 'node_modules/' + name + width + '.png' })
  }
  try {
    await p.goto(url)
    assert(await p.locator('.brand img').evaluate((img) => img.naturalWidth > 0))
    await screenshot('home')
    await click('Raise SOS')
    await click('Use sample bearing')
    await close()
    await p.reload()
    await click('Raise SOS')
    await text('Draft restored')
    await screenshot('sos')
    await click('Submit SOS')
    await text('SOS #1045')
    await text('Incomplete')
    await text('Mismatch')
    await screenshot('matches')
    await button('Confirm as supplier').first().click()
    await screenshot('confirm')
    await p.getByRole('checkbox').check()
    await click('Confirm offer')
    await click('Simulate dealer acceptance')
    await click('Review & reserve')
    assert(await button('Reserve for 30 min').isDisabled())
    await p.getByRole('checkbox').nth(0).check()
    await p.getByRole('checkbox').nth(1).check()
    await screenshot('terms')
    await click('Reserve for 30 min')
    await text('Mark ready')
    await screenshot('order')
    await click('Dashboard')
    await p.locator('button.req-row').nth(1).click()
    await text('Stock protected')
    await click('Dashboard')
    await p.locator('button.req-row').first().click()
    await click('Mark ready')
    await click('Mark collected')
    await click('Mark delivered')
    await click('Inspect receipt')
    assert(await button('Accept part').isDisabled())
    await p.getByRole('checkbox').check()
    await click('Accept part')
    await click('Record installation')
    await click('Confirm restart')
    await text('Restart reported')
    await text('Open')
    await click('Mark ordered')
    await click('Mark received')
    await click('Accept replacement')
    await text('Stock restored')
    await p.reload()
    await click('Requests')
    await click('Restarted')
    await p.locator('button.req-row').first().click()
    await text('Stock restored')
    await click('Dashboard')
    await click('Add stock')
    await p.getByLabel('Part name').fill('Test item')
    await p.getByLabel('Manufacturer').fill('Test brand')
    await p.getByLabel('Full part number').fill('Test 222')
    await p
      .locator('input[type=file]')
      .setInputFiles({
        name: 'ledger.png',
        mimeType: 'image/png',
        buffer: await p.locator('.brand img').screenshot(),
      })
    await text('Review photo')
    await click('Add to stock')
    await text('Test item')
    await click('Review photo')
    await click('Switch demo role')
    await click('Coordinator queue')
    await text('No confirmed offer')
    await click('Reset demo')
    await p.locator('dialog').getByRole('button', { name: 'Reset demo' }).click()
    await text('Rescue dashboard')
    assert.equal(await p.locator('button.req-row').count(), 3)
    await click('Notifications')
    await click('View all activity')
    await text('Network activity')
    assert.deepEqual(errors, [])
    console.log('Offline check passed at ' + width + 'px')
  } catch (e) {
    await p.screenshot({ path: 'node_modules/error.png' })
    console.log(errors)
    throw e
  } finally {
    await p.close()
  }
}
try {
  await check(1366)
  await check(390)
} finally {
  await browser.close()
}
