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
    receiptNo: { type: String, default: null },
    source: { type: String, enum: ["call", "walkin", "online"], required: true },
    status: { type: String, enum: Object.values(STATUS), default: STATUS.DRAFT, index: true },
    priority: { type: String, enum: ["A", "B", "C", "S"], default: "C" },
    sensitive: { type: Boolean, default: false },

    complainant: {
      name: { type: String, default: null },
      phone: { type: String, default: null },
      address: { type: String, default: null },
    },
    location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      addressLabel: { type: String, default: null },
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
    missingFields: [{ key: { type: String }, question: { type: String } }],
    transcript: {
      originalText: String,
      translatedText: String,
      detectedLanguage: String,
      targetLanguage: String,
    },
    classification: {
      caseType: String,
      confidence: Number,
      summary: String,
      reason: String,
      reviewRequired: Boolean,
    },

    formType: { type: String, default: "Schedule5" },
    legalCardId: { type: mongoose.Schema.Types.ObjectId, ref: "LegalCard", default: null },

    firstResponseDueAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    approvedAt: { type: Date, default: null },
    approvalProof: {
      method: { type: String, default: null },
      faceMatch: { type: Boolean, default: null },
      faceDistance: { type: Number, default: null },
      badgeId: { type: String, default: null },
      officerName: { type: String, default: null },
      officerRank: { type: String, default: null },
      verifiedAt: { type: Date, default: null },
    },

    trackingToken: { type: String, default: null, index: true },
  },
  { timestamps: true, versionKey: false }
);

caseSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Case", caseSchema);