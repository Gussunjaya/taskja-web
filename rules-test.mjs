/* Firestore rules behavioral test against the local emulator (port 8080).
 * Run: node rules-test.mjs  — exit 0 = all assertions pass. */
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDoc, deleteDoc, serverTimestamp } from 'firebase/firestore'
import { readFileSync } from 'node:fs'

const OWNER = 'k803RJLYNQQEefcvrnOQZ67nhoI2'
const INTRUDER = 'intruder-uid-000'

const env = await initializeTestEnvironment({
  projectId: 'demo-taskja',
  firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
})
console.log('RULES_LOADED_OK (initializeTestEnvironment would throw on invalid rules)')
// Hermetic: drop any documents left by earlier runs/probes so each run starts clean.
await env.clearFirestore()

const results = []
const check = async (name, promise, shouldPass) => {
  try {
    if (shouldPass) await assertSucceeds(promise)
    else await assertFails(promise)
    results.push({ name, ok: true })
    console.log('PASS | ' + name)
  } catch (e) {
    results.push({ name, ok: false, err: String(e).slice(0, 200) })
    console.log('FAIL | ' + name + ' :: ' + String(e).slice(0, 200))
  }
}

const pingPayload = (ms) => ({ requestId: 'req-1', requestedAt: new Date(ms), origin: 'web' })

// 1. Unauthenticated write denied
await check('anon write outboundPing denied', setDoc(doc(env.unauthenticatedContext().firestore(), 'users', OWNER, 'meta', 'outboundPing'), pingPayload(Date.now())), false)

// 2. Non-owner (different uid) write to owner's ping denied
await check('intruder write owner ping denied', setDoc(doc(env.authenticatedContext(INTRUDER).firestore(), 'users', OWNER, 'meta', 'outboundPing'), pingPayload(Date.now())), false)

// 3. Owner first ping allowed
const ownerDb = env.authenticatedContext(OWNER).firestore()
await check('owner first ping allowed', setDoc(doc(ownerDb, 'users', OWNER, 'meta', 'outboundPing'), pingPayload(Date.now())), true)

// 4. Owner second ping within 5s denied (rate limit)
await check('owner ping <5s rate-limited', setDoc(doc(ownerDb, 'users', OWNER, 'meta', 'outboundPing'), pingPayload(Date.now())), false)

// 5. Owner ping after >5s allowed (simulate old requestedAt)
await env.withSecurityRulesDisabled(async (ctx) => {
  await setDoc(doc(ctx.firestore(), 'users', OWNER, 'meta', 'outboundPing'), pingPayload(Date.now() - 6000))
})
await check('owner ping >5s allowed', setDoc(doc(ownerDb, 'users', OWNER, 'meta', 'outboundPing'), pingPayload(Date.now())), true)

// 6. Delete ping denied
await check('owner delete ping denied', deleteDoc(doc(ownerDb, 'users', OWNER, 'meta', 'outboundPing')), false)

// 7. Owner read ping allowed / intruder read denied
await check('owner read ping allowed', getDoc(doc(ownerDb, 'users', OWNER, 'meta', 'outboundPing')), true)
await check('intruder read owner ping denied', getDoc(doc(env.authenticatedContext(INTRUDER).firestore(), 'users', OWNER, 'meta', 'outboundPing')), false)

// 8. discordSync: owner read allowed, any client write denied
await env.withSecurityRulesDisabled(async (ctx) => {
  await setDoc(doc(ctx.firestore(), 'users', OWNER, 'meta', 'discordSync'), { botOnline: true })
})
await check('owner read discordSync allowed', getDoc(doc(ownerDb, 'users', OWNER, 'meta', 'discordSync')), true)
await check('client write discordSync denied', setDoc(doc(ownerDb, 'users', OWNER, 'meta', 'discordSync'), { botOnline: false }), false)

// 9. Catch-all: arbitrary doc under user tree denied
await check('write random meta doc denied', setDoc(doc(ownerDb, 'users', OWNER, 'meta', 'evilDoc'), { a: 1 }), false)
await check('write random top doc denied', setDoc(doc(ownerDb, 'users', OWNER, 'secrets', 'doc1'), { a: 1 }), false)

// 10. Cross-user read denied (IDOR)
await check('intruder read owner profile denied', getDoc(doc(env.authenticatedContext(INTRUDER).firestore(), 'users', OWNER)), false)

// 11. Task write sanity: valid owner create allowed; origin=discord rejected
const now = new Date().toISOString()
const validTask = { id: 't1', title: 'Tes', priority: 'medium', dueDate: null, category: null, order: 0, completed: false, completedAt: null, origin: 'web', createdAt: now, updatedAt: now }
await check('owner create task allowed', setDoc(doc(ownerDb, 'users', OWNER, 'tasks', 't1'), validTask), true)
await check('task origin=discord rejected', setDoc(doc(ownerDb, 'users', OWNER, 'tasks', 't2'), { ...validTask, id: 't2', origin: 'discord' }), false)
await check('intruder create task in owner tree denied', setDoc(doc(env.authenticatedContext(INTRUDER).firestore(), 'users', OWNER, 'tasks', 't3'), { ...validTask, id: 't3' }), false)

// 12. Profile delete denied
await check('owner delete profile denied', deleteDoc(doc(ownerDb, 'users', OWNER)), false)

await env.cleanup()
const failed = results.filter((r) => !r.ok)
console.log(`\nRULES_TOTAL=${results.length} PASSED=${results.length - failed.length} FAILED=${failed.length}`)
process.exit(failed.length ? 1 : 0)

