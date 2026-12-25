const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: "Case", required: true, index: true },
    fromUnit: { type: mongoose.Schema.Types.ObjectId, ref: "Unit", default: null },
    toUnit: { type: mongoose.Schema.Types.ObjectId, ref: "Unit", required: true },
    suggestedUnit: { type: mongoose.Schema.Types.ObjectId, ref: "Unit", default: null },
    matchReason: { type: String, default: null },
    routingVersion: { type: String, default: "v1" },

    sentAt: { type: Date, default: Date.now },
    dueAt: { type: Date, required: true, index: true },
    ackAt: { type: Date, default: null },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    escalationLevel: {
      type: String,
      enum: ["station", "supervisor", "district_control_room"],
      default: "station",
    },
    status: {
      type: String,
      enum: ["Sent", "Acknowledged", "Assigned", "Overdue", "Escalated"],
      default: "Sent",
      index: true,
    },
  },
  { timestamps: true, versionKey: false }
);

module.exports = mongoose.model("Handoff", schema);