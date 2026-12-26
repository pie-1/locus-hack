const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    type: {
      type: String,
      enum: ["station", "dpo", "mpo", "cyber_bureau", "control_room", "women_children"],
      required: true,
    },
    district: { type: String, required: true },
    municipality: { type: String, default: null },
    wards: { type: [Number], default: [] },
    phone: { type: String, default: null },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    parentUnit: { type: mongoose.Schema.Types.ObjectId, ref: "Unit", default: null },
    controlRoom: { type: mongoose.Schema.Types.ObjectId, ref: "Unit", default: null },
  },
  { timestamps: true, versionKey: false }
);

schema.index({ district: 1, type: 1 });

module.exports = mongoose.model("Unit", schema);