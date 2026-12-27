const Unit = require("../../models/Unit");
const LegalCard = require("../../models/LegalCard");
const ai = require("../ai/ai.client");
const { haversineKm } = require("../../utils/geo");

const CARD_KEYS = ["cyber_fraud", "theft", "domestic_violence", "missing_person", "sexual_offence", "traffic"];

function heuristicCaseType(text = "") {
  const t = text.toLowerCase();
  if (/(hack|facebook|online|cyber|bank|wallet|fraud|ठगी|ह्याक|अनलाइन|बैंक)/.test(t)) return "cyber_fraud";
  if (/(hurt|beat|violence|abuse|घरेलु|कुटपिट|हिंसा)/.test(t)) return "domestic_violence";
  if (/(missing|lost|हरायो|बेपत्ता|हराएको)/.test(t)) return "missing_person";
  if (/(rape|assault|यौन)/.test(t)) return "sexual_offence";
  if (/(accident|traffic|license|लाइसेन्स|दुर्घटना|सवारी)/.test(t)) return "traffic";
  // Removed: return "theft" — default to UNCLASSIFIED to force manual review
  return "unclassified";
}

async function triage({ text, location }) {
  let aiResult = null;
  try {
    aiResult = await ai.triage({ text, location: location || null });
  } catch {
    aiResult = null;
  }

  const cards = await LegalCard.find().lean();
  const units = await Unit.find().lean();

  const fallbackKey = heuristicCaseType(text);
  let caseType = CARD_KEYS.includes(aiResult?.caseType) ? aiResult.caseType : fallbackKey;
  let card =
    cards.find((c) => c.key === (aiResult?.suggestedCardKey || caseType)) ||
    cards.find((c) => c.key === caseType) ||
    cards[0] ||
    null;

  const allowedTypes = new Set(
    card?.recommendedUnitTypes?.length
      ? card.recommendedUnitTypes
      : aiResult?.suggestedUnitType
      ? [aiResult.suggestedUnitType]
      : ["station", "dpo"]
  );

  const ranked = units
    .filter((u) => allowedTypes.has(u.type) || card?.recommendedUnitTypes?.length === 0)
    .map((u) => ({ ...u, distanceKm: location ? haversineKm(location, u) : null }))
    .sort((a, b) => {
      const aFit = allowedTypes.has(a.type) ? 0 : 1;
      const bFit = allowedTypes.has(b.type) ? 0 : 1;
      if (aFit !== bFit) return aFit - bFit;
      return (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity);
    })
    .slice(0, 8);

  return {
    caseType,
    suggestedCardKey: card?.key || null,
    reason: aiResult?.reason || "Chosen from the case type you described.",
    card: card
      ? {
          key: card.key,
          titleNp: card.titleNp,
          titleEn: card.titleEn,
          actName: card.actName,
          sectionRefs: card.sectionRefs,
          summaryNp: card.summaryNp,
          whatYouCanDo: card.whatYouCanDo,
          whatToBring: card.whatToBring,
          nextStep: card.nextStep,
          rights: card.rights || [],
          whatPoliceCannotDo: card.whatPoliceCannotDo || [],
          constitutionalRefs: card.constitutionalRefs || [],
          complaintIfViolated: card.complaintIfViolated || [],
          emergencyNumber: card.emergencyNumber,
          helpline: card.helpline,
          disclaimer: card.disclaimer,
        }
      : null,
    units: ranked.map((u) => ({
      _id: u._id, name: u.name, type: u.type, district: u.district,
      phone: u.phone, lat: u.lat, lng: u.lng, distanceKm: u.distanceKm,
    })),
  };
}

module.exports = { triage };