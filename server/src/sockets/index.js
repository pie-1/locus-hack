const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const env = require("../config/env");

let io = null;

function initSockets(httpServer) {
  io = new Server(httpServer, { cors: { origin: "*" } });

  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error("Missing token"));
    try {
      const payload = jwt.verify(token, env.JWT_SECRET);
      socket.user = { id: payload.sub, role: payload.role, unitId: payload.unitId };
      return next();
    } catch {
      return next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("case:join", ({ caseId }) => {
      if (caseId) socket.join(`case:${caseId}`);
    });
  });

  return io;
}

function emitToCase(caseId, event, payload) {
  if (!io) return;
  io.to(`case:${caseId}`).emit(event, payload);
}

module.exports = { initSockets, emitToCase };