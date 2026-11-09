// Firefox smoke check for the manager and owner dashboards.
// Run: node apps/web/scripts/smoke-dashboards.mjs --out <dir>
//
// Starts the API (against freshfades_test), Vite and headless Firefox, seeds the test database, logs in as each role,
// opens every sidebar view and fails on an empty view, an error screen, the API error banner or a console error.
// Saves <role>-<view>.png and a normalised <role>-<view>.html per state so two runs can be compared with `diff -r`.
import { spawn, execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import net from 'node:net'

const HERE = dirname(fileURLToPath(import.meta.url))
const WEB_DIR = resolve(HERE, '..')
const API_DIR = resolve(HERE, '../../api')
const FIREFOX = '/Applications/Firefox.app/Contents/MacOS/firefox'
const TEST_DB = 'postgresql://localhost:5432/freshfades_test'
const API_PORT = 4000
const WEB_PORT = 5173
const BIDI_PORT = 9333
const WEB = `http://localhost:${WEB_PORT}`

const require = createRequire(`${API_DIR}/package.json`)
const { Client } = require('pg')
const jwt = require('jsonwebtoken')
require('dotenv').config({ path: `${API_DIR}/.env`, quiet: true })

const sleep = ms => new Promise(ok => setTimeout(ok, ms))
const slug = text => text.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const outIndex = process.argv.indexOf('--out')
if (outIndex < 0 || !process.argv[outIndex + 1]) {
  console.error('usage: node apps/web/scripts/smoke-dashboards.mjs --out <dir>')
  process.exit(2)
}
const OUT = resolve(process.argv[outIndex + 1])

function portListening(port) {
  const probe = host => new Promise(ok => {
    const socket = net.connect({ port, host })
    socket.once('connect', () => { socket.destroy(); ok(true) })
    socket.once('error', () => ok(false))
  })
  return Promise.all(['127.0.0.1', '::1'].map(probe)).then(r => r.some(Boolean))
}

/** PIDs listening on a port, found with lsof; used only for ports that were free before this run started. */
function listenerPids(port) {
  try {
    return execFileSync('lsof', ['-ti', `tcp:${port}`, '-sTCP:LISTEN'], { encoding: 'utf8' }).split('\n').filter(Boolean).map(Number)
  } catch { return [] }
}

const children = []
function start(name, command, args, options) {
  // detached: the child leads its own process group, so the group holds only what this script started.
  const child = spawn(command, args, { ...options, detached: true, stdio: ['ignore', 'pipe', 'pipe'] })
  const log = []
  const keep = chunk => { log.push(String(chunk)); if (log.length > 200) log.shift() }
  child.stdout.on('data', keep)
  child.stderr.on('data', keep)
  const entry = { name, child, log }
  children.push(entry)
  return entry
}

async function waitFor(label, check, tries = 120) {
  for (let i = 0; i < tries; i++) {
    if (await check()) return
    await sleep(500)
  }
  throw new Error(`timed out waiting for ${label}`)
}

const alive = pid => { try { process.kill(pid, 0); return true } catch { return false } }
const signalGroup = (pid, signal) => { try { process.kill(-pid, signal) } catch { /* already gone */ } }

async function stopAll(extraPids) {
  for (const { child } of children) if (child.pid) signalGroup(child.pid, 'SIGTERM')
  for (const pid of extraPids) { try { process.kill(pid, 'SIGTERM') } catch { /* gone */ } }
  await sleep(1500)
  for (const { child } of children) if (child.pid) signalGroup(child.pid, 'SIGKILL')
  for (const pid of extraPids) if (alive(pid)) { try { process.kill(pid, 'SIGKILL') } catch { /* gone */ } }
  await sleep(300)
}

// ---------------------------------------------------------------- seed
async function seed() {
  const db = new Client({ connectionString: TEST_DB })
  await db.connect()
  try {
    const name = (await db.query('SELECT current_database() AS n')).rows[0].n
    if (name !== 'freshfades_test') throw new Error(`refusing to seed ${name}`)
    await db.query(`TRUNCATE payments, audit_log, barbers, users, bookings, product_orders, inventory_items,
      password_reset_tokens RESTART IDENTITY CASCADE`)
    await db.query(`INSERT INTO users (id, username, password_hash, role, branch_id) VALUES
      (1, 'owner', 'x', 'owner', NULL), (2, 'mgr-mulanje', 'x', 'manager', 'mulanje')`)
    await db.query(`INSERT INTO barbers (id, branch_id, name, active) VALUES
      ('chisomo', 'mulanje', 'Chisomo Phiri', true),
      ('mphatso-banda', 'mulanje', 'Mphatso Banda', true),
      ('gone', 'mulanje', 'Inactive Barber', false),
      ('kondwani', 'salima-kamuzu', 'Kondwani Mwale', true),
      ('takondwa', 'salima-town', 'Takondwa Banda', true)`)
    // booking_date is the Blantyre calendar day, as the app computes it.
    await db.query(`INSERT INTO bookings (branch_id, services, barber, customer_name, customer_phone, booking_date, time_slot, price, status) VALUES
      ('mulanje', ARRAY['Haircut & Shave'], 'Chisomo Phiri', 'Smoke Customer One', '+265991000001', (now() AT TIME ZONE 'Africa/Blantyre')::date, '09:00', 'MK 10,000', 'confirmed'),
      ('mulanje', ARRAY['Haircut'], 'Mphatso Banda', 'Smoke Customer Two', '+265991000002', (now() AT TIME ZONE 'Africa/Blantyre')::date, '11:30', 'MK 7,000', 'confirmed'),
      ('salima-kamuzu', ARRAY['Haircut'], 'Kondwani Mwale', 'Smoke Customer Three', '+265991000003', (now() AT TIME ZONE 'Africa/Blantyre')::date, '10:00', 'MK 7,000', 'confirmed'),
      ('salima-town', ARRAY['Beard Trim'], 'Takondwa Banda', 'Smoke Customer Four', '+265991000004', (now() AT TIME ZONE 'Africa/Blantyre')::date, '14:00', 'MK 5,000', 'confirmed')`)
    await db.query(`INSERT INTO payments (branch_id, cashier, customer_name, type, service_name, barber_id, total_amount, tip_amount, payment_method, created_at) VALUES
      ('mulanje', 'mgr-mulanje', 'Smoke Payer Mulanje', 'service', 'Haircut & Shave', 'mphatso-banda', 10000, 500, 'cash', now() - interval '2 minutes'),
      ('salima-kamuzu', 'owner', 'Smoke Payer Kamuzu', 'service', 'Haircut', 'kondwani', 7000, 0, 'cash', now() - interval '3 minutes'),
      ('salima-town', 'owner', 'Smoke Payer Town', 'service', 'Beard Trim', 'takondwa', 5000, 0, 'cash', now() - interval '4 minutes')`)
    await db.query(`INSERT INTO inventory_items (branch_id, name, category, stock, price) VALUES
      ('mulanje', 'Smoke Pomade', 'Hair', 6, 15000), ('mulanje', 'Smoke Beard Oil', 'Beard', 2, 18000),
      ('salima-kamuzu', 'Smoke Pomade', 'Hair', 9, 15000), ('salima-town', 'Smoke Clippers', 'Tools', 4, 85000)`)
  } finally {
    await db.end()
  }
}

// ---------------------------------------------------------------- HTML normalisation
function normaliser() {
  const now = new Date()
  const dateTexts = new Set()
  for (const locale of ['en-GB', 'en-US']) {
    for (const opts of [
      { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
      { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' },
      { day: 'numeric', month: 'long', year: 'numeric' },
      { day: 'numeric', month: 'short', year: 'numeric' },
      { weekday: 'long', day: 'numeric', month: 'long' },
      { weekday: 'short', day: 'numeric', month: 'short' },
      { day: 'numeric', month: 'short' },
      { day: '2-digit', month: '2-digit', year: 'numeric' },
    ]) dateTexts.add(now.toLocaleDateString(locale, opts))
  }
  dateTexts.add(new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Blantyre' }).format(now))
  dateTexts.add(now.toLocaleDateString('en-CA'))
  const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const dateRe = new RegExp([...dateTexts].sort((a, b) => b.length - a.length).map(escape).join('|'), 'g')
  return html => html
    .replace(/\sstyle="[^"]*"/g, '')
    .replace(/«r[0-9a-z]+»|_r_[0-9a-z]+_|:r[0-9a-z]+:/gi, 'ID')
    .replace(dateRe, 'TODAY')
    .replace(/\b\d{1,2}:\d{2}(:\d{2})?(\s?[APap][Mm])?/g, 'HH:MM')
}

// ---------------------------------------------------------------- BiDi
async function connectBidi() {
  const ws = new WebSocket(`ws://127.0.0.1:${BIDI_PORT}/session`)
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('BiDi connect failed')) })
  let id = 0
  const waiting = new Map()
  const entries = []
  ws.onmessage = m => {
    const d = JSON.parse(m.data)
    if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id) }
    else if (d.method === 'log.entryAdded') entries.push(d.params)
  }
  const send = async (method, params) => {
    const n = ++id
    const d = await new Promise(ok => { waiting.set(n, ok); ws.send(JSON.stringify({ id: n, method, params })) })
    if (d.type === 'error') throw new Error(`${method}: ${d.error} ${d.message}`)
    return d.result
  }
  await send('session.new', { capabilities: {} })
  await send('session.subscribe', { events: ['log.entryAdded'] })
  const context = (await send('browsingContext.getTree', {})).contexts[0].context
  await send('browsingContext.setViewport', { context, viewport: { width: 1280, height: 900 } })
  const run = async expression => {
    const r = await send('script.evaluate', {
      expression: `(async () => JSON.stringify(await (${expression})))()`, target: { context }, awaitPromise: true,
    })
    if (r.type === 'exception') throw new Error(r.exceptionDetails.text)
    const v = r.result.value
    return v === undefined ? undefined : JSON.parse(v)
  }
  return {
    send, run, entries,
    go: url => send('browsingContext.navigate', { context, url, wait: 'complete' }),
    shot: async file => writeFile(file, Buffer.from((await send('browsingContext.captureScreenshot', { context })).data, 'base64')),
    close: async () => { await send('session.end', {}).catch(() => {}); ws.close() },
  }
}

