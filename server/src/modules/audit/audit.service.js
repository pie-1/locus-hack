const AuditEvent = require("../../models/AuditEvent");
const { computeContentHash } = require("../../utils/auditHash");

const GENESIS_HASH = "0".repeat(64);

let chainLock = Promise.resolve();
function withChainLock(fn) {
  const next = chainLock.then(fn, fn);
  chainLock = next.catch(() => {});
  return next;
}

async function getLastHash() {
  const last = await AuditEvent.findOne().sort({ time: -1, _id: -1 }).lean();
  return last ? last.contentHash : GENESIS_HASH;
}

async function writeAudit({ actor = null, actorRole = "system", action, caseId = null, payload = {} }) {
  return withChainLock(async () => {
    const prevHash = await getLastHash();
    const time = new Date();
    const content = {
      time: time.toISOString(),
      actor: actor ? String(actor) : null,
      actorRole,
      action,
      caseId: caseId ? String(caseId) : null,
      payload,
    };
    const contentHash = computeContentHash(prevHash, content);
    return AuditEvent.create({ time, actor, actorRole, action, caseId, payload, prevHash, contentHash });
  });
}

async function verifyChain() {
  const events = await AuditEvent.find().sort({ time: 1, _id: 1 }).lean();
  let prev = GENESIS_HASH;
  for (const e of events) {
    const content = {
      time: new Date(e.time).toISOString(),
      actor: e.actor ? String(e.actor) : null,
      actorRole: e.actorRole,
      action: e.action,
      caseId: e.caseId ? String(e.caseId) : null,
      payload: e.payload,
    };
    const expected = computeContentHash(prev, content);
    if (expected !== e.contentHash || e.prevHash !== prev) {
      return { ok: false, brokenAt: e._id };
    }
    prev = e.contentHash;
  }
  return { ok: true, count: events.length };
}

module.exports = { writeAudit, verifyChain };