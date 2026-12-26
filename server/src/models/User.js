const mongoose = require("mongoose");
const { ROLE } = require("./statusMachine");

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, unique: true, lowercase: true, trim: true, sparse: true },
    phone: { type: String, unique: true, sparse: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: Object.values(ROLE), required: true },
    unitId: { type: mongoose.Schema.Types.ObjectId, ref: "Unit", default: null },

    // Police identity
    badgeId: { type: String, default: null, index: true },
    rank: { type: String, default: null },
    citizenNo: { type: String, default: null },
    district: { type: String, default: null },

    // Department account fields
    departmentName: { type: String, default: null },
    departmentType: {
      type: String,
      enum: ["station", "dpo", "mpo", "cyber_bureau", "control_room", "women_children", null],
      default: null,
    },
    addressLabel: { type: String, default: null },

    // Shared location
    location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      addressLabel: { type: String, default: null },
    },

    // Biometric template only (never raw photo)
    faceDescriptor: { type: [Number], default: null },
  },
  { timestamps: true, versionKey: false }
);

module.exports = mongoose.model("User", schema);