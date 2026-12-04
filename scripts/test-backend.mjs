// Backend checks: profile isolation, saving, guest (nothing stored), curl per profile.
//   PORT=3300 npm run dev:curl      (other terminal)
//   BASE=http://localhost:3300 node scripts/test-backend.mjs
// Touches the "test" and "final" profiles (reset at the end). Never use against data you want to keep.
const BASE = process.env.BASE ?? 'http://localhost:3000'
let failed = 0
const ok = (cond, name, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  ' + extra}`)
  if (!cond) failed++
}
const as = (profile) => ({ cookie: `museum_profile=${profile}`, 'content-type': 'application/json' })
const get = (path, profile, h = {}) => fetch(BASE + path, { headers: { ...(profile ? as(profile) : {}), ...h } })
const put = (profile, progress, reset = false) =>
  fetch(BASE + '/api/progress', { method: 'PUT', headers: as(profile), body: JSON.stringify({ progress, reset }) })
const ctext = (path, init = {}) => fetch(BASE + path, { ...init, headers: { 'user-agent': 'curl/8.0', accept: '*/*', ...(init.headers ?? {}) } }).then((r) => r.text())
const FUT = 'f2028-translator'

// --- profiles & session
const list = await (await get('/api/profiles')).json()
ok(list.profiles.map((p) => p.id).join() === 'test,final,guest', 'profiles = test, final, guest', JSON.stringify(list))
let r = await fetch(BASE + '/api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ profile: 'test' }) })
ok(r.status === 200 && /museum_profile=test/.test(r.headers.get('set-cookie') ?? '') && /Max-Age/.test(r.headers.get('set-cookie')), 'login test sets a lasting cookie')
r = await fetch(BASE + '/api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ profile: 'guest' }) })
ok(r.status === 200 && /museum_profile=guest/.test(r.headers.get('set-cookie') ?? '') && !/Max-Age/.test(r.headers.get('set-cookie')), 'login guest sets a session-only cookie')
r = await fetch(BASE + '/api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ profile: 'admin' }) })
ok(r.status === 400, 'unknown profile rejected (400)')
r = await get('/api/progress')
ok(r.status === 401, 'progress without a profile = 401')

// --- start clean
await put('test', { fragmentsFound: [] }, true)
await put('final', { fragmentsFound: [] }, true)

// --- isolation between test and final
await put('test', { fragmentsFound: ['frag-a', 'frag-b'], playerName: 'Alice', chips: 7, vaultUnlocked: true })
await put('final', { fragmentsFound: ['frag-z'], playerName: 'Bob', chips: 3 })
let t = await (await get('/api/progress', 'test')).json()
let f = await (await get('/api/progress', 'final')).json()
ok(t.progress.playerName === 'Alice' && t.progress.fragmentsFound.length === 2 && t.progress.chips === 7, 'test keeps its own progress', JSON.stringify(t.progress))
ok(f.progress.playerName === 'Bob' && f.progress.fragmentsFound.join() === 'frag-z' && !f.progress.vaultUnlocked, 'final keeps its own progress', JSON.stringify(f.progress))

// merge rules: fragments never lost, current values replaced
await put('test', { fragmentsFound: ['frag-c'], chips: 9 })
t = await (await get('/api/progress', 'test')).json()
ok(t.progress.fragmentsFound.length === 3 && t.progress.chips === 9 && t.progress.vaultUnlocked === true, 'merge: fragments union, flags kept, chips replaced', JSON.stringify(t.progress))
r = await fetch(BASE + '/api/progress', { method: 'PUT', headers: as('test'), body: JSON.stringify({ progress: 'junk' }) })
ok(r.status === 400, 'bad payload rejected (400)')
await put('test', { fragmentsFound: ['x'.repeat(200), 'ok-1'], evil: 'x', chips: -5, scene: 'nope' })
t = await (await get('/api/progress', 'test')).json()
ok(!('evil' in t.progress) && t.progress.chips === 9 && !t.progress.fragmentsFound.some((x) => x.length > 60), 'sanitised: unknown keys, bad numbers and long strings dropped', JSON.stringify(t.progress))

// --- curl: restore on test must not touch final (nor guest)
const eid = process.env.EXHIBIT ?? FUT
const before = await (await get('/api/state', 'test')).json()
const restoreOut = await ctext(`/u/test/exhibit/${eid}/restore`, { method: 'POST', body: 'action=listen', headers: { 'content-type': 'application/x-www-form-urlencoded' } })
ok(/profile: test|profil: test/.test(restoreOut) && !/Unknown|inconnu|not found|introuvable/i.test(restoreOut), `curl restore on /u/test works (${eid})`, restoreOut.slice(0, 300))
const after = await (await get('/api/state', 'test')).json()
const finalState = await (await get('/api/state', 'final')).json()
ok(after.restores === before.restores + 1, 'restore counted for test', JSON.stringify({ before: before.restores, after: after.restores }))
ok(finalState.restores === 0 || finalState.restores === undefined, 'restore did not touch final', JSON.stringify(finalState))
ok((after.memory[eid] ?? 0) > (before.memory[eid] ?? 0), 'memory score of the exhibit went up for test', JSON.stringify({ b: before.memory[eid], a: after.memory[eid] }))
// the website (progress API) sees the curl restore
t = await (await get('/api/progress', 'test')).json()
ok((t.memory[eid] ?? 0) === after.memory[eid], 'web /api/progress sees the curl restore')

// curl default profile = final
ok(/profil[e]?: final/.test(await ctext('/?color=0')), 'curl without prefix uses final')
ok((await ctext('/u/nobody/timeline')).includes('/u/guest'), 'curl unknown profile lists the valid ones incl. guest')

// --- GUEST: nothing stored
const gBefore = await (await get('/api/state', 'guest')).json()
r = await put('guest', { fragmentsFound: ['frag-g'], playerName: 'Ghost', chips: 99 })
const gPut = await r.json()
ok(r.status === 200 && gPut.stored === false, 'guest PUT accepted but not stored', JSON.stringify(gPut))
let g = await (await get('/api/progress', 'guest')).json()
ok(g.guest === true && g.progress === null && Object.keys(g.memory).length === 0, 'guest GET is always empty', JSON.stringify(g))
const gRestore = await ctext(`/u/guest/exhibit/${eid}/restore`, { method: 'POST', body: 'action=listen', headers: { 'content-type': 'application/x-www-form-urlencoded' } })
ok(/guest/i.test(gRestore) && /rien n|nothing is saved/.test(gRestore), 'guest curl says nothing is saved')
const gAfter = await (await get('/api/state', 'guest')).json()
ok(gAfter.restores === 0 && Object.keys(gAfter.memory).length === 0, 'guest restore left no state', JSON.stringify(gAfter))
await ctext('/u/guest/journal')
g = await (await get('/api/progress', 'guest')).json()
ok(!g.journalRead, 'guest journal read is not remembered')
ok(JSON.stringify(gBefore.memory) === JSON.stringify(gAfter.memory), 'guest state identical before/after')
// and it did not leak into the others
t = await (await get('/api/progress', 'test')).json()
f = await (await get('/api/progress', 'final')).json()
ok(t.progress.playerName === 'Alice' && f.progress.playerName === 'Bob', 'guest activity did not touch test/final')
ok(!JSON.stringify([t, f]).includes('Ghost'), 'guest data appears nowhere')

// --- reset only affects the one profile
await put('test', { fragmentsFound: [] }, true)
t = await (await get('/api/progress', 'test')).json()
f = await (await get('/api/progress', 'final')).json()
ok((t.progress.fragmentsFound ?? []).length === 0 && f.progress.playerName === 'Bob', 'reset of test leaves final intact')
await put('final', { fragmentsFound: [] }, true) // leave both clean

console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll backend checks passed')
process.exit(failed ? 1 : 0)