// ---------------------------------------------------------------- the check
const pageProbe = `(() => {
  const main = document.querySelector('main')
  const banner = [...document.querySelectorAll('main p')].some(p => p.classList.contains('text-red-700') && p.nextElementSibling && p.nextElementSibling.textContent.trim() === '✕')
  return {
    hasMain: !!main,
    mainText: main ? main.innerText.trim().length : 0,
    boundary: document.body.innerText.includes('Something went wrong'),
    banner,
    bannerText: banner ? [...document.querySelectorAll('main p.text-red-700')].map(p => p.textContent).join(' | ') : '',
    skeletons: document.querySelectorAll('[class*="animate-pulse"]').length,
    html: document.body.innerHTML,
  }
})()`

/** Waits until no skeletons show and the DOM has stopped changing for a second. */
async function settle(b) {
  let last = ''
  let stable = 0
  for (let i = 0; i < 80; i++) {
    const p = await b.run(pageProbe)
    if (p.skeletons === 0 && p.html === last) stable++
    else stable = 0
    last = p.html
    if (stable >= 4) return p
    await sleep(250)
  }
  return b.run(pageProbe)
}

async function main() {
  await mkdir(OUT, { recursive: true })
  for (const [name, port] of [['API', API_PORT], ['Vite', WEB_PORT], ['Firefox BiDi', BIDI_PORT]]) {
    if (await portListening(port)) throw new Error(`refusing to start: port ${port} (${name}) is already in use`)
  }

  const profile = await mkdtemp(join(tmpdir(), 'ff-smoke-profile-'))
  const listeners = []
  let browser
  const failures = []
  let states = 0
  try {
    await seed()

    start('api', `${API_DIR}/node_modules/.bin/ts-node-dev`, ['--respawn', 'src/index.ts'], {
      cwd: API_DIR, env: { ...process.env, DATABASE_URL: TEST_DB },
    })
    start('vite', `${WEB_DIR}/node_modules/.bin/vite`, ['--port', String(WEB_PORT), '--strictPort'], { cwd: WEB_DIR })
    const firefox = start('firefox', FIREFOX, ['--headless', '--no-remote', '--profile', profile, '--remote-debugging-port', String(BIDI_PORT), 'about:blank'], {})

    await waitFor('API', async () => {
      try { return (await fetch(`http://127.0.0.1:${API_PORT}/api/staff/branch/mulanje`)).ok } catch { return false }
    })
    await waitFor('Vite', async () => { try { return (await fetch(WEB)).ok } catch { return false } })
    await waitFor('Firefox BiDi', () => firefox.log.join('').includes('WebDriver BiDi listening'))
    listeners.push(...listenerPids(API_PORT), ...listenerPids(WEB_PORT), ...listenerPids(BIDI_PORT))

    // Confirm the API really is on the test database.
    const probe = await (await fetch(`http://127.0.0.1:${API_PORT}/api/staff/branch/mulanje`)).json()
    if (!probe.barbers.some(x => x.name === 'Mphatso Banda')) throw new Error('API is not on the test database')

    browser = await connectBidi()
    const normalise = normaliser()
    const secret = process.env.JWT_SECRET
    if (!secret) throw new Error('JWT_SECRET missing from apps/api/.env')

    const roles = [
      { role: 'manager', route: 'manager', user: 'mgr-mulanje', storedRole: 'MANAGER', branch: 'mulanje', claims: { sub: 2, username: 'mgr-mulanje', role: 'manager', branchId: 'mulanje' } },
      { role: 'owner', route: 'owner', user: 'owner', storedRole: 'OWNER', branch: '', claims: { sub: 1, username: 'owner', role: 'owner', branchId: null } },
    ]
    const navButtons = `[...document.querySelectorAll('aside nav button:not([aria-expanded])')]`

    for (const r of roles) {
      const token = jwt.sign(r.claims, secret, { algorithm: 'HS256', expiresIn: '30m' })
      await browser.go(`${WEB}/#/login`)
      await browser.run(`(() => { localStorage.clear(); localStorage.setItem('ff_token', ${JSON.stringify(token)}); localStorage.setItem('ff_user', ${JSON.stringify(r.user)}); localStorage.setItem('ff_role', ${JSON.stringify(r.storedRole)}); localStorage.setItem('ff_branch', ${JSON.stringify(r.branch)}); localStorage.setItem('ff_must_change', ''); return 1 })()`)
      await browser.go(`${WEB}/#/${r.route}`)
      await browser.run('(location.reload(), 1)').catch(() => {})
      await sleep(1500)

      const record = async state => {
        const p = await settle(browser)
        const problems = []
        if (!p.hasMain || p.mainText === 0) problems.push('main area is empty')
        if (p.boundary) problems.push('error boundary is showing')
        if (p.banner) problems.push(`API error banner: ${p.bannerText}`)
        for (const e of browser.entries.splice(0).filter(e => e.level === 'error')) {
          problems.push(`console error: ${String(e.text).slice(0, 300)}`)
        }
        await browser.shot(join(OUT, `${r.role}-${state}.png`))
        await writeFile(join(OUT, `${r.role}-${state}.html`), normalise(p.html) + '\n')
        states++
        for (const problem of problems) failures.push(`${r.role} / ${state}: ${problem}`)
      }
      const clickText = text => browser.run(`(() => { const b = [...document.querySelectorAll('button')].find(e => e.innerText.trim() === ${JSON.stringify(text)}); if (b) b.click(); return !!b })()`)

      // Wait for the sidebar, open every collapsible group so all items exist, then read the items from the sidebar itself.
      await waitFor('sidebar', () => browser.run(`!!document.querySelector('aside nav button')`), 60)
      await browser.run(`(() => { document.querySelectorAll('aside nav button[aria-expanded="false"]').forEach(b => b.click()); return 1 })()`)
      await sleep(400)
      const labels = await browser.run(`${navButtons}.map(b => b.innerText.trim().replace(/\\s*\\n\\s*\\d+$/, ''))`)
      if (labels.length < 8) throw new Error(`${r.role}: only found ${labels.length} sidebar items (${labels.join(', ')})`)

      for (const [index, label] of labels.entries()) {
        await browser.run(`(() => { ${navButtons}[${index}].click(); return 1 })()`)
        await sleep(300)
        await record(slug(label))

        if (r.role === 'manager' && label === 'Appointments') {
          if (!(await clickText('New booking'))) failures.push('manager / Appointments: no "New booking" button')
          else {
            await record('appointments-new-booking')
            await clickText('Cancel')
            await sleep(300)
          }
        }
        if (label === 'Barbers') {
          if (!(await clickText('Add Barber'))) failures.push(`${r.role} / Barbers: no "Add Barber" button`)
          else {
            await record('barbers-add-barber')
            await clickText('Cancel')
            await sleep(300)
          }
        }
      }
    }
  } finally {
    if (browser) await browser.close().catch(() => {})
    await stopAll(listeners)
    await rm(profile, { recursive: true, force: true })
    const leftovers = [API_PORT, WEB_PORT, BIDI_PORT].filter(p => listenerPids(p).length)
    if (leftovers.length) console.error(`warning: ports still listening after cleanup: ${leftovers.join(', ')}`)
  }

  if (failures.length) {
    console.error(`SMOKE FAILED (${failures.length} problem${failures.length === 1 ? '' : 's'}, ${states} states captured in ${OUT}):`)
    for (const f of failures) console.error(`  - ${f}`)
    process.exit(1)
  }
  console.log(`SMOKE PASSED: ${states} states captured in ${OUT}`)
}

main().catch(error => {
  console.error(`SMOKE FAILED: ${error.message}`)
  process.exit(1)
})
