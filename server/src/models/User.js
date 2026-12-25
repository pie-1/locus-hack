const mongoose = require("mongoose");
const { ROLE } = require("./statusMachine");

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: Object.values(ROLE), required: true },
    unitId: { type: mongoose.Schema.Types.ObjectId, ref: "Unit", default: null },
    shift: { type: String, default: null },
  },
  { timestamps: true, versionKey: false }
);

module.exports = mongoose.model("User", schema);