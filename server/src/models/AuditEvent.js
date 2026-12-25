const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    time: { type: Date, default: Date.now, index: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    actorRole: { type: String, default: "system" },
    action: { type: String, required: true, index: true },
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: "Case", default: null, index: true },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    prevHash: { type: String, required: true },
    contentHash: { type: String, required: true, unique: true },
  },
  { versionKey: false }
);

module.exports = mongoose.model("AuditEvent", schema);