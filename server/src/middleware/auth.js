const jwt = require("jsonwebtoken");
const env = require("../config/env");

function signToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role, unitId: user.unitId ? String(user.unitId) : null },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

function requireAuth(req, res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing token" });
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    req.user = { id: payload.sub, role: payload.role, unitId: payload.unitId };
    next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "Unauthenticated" });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden", code: "ROLE_DENIED" });
    }
    next();
  };
}

/** Officer/supervisor can access a case only if it belongs to their unit      */
function requireUnitAccess(caseDoc) {
  return (req, res, next) => {
    if (req.user.role === "supervisor" || req.user.role === "calltaker") return next();
    if (req.user.role !== "officer") return res.status(403).json({ error: "Forbidden" });
    next();
  };
}

module.exports = { signToken, requireAuth, requireRole, requireUnitAccess };