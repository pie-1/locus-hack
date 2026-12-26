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
  CITIZEN: "citizen",
  CALL_TAKER: "calltaker",
  OFFICER: "officer",
  SUPERVISOR: "supervisor",
  ADMIN: "admin",
  DEPARTMENT: "department",
};

const TRANSITIONS = {
  [STATUS.DRAFT]: [{ to: STATUS.IN_REVIEW, roles: [ROLE.CALL_TAKER, ROLE.OFFICER, ROLE.SUPERVISOR, ROLE.DEPARTMENT] }],
  [STATUS.WAITING_FOR_OFFICER]: [{ to: STATUS.IN_REVIEW, roles: [ROLE.OFFICER, ROLE.SUPERVISOR, ROLE.DEPARTMENT] }],
  [STATUS.IN_REVIEW]: [
    { to: STATUS.APPROVED, roles: [ROLE.OFFICER, ROLE.DEPARTMENT] },
    { to: STATUS.DRAFT, roles: [ROLE.OFFICER, ROLE.DEPARTMENT] },
  ],
  [STATUS.APPROVED]: [{ to: STATUS.SENT, roles: [ROLE.OFFICER, ROLE.SUPERVISOR, ROLE.DEPARTMENT] }],
  [STATUS.SENT]: [
    { to: STATUS.ACKNOWLEDGED, roles: [ROLE.OFFICER, ROLE.SUPERVISOR, ROLE.DEPARTMENT] },
    { to: STATUS.OVERDUE, roles: ["system"] },
  ],
  [STATUS.ACKNOWLEDGED]: [{ to: STATUS.ASSIGNED, roles: [ROLE.OFFICER, ROLE.SUPERVISOR, ROLE.DEPARTMENT] }],
  [STATUS.ASSIGNED]: [{ to: STATUS.CLOSED, roles: [ROLE.OFFICER, ROLE.SUPERVISOR, ROLE.DEPARTMENT] }],
  [STATUS.OVERDUE]: [
    { to: STATUS.ESCALATED, roles: ["system"] },
    { to: STATUS.ACKNOWLEDGED, roles: [ROLE.OFFICER, ROLE.SUPERVISOR, ROLE.DEPARTMENT] },
  ],
  [STATUS.ESCALATED]: [
    { to: STATUS.ACKNOWLEDGED, roles: [ROLE.SUPERVISOR, ROLE.ADMIN, ROLE.DEPARTMENT] },
    { to: STATUS.CLOSED, roles: [ROLE.SUPERVISOR, ROLE.ADMIN, ROLE.DEPARTMENT] },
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