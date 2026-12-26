const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    titleNp: { type: String, required: true },
    titleEn: { type: String, required: true },

    actName: { type: String, required: true },
    sectionRefs: { type: [String], default: [] },

    summaryNp: { type: String, required: true },
    whatYouCanDo: { type: [String], default: [] },
    whatToBring: { type: [String], default: [] },
    nextStep: { type: String, required: true },

    rights: { type: [String], default: [] },
    whatPoliceCannotDo: { type: [String], default: [] },
    constitutionalRefs: { type: [String], default: [] },
    complaintIfViolated: { type: [String], default: [] },

    recommendedUnitTypes: { type: [String], default: [] },
    emergencyNumber: { type: String, default: "100" },
    helpline: { type: String, default: null },

    disclaimer: {
      type: String,
      default: "यो सामान्य जानकारी मात्र हो, कानूनी सल्लाह होइन। कानूनी परामर्शका लागि वकिल वा प्रहरी अधिकारीमा सोध्नुहोस्।",
    },
    verifiedBy: { type: String, default: null },
  },
  { timestamps: true, versionKey: false }
);

module.exports = mongoose.model("LegalCard", schema);