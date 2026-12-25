const STATUS = {
  DRAFT: "Draft",
  WAITING_FOR_OFFICER: "WaitingForOfficer",
  IN_REVIEW: "InReview",
  APPROVED: "Approved",
  SENT: "Sent",
  ACKNOWLEDGED: "Acknowledged",
  ASSIGNED: "Assigned",
  OVERDUE: "Overdue",
  ESCALATED: "Escalated",
  CLOSED: "Closed",
};

const ROLE = {
  CALL_TAKER: "calltaker",
  OFFICER: "officer",
  SUPERVISOR: "supervisor",
  CITIZEN: "citizen",
};

const TRANSITIONS = {
  [STATUS.DRAFT]: [{ to: STATUS.IN_REVIEW, roles: [ROLE.CALL_TAKER, ROLE.OFFICER] }],
  [STATUS.WAITING_FOR_OFFICER]: [{ to: STATUS.IN_REVIEW, roles: [ROLE.OFFICER] }],
  [STATUS.IN_REVIEW]: [
    { to: STATUS.APPROVED, roles: [ROLE.OFFICER] },
    { to: STATUS.DRAFT, roles: [ROLE.OFFICER] },
  ],
  [STATUS.APPROVED]: [{ to: STATUS.SENT, roles: [ROLE.OFFICER] }],
  [STATUS.SENT]: [
    { to: STATUS.ACKNOWLEDGED, roles: [ROLE.OFFICER, ROLE.SUPERVISOR] },
    { to: STATUS.OVERDUE, roles: ["system"] },
  ],
  [STATUS.ACKNOWLEDGED]: [{ to: STATUS.ASSIGNED, roles: [ROLE.OFFICER, ROLE.SUPERVISOR] }],
  [STATUS.ASSIGNED]: [{ to: STATUS.CLOSED, roles: [ROLE.OFFICER, ROLE.SUPERVISOR] }],
  [STATUS.OVERDUE]: [
    { to: STATUS.ESCALATED, roles: ["system"] },
    { to: STATUS.ACKNOWLEDGED, roles: [ROLE.OFFICER, ROLE.SUPERVISOR] },
  ],
  [STATUS.ESCALATED]: [
    { to: STATUS.ACKNOWLEDGED, roles: [ROLE.SUPERVISOR] },
    { to: STATUS.CLOSED, roles: [ROLE.SUPERVISOR] },
  ],
  [STATUS.CLOSED]: [],
};

function canTransition(from, to, role) {
  const match = (TRANSITIONS[from] || []).find((t) => t.to === to);
  return Boolean(match && match.roles.includes(role));
}

function assertTransition(from, to, role) {
  if (!canTransition(from, to, role)) {
    const err = new Error(`Illegal transition ${from} -> ${to} for ${role}`);
    err.status = 400;
    err.code = "ILLEGAL_TRANSITION";
    throw err;
  }
}

module.exports = { STATUS, ROLE, TRANSITIONS, canTransition, assertTransition };