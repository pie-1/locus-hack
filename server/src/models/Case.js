const mongoose = require("mongoose");
const { STATUS } = require("./statusMachine");

const fieldSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    value: { type: mongoose.Schema.Types.Mixed, default: null },
    audioStart: { type: Number, default: null },
    audioEnd: { type: Number, default: null },
    confidence: { type: Number, default: null },
    needsConfirmation: { type: Boolean, default: false },
    confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    confirmedAt: { type: Date, default: null },
    corrections: [
      {
        oldValue: { type: mongoose.Schema.Types.Mixed },
        newValue: { type: mongoose.Schema.Types.Mixed },
        editedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        editedAt: { type: Date, default: Date.now },
        reason: { type: String, default: null },
      },
    ],
  },
  { _id: false }
);

const caseSchema = new mongoose.Schema(
  {
    caseNo: { type: String, required: true, unique: true, index: true },
    source: { type: String, enum: ["call", "walkin", "online"], required: true },
    status: { type: String, enum: Object.values(STATUS), default: STATUS.DRAFT, index: true },
    priority: { type: String, enum: ["low", "normal", "high"], default: "normal" },
    callClass: { type: String, enum: ["EMERGENCY", "INTERMEDIATE", "SCAM", null], default: null },

    complainant: {
      name: { type: String, default: null },
      phone: { type: String, default: null },
      address: { type: String, default: null },
    },
    incident: {
      type: { type: String, default: null },
      placeText: { type: String, default: null },
      ward: { type: Number, default: null },
      timeText: { type: String, default: null },
      bsDate: { type: String, default: null },
      gregorian: { type: Date, default: null },
    },

    fields: { type: [fieldSchema], default: [] },
    missingFields: [
      {
        key: { type: String },
        question: { type: String },
      },
    ],

    formType: { type: String, default: "Schedule5" },
    recordingId: { type: mongoose.Schema.Types.ObjectId, ref: "Recording", default: null },

    firstResponseDueAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    approvedAt: { type: Date, default: null },

    trackingToken: { type: String, default: null, index: true },
  },
  { timestamps: true, versionKey: false }
);

caseSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Case", caseSchema);