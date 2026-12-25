import { io } from "socket.io-client";

let socket = null;

export function connectSocket() {
  if (socket) return socket;
  socket = io("/", {
    auth: { token: localStorage.getItem("hp_token") },
    transports: ["websocket"],
  });
  return socket;
}

export function joinCase(caseId) {
  connectSocket().emit("case:join", { caseId });
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}