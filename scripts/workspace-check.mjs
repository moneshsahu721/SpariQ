import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'

// An explicit origin exercises the same suite against the running Docker container.
const origin = process.argv[2]
const server = origin
  ? null
  : await preview({ configLoader: 'runner', preview: { port: 0, host: '127.0.0.1' } })
const root = origin ? new URL('/', origin).href : server.resolvedUrls.local[0]
if (origin) {
  const response = await fetch(new URL('healthz', root), { signal: AbortSignal.timeout(10000) })
  assert.equal(response.status, 200)
  assert.equal((await response.text()).trim(), 'ok')
}
const b = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const context = await b.newContext({ viewport: { width: 1440, height: 900 } })
const p = await context.newPage()
p.setDefaultTimeout(4200)
const problems = []
p.on('pageerror', (e) => problems.push(e.message))
p.on('console', (e) => {
  if (e.type() === 'error') problems.push(e.text().slice(0, 200))
})
const button = (name) => p.getByRole('button', { name, exact: true }).first()
const click = (name) => button(name).click()
const wait = (name) => p.getByText(name, { exact: true }).first().waitFor()
const shot = async (name) => {
  await p.screenshot({ path: 'node_modules/' + name + '.png', fullPage: true })
}
const go = async (route) => {
  await p.goto(root + '#/' + route)
  await p.waitForFunction((r) => location.hash === '#/' + r, route)
  await p.waitForTimeout(90)
  await p.locator('main h1,main h2').first().waitFor()
}
try {
  await p.goto(root)
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
    await document.fonts.ready
  })
  await p.reload()
  const manifest = await p.evaluate(
    async () => await (await fetch(document.querySelector('link[rel=manifest]').href)).json(),
  )
  assert.equal(manifest.short_name, 'SpareSetu')
  for (const icon of manifest.icons)
    assert.equal(
      await p.evaluate(async (src) => {
        const img = new Image()
        img.src = src
        await img.decode()
        return img.width + 'x' + img.height
      }, icon.src),
      icon.sizes,
    )
  const paths = [
    'dashboard',
    'requests',
    'desk',
    'replenishment',
    'activity',
    'coordinator',
    'rescue?q=1044',
    ...['overview', 'search', 'emergency', 'procurement', 'network', 'activity', 'settings'].map(
      (x) => 'buyer/' + x,
    ),
    ...['overview', 'inventory', 'add', 'requests', 'fulfilment', 'activity', 'settings'].map(
      (x) => 'supplier/' + x,
    ),
  ]
  if (!process.env.QUICK) {
    for (const width of [320, 375, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 900 })
      for (const path of paths) {
        await go(path)
        const check = await p.evaluate(() => ({
          width: document.documentElement.scrollWidth,
          name: document.title,
          separateSite: /public site|standalone public page/i.test(document.body.innerText),
          offenders: Array.from(document.querySelectorAll('body *'))
            .filter((e) => e.getBoundingClientRect().right > innerWidth + 2)
            .slice(0, 6)
            .map((e) => e.tagName + '.' + e.className),
        }))
        assert(!check.separateSite, path)
        if (check.width > width + 1 || check.offenders.length) {
          problems.push([width, path, check])
          await shot('overflow-' + width + '-' + path.replace(/[^a-z]/g, '-'))
        }
        if (
          (width === 1440 || width === 320) &&
          ['dashboard', 'buyer/overview', 'buyer/search', 'supplier/inventory'].includes(path)
        )
          await shot('web-' + width + path.replace('/', '-'))
        if (path !== 'dashboard') assert(!check.name.startsWith('Dashboard'), path)
      }
      console.log(width + 'px · ' + paths.length + ' routes', JSON.stringify(problems.slice(-5)))
    }
  }
  await p.setViewportSize({ width: 1440, height: 900 })
  const dialog = p.locator('dialog')
  const panelButton = (name) => dialog.getByRole('button', { name, exact: true })
  const closePanel = async () => {
    await p.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
  }
  const dashboardURL = root + '#/dashboard'
  for (const [path, title] of Object.entries({
    home: null,
    features: null,
    network: 'Industrial network',
    'how-it-works': 'How it works',
    about: 'About SpareSetu',
    signin: 'Sign in',
    'register?q=supplier': 'Register',
  })) {
    await p.goto(root + '#/' + path)
    await p.waitForURL(dashboardURL)
    await wait('Rescue dashboard')
    if (title) {
      await p.getByRole('dialog', { name: title, exact: true }).waitFor()
      if (path.startsWith('register'))
        assert.equal(await dialog.getByLabel('Workspace').inputValue(), 'supplier')
      await closePanel()
    }
  }
  await go('dashboard')
  for (const width of [320, 375, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 850 })
    await click('Open Part Rescue Radar')
    assert(await p.locator('#rescue-radar').evaluate((el) => document.activeElement === el))
    assert.equal(await dialog.count(), 0)
    await click('List view')
    await p.getByRole('button', { name: /Summit Automation/ }).click()
    await click('Details')
    await wait('Browse listings')
    assert(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    await panelButton('Browse listings').click()
    await wait('Inductive proximity sensor')
    await panelButton('View details').first().click()
    await wait('Compatibility inspector')
    assert(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    await click('Back to search')
    await wait('Inductive proximity sensor')
    assert.equal(p.url(), dashboardURL)
    await closePanel()
    await click('Show radar')
    await click('Directory')
    await dialog.getByLabel('Organization type').selectOption('Repair shop')
    await wait('Assessment')
    await closePanel()
    await click('Demo guide')
    await click('How it works')
    await click('Next step')
    assert(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    await closePanel()
    await click('Demo guide')
    await click('About SpareSetu')
    await wait('A local pilot')
    await closePanel()
    assert.equal(p.url(), dashboardURL)
  }
  await click('Hingna MIDC, Nagpur')
  await dialog.getByLabel('Industrial area').selectOption('MIHAN')
  await closePanel()
  await p.getByLabel('Search local stock').fill('E2E-X5ME1')
  await p.getByLabel('Search local stock').press('Enter')
  await wait('Inductive proximity sensor')
  assert.equal(await dialog.locator('article').count(), 1)
  await closePanel()
  await p.getByLabel('Search local stock').fill('')
  await p.getByLabel('Machine').fill('Motor 6')
  await click('Start')
  await click('Factory workspace')
  assert.equal(await p.getByLabel('Machine').inputValue(), 'Motor 6')
  await click('Pause')
  await click('Dashboard')
  await click('Resolve')
  await click('Join the Supply Network')
  assert.equal(await dialog.getByLabel('Workspace').inputValue(), 'supplier')
  await dialog.getByLabel('Display name').fill('Stores operator')
  await click('Create demo profile')
  await p.getByRole('heading', { name: 'Supplier desk', exact: true }).waitFor()
  await click('Switch demo role')
  await panelButton('Sign in').click()
  await dialog.getByLabel('Display name').fill('Factory operator')
  await click('Start demo session')
  await wait('Rescue dashboard')
  await click('Search')
  await panelButton('Use sample bearing').click()
  await wait('Exact specification match')
  await panelButton('Request confirmation').first().click()
  const specs = dialog.getByLabel('Required specifications')
  const original = await specs.inputValue()
  await specs.fill('Different clearance')
  await wait('Specification mismatch')
  assert(await panelButton('Request confirmation').isDisabled())
  await specs.fill(original)
  await wait('Exact specification match')
  await panelButton('Request confirmation').click()
  await click('Submit SOS')
  await wait('SOS #1045')
  assert.equal(await p.locator('article').count(), 1)
  await wait('Pragati Engineering')
  await click('Reset demo')
  await panelButton('Reset demo').click()
  await wait('Rescue dashboard')
  console.log('Dashboard network tools, clock, demo profiles and supplier targeting passed')
  assert.equal(await p.getByLabel('Machine').inputValue(), '')
  await wait('Start')
  for (const scope of ['buyer', 'supplier']) {
    await go(scope + '/overview')
    const nav = p.locator('.work-links button')
    for (let i = 0; i < 7; i++) {
      await nav.nth(i).click()
      await p.waitForFunction(
        (i) => document.querySelectorAll('.work-links button')[i]?.getAttribute('aria-current') === 'page',
        i,
      )
    }
  }
  await click('Leave demo session')
  await wait('Rescue dashboard')
  await click('Factory workspace')
  await wait('Downtime clock')
  await p.getByLabel('Hourly cost').fill('3600')
  await click('Start')
  await p.waitForTimeout(1100)
  await click('Pause')
  assert.match(await p.locator('main').innerText(), /Estimated loss ₹[1-9]/)
  await click('Resolve')
  await click('Find spare parts')
  await click('Use sample bearing')
  await wait('Exact specification match')
  await p.getByLabel(/Compare other manufacturers/).check()
  await wait('Specification mismatch')
  await wait('Potential alternative')
  await wait('Missing information')
  await p
    .locator('article')
    .filter({ hasText: 'Specification mismatch' })
    .first()
    .getByText('View details')
    .click()
  assert(await p.locator('dialog').getByRole('button', { name: 'Request confirmation' }).isDisabled())
  await p.keyboard.press('Escape')
  await p.getByLabel(/Compare other manufacturers/).uncheck()
  await p.locator('article').filter({ hasText: 'Pragati Engineering' }).getByText('View details').click()
  await p.locator('dialog').getByRole('button', { name: 'Request confirmation' }).click()
  await p.getByLabel('Machine or equipment').fill('Press 42')
  await click('Submit SOS')
  await wait('SOS #1045')
  await wait('Pragati Engineering')
  await go('supplier/requests')
  await click('Request clarification')
  await p.getByLabel('Question for factory').fill('Gate number?')
  await click('Send message')
  await go('buyer/emergency')
  await click('Reply to supplier')
  await p.getByLabel('Factory reply').fill('Gate 4')
  await click('Send message')
  await go('supplier/requests')
  await p
    .getByText(/Gate 4/)
    .first()
    .waitFor()
  await click('Confirm stock')
  await p.getByLabel('Release terms').selectOption('Buy')
  await p.getByRole('checkbox').check()
  await click('Confirm offer')
  await wait('Review & reserve')
  await go('buyer/procurement')
  await click('Review offers')
  await click('Review & reserve')
  for (const box of await p.getByRole('checkbox').all()) await box.check()
  await click('Reserve for 30 min')
  for (const label of ['Mark ready', 'Mark collected', 'Mark delivered', 'Inspect receipt'])
    await click(label)
  await p.getByRole('checkbox').check()
  for (const label of ['Accept part', 'Record installation', 'Confirm restart']) await click(label)
  await wait('Restart reported')
  await go('buyer/procurement')
  await click('Completed')
  await wait('View outcome')
  await go('supplier/inventory')
  await click('Import CSV')
  async function upload(q) {
    await p.locator('input[type=file]').setInputFiles({
      name: 'inventory.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(
        'name,number,manufacturer,specs,category,quantity\nDemo sensor,XYZ123,Local,"25 mm, PNP",Sensor,' + q,
      ),
    })
  }
  await upload('-2')
  await wait('Invalid quantity or minimum')
  assert(await button('Import 1 rows').isDisabled())
  await upload('5')
  await click('Import 1 rows')
  await p.getByRole('rowheader', { name: /Demo sensor/ }).waitFor()
  await click('Edit')
  await p.getByLabel('On hand').fill('6')
  await p.getByRole('checkbox').check()
  await click('Save inventory')
  await p
    .getByRole('cell', { name: /6 releasable/ })
    .first()
    .waitFor()
  await go('buyer/search')
  await click('Clear filters')
  await p.getByLabel('Part number', { exact: true }).fill('NO-RESULT-445')
  await p.getByText(/No matching stock/).waitFor()
  await click('Raise sourcing SOS')
  await p.getByLabel('Part name').fill('Special gear')
  await click('Submit SOS')
  await wait('SOS #1046')
  await wait('No confirmed match')
  await click('Escalate')
  await wait('In coordinator queue')
  await p.setViewportSize({ width: 320, height: 740 })
  await go('buyer/overview')
  await button('Open workspace menu').focus()
  await p.keyboard.press('Enter')
  await p.locator('dialog').waitFor()
  await p.keyboard.press('Escape')
  await p.locator('dialog').waitFor({ state: 'hidden' })
  await context.setOffline(true)
  await p.reload()
  await p
    .getByText(/Cached inventory only/)
    .first()
    .waitFor()
  await go('buyer/search')
  await p.getByLabel('Minimum quantity').waitFor()
  await click('Clear filters')
  await wait('View details')
  await click('Raise SOS')
  await p.getByLabel('Part name').fill('Offline bearing')
  assert(await button('Submit SOS').isDisabled())
  await p.reload()
  await go('buyer/emergency')
  await wait('Unsent draft · Offline bearing')
  await context.setOffline(false)
  await p
    .getByText(/Reconnecting/)
    .first()
    .waitFor()
  await p.getByText(/Online · Demo/).waitFor()
  await click('Resume draft')
  assert.equal(await p.getByLabel('Part name').inputValue(), 'Offline bearing')
  assert(await button('Submit SOS').isEnabled())
  console.log(
    'PWA, roles, sourcing, handover, clock, CSV, no match, keyboard and offline draft checks passed',
  )
  assert.deepEqual(problems, [])
} catch (e) {
  await shot('work-error')
  console.log(problems)
  throw e
} finally {
  await b.close()
  await server?.close()
}
