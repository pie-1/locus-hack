const Unit = require("../../models/Unit");
const LegalCard = require("../../models/LegalCard");
const ai = require("../ai/ai.client");
const { haversineKm } = require("../../utils/geo");

async function triage({ text, location }) {
  const aiResult = await ai.triage({ text, location: location || null });

  const cards = await LegalCard.find().lean();
  const card =
    cards.find((c) => c.key === aiResult.suggestedCardKey) ||
    cards.find((c) => (c.recommendedUnitTypes || []).includes(aiResult.suggestedUnitType)) ||
    null;

  const units = await Unit.find().lean();
  const ranked = units
    .map((u) => ({ ...u, distanceKm: location ? haversineKm(location, u) : null }))
    .sort((a, b) => {
      if (card?.recommendedUnitTypes?.length) {
        const aFit = card.recommendedUnitTypes.includes(a.type) ? 0 : 1;
        const bFit = card.recommendedUnitTypes.includes(b.type) ? 0 : 1;
        if (aFit !== bFit) return aFit - bFit;
      }
      return (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity);
    })
    .slice(0, 8);

  return {
    caseType: aiResult.caseType,
    suggestedCardKey: card?.key || null,
    reason: aiResult.reason || null,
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
      _id: u._id,
      name: u.name,
      type: u.type,
      district: u.district,
      phone: u.phone,
      lat: u.lat,
      lng: u.lng,
      distanceKm: u.distanceKm,
    })),
  };
}

module.exports = { triage };