const bcrypt = require("bcryptjs");
const Unit = require("../models/Unit");
const User = require("../models/User");
const LegalCard = require("../models/LegalCard");

async function seedAll() {
  await Promise.all([
    Unit.deleteMany({}),
    User.deleteMany({}),
    LegalCard.deleteMany({}),
  ]);

  const hash = (pw) => bcrypt.hash(pw, 10);
  const passwordHash = await hash("pass1234");
  const faceSeed = Array.from({ length: 128 }, (_, i) => Math.sin(i + 1));

  const dpo = await Unit.create({
    name: "DPO Rupandehi", type: "dpo", district: "Rupandehi",
    municipality: "Butwal", wards: [1, 2, 3, 10, 11],
    phone: "071-000001", lat: 27.7000, lng: 83.4500,
  });
  const station = await Unit.create({
    name: "Butwal Area Police Office", type: "station", district: "Rupandehi",
    municipality: "Butwal", wards: [11], parentUnit: dpo._id,
    phone: "071-000002", lat: 27.7015, lng: 83.4530,
  });
  await Unit.create({
    name: "MPO Kathmandu", type: "mpo", district: "Kathmandu",
    municipality: "Kathmandu", wards: [1, 2, 3], lat: 27.7172, lng: 85.3240,
  });
  await Unit.create({
    name: "Cyber Bureau, Bhotahity", type: "cyber_bureau",
    district: "Kathmandu", municipality: "Kathmandu",
    lat: 27.7100, lng: 85.3150,
  });
  await Unit.create({
    name: "Women and Children Service, Lalitpur", type: "women_children",
    district: "Lalitpur", municipality: "Lalitpur",
    lat: 27.6650, lng: 85.3210,
  });
  await Unit.create({
    name: "District Control Room, Rupandehi", type: "control_room",
    district: "Rupandehi", parentUnit: dpo._id,
    lat: 27.6990, lng: 83.4490,
  });
  const tokhaUnit = await Unit.create({
    name: "Tokha Police Station", type: "station",
    district: "Kathmandu", municipality: "Tokha",
    phone: "9800000100", lat: 27.7470, lng: 85.3230,
  });

  await User.create({
    name: "Call Taker", email: "calltaker@hp.local",
    passwordHash, role: "calltaker", unitId: dpo._id,
  });
  await User.create({
    name: "Dan Singh Karki", email: "officer@hp.local",
    passwordHash, role: "officer", unitId: station._id,
    badgeId: "00100289",
    rank: "Assistant Head Constable of Police",
    citizenNo: "72/1/37/5663/119", district: "Rupandehi",
    faceDescriptor: faceSeed,
  });
  await User.create({
    name: "Supervisor", email: "supervisor@hp.local",
    passwordHash, role: "supervisor", unitId: dpo._id,
  });
  await User.create({
    name: "Sita Sharma", phone: "9800000010",
    passwordHash, role: "citizen",
    location: { lat: 27.7015, lng: 83.4530, addressLabel: "Butwal-11, Milanchowk" },
  });

  await User.create({
    name: "Test Citizen",
    email: "test1@gmail.com",
    phone: "9866720186",
    passwordHash: await hash("Test1@07s"),
    role: "citizen",
    location: { lat: 27.7172, lng: 85.3240, addressLabel: "Kathmandu" },
  });
  await User.create({
    name: "Test Officer",
    email: "testofficer@gmail.com",
    passwordHash: await hash("Testofficer1@07s"),
    role: "officer", unitId: station._id,
    badgeId: "0011",
    rank: "Assistant Head Constable of Police",
    district: "Rupandehi",
    faceDescriptor: faceSeed,
  });
  await User.create({
    name: "Tokha Police Station",
    email: "tokha.station@nepalipolice.gov.np",
    phone: "9800000100",
    passwordHash: await hash("Department1@07s"),
    role: "department",
    unitId: tokhaUnit._id,
    departmentName: "Tokha Police Station",
    departmentType: "station",
    district: "Kathmandu",
    addressLabel: "Tokha, Kathmandu",
    location: { lat: 27.7470, lng: 85.3230, addressLabel: "Tokha, Kathmandu" },
  });
  await User.create({
    name: "Control Admin", email: "Admin@gmail.com",
    passwordHash: await hash("Admin@07s"),
    role: "admin", unitId: dpo._id,
  });
  await User.create({
    name: "Butwal Area Police Office",
    email: "butwal.station@hp.local",
    phone: "071-000002",
    passwordHash, role: "department",
    unitId: station._id,
    departmentName: "Butwal Area Police Office",
    departmentType: "station",
    district: "Rupandehi",
    addressLabel: "Butwal-11, Milanchowk, Rupandehi",
    location: { lat: 27.7015, lng: 83.4530, addressLabel: "Butwal-11, Milanchowk, Rupandehi" },
  });

  const cards = [
    {
      key: "cyber_fraud", titleNp: "साइबर ठगी", titleEn: "Online fraud",
      actName: "Electronic Transactions Act, 2063 (2008)",
      sectionRefs: ["Section 47", "Section 49"],
      summaryNp: "फेसबुक, इन्टरनेट वा मोबाइल प्रयोग गरी आर्थिक ठगी वा गोपनीयता उल्लङ्घन भएको अवस्था।",
      whatYouCanDo: [
        "Cyber Bureau मा उजुरी दिनुहोस्",
        "नजिकको प्रहरी कार्यालयमा पनि दर्ता गर्न सकिन्छ",
        "प्रमाण (स्क्रिनसट, लेनदेन विवरण) सुरक्षित राख्नुहोस्",
      ],
      whatToBring: ["नागरिकता वा परिचयपत्र", "बैंक/वालेट विवरण", "स्क्रिनसट र म्यासेज"],
      nextStep: "Cyber Bureau (भोटाहिटी, काठमाडौं) वा नजिकको प्रहरी कार्यालयमा सम्पर्क गर्नुहोस्।",
      rights: [
        "उजुरी दर्ता भएको भरपाई (अनुसूची-६) माग्ने अधिकार।",
        "आफ्नो उजुरीको प्रतिलिपि माग्ने अधिकार (Constitution, Article 27 - Right to Information)।",
        "गोपनीयता कायम हुने अधिकार (Constitution, Article 21 - Right to Privacy)।",
      ],
      whatPoliceCannotDo: [
        "फिरौती वा घुस माग्न पाइँदैन।",
        "उजुरी दर्ता नगरी फर्काउन पाइँदैन।",
        "आफ्नो पहुँच बाहिरको मुद्दामा उजुरी अस्वीकार गर्न पाइँदैन; सही निकायमा पठाउनुपर्छ।",
      ],
      constitutionalRefs: ["Constitution Article 20", "Constitution Article 21", "Constitution Article 27"],
      complaintIfViolated: ["राष्ट्रिय मानव अधिकार आयोग (NHRC)", "प्रहरी प्रधान कार्यालय, नक्साल"],
      recommendedUnitTypes: ["cyber_bureau", "dpo"],
      emergencyNumber: "100", helpline: "1247",
    },
    {
      key: "theft", titleNp: "चोरी", titleEn: "Theft",
      actName: "National Penal (Code) Act, 2017",
      sectionRefs: ["Section 243"],
      summaryNp: "बिना अनुमति कसैको सम्पत्ति लगेको वा चोरी भएको घटना।",
      whatYouCanDo: ["नजिकको प्रहरी कार्यालयमा जाहेरी दिनुहोस्", "दर्ता नम्बर सहितको भरपाई (अनुसूची-६) लिनुहोस्"],
      whatToBring: ["नागरिकता", "सम्पत्तिको प्रमाण (ब्लुबुक, बिल)", "फोटो वा सीसीटीभी फुटेज"],
      nextStep: "घटना भएको स्थानको नजिकको प्रहरी कार्यालयमा जाहेरी दर्ता गर्नुहोस्।",
      rights: [
        "जाहेरी दर्ता भएपछि दर्ता नम्बर सहितको भरपाई (अनुसूची-६) पाउने अधिकार।",
        "आफ्नो जाहेरीको प्रतिलिपि पाउने अधिकार।",
        "मुद्दाको प्रगति बुझ्ने अधिकार।",
      ],
      whatPoliceCannotDo: [
        "जाहेरी दर्ता नगरी फर्काउन पाइँदैन।",
        "घुस वा फिरौती माग्न पाइँदैन।",
        "अदालतको आदेश बिना कसैलाई गिरफ्तार गरी थुनामा राख्न पाइँदैन।",
      ],
      constitutionalRefs: ["Constitution Article 20", "Constitution Article 27"],
      complaintIfViolated: ["राष्ट्रिय मानव अधिकार आयोग (NHRC)", "प्रहरी प्रधान कार्यालय, नक्साल"],
      recommendedUnitTypes: ["station", "dpo", "mpo"],
      emergencyNumber: "100", helpline: null,
    },
    {
      key: "domestic_violence", titleNp: "घरेलु हिंसा", titleEn: "Domestic violence",
      actName: "Domestic Violence (Offence and Punishment) Act, 2066 (2009)",
      sectionRefs: ["Section 3", "Section 4"],
      summaryNp: "परिवारभित्र शारीरिक, मानसिक वा यौन हिंसा भएको अवस्था।",
      whatYouCanDo: [
        "महिला तथा बालबालिका सेवा कक्षमा सम्पर्क गर्नुहोस्",
        "नजिकको प्रहरी कार्यालयमा उजुरी दिनुहोस्",
        "सुरक्षित स्थानमा बस्नुहोस्",
      ],
      whatToBring: ["परिचयपत्र", "चिकित्सकीय प्रतिवेदन (भए)", "घटनाको विवरण"],
      nextStep: "महिला तथा बालबालिका सेवा कक्ष वा नजिकको प्रहरी कार्यालयमा सम्पर्क गर्नुहोस्।",
      rights: [
        "महिला अधिकारीबाट उजुरी लिने अधिकार।",
        "गोपनीयता कायम हुने अधिकार।",
        "सुरक्षित आश्रय स्थलमा पहुँच।",
        "उजुरीको भरपाई (अनुसूची-६) पाउने अधिकार।",
      ],
      whatPoliceCannotDo: [
        "पुरुष अधिकारीबाट मात्र उजुरी लिन बाध्य पार्न पाइँदैन।",
        "पीडितको पहिचान सार्वजनिक गर्न पाइँदैन।",
        "घुस माग्न पाइँदैन।",
      ],
      constitutionalRefs: ["Constitution Article 20", "Constitution Article 21", "Constitution Article 24"],
      complaintIfViolated: ["राष्ट्रिय मानव अधिकार आयोग (NHRC)", "राष्ट्रिय महिला आयोग", "प्रहरी प्रधान कार्यालय, नक्साल"],
      recommendedUnitTypes: ["women_children", "dpo", "station"],
      emergencyNumber: "100", helpline: "1145",
    },
    {
      key: "missing_person", titleNp: "बेपत्ता व्यक्ति", titleEn: "Missing person",
      actName: "National Penal (Code) Act, 2017 / Police procedure",
      sectionRefs: ["Section 7 (police duty)"],
      summaryNp: "व्यक्ति हराएको वा बेपत्ता भएको अवस्था।",
      whatYouCanDo: ["तुरुन्त प्रहरीमा खबर गर्नुहोस्", "फोटो र विवरण दिनुहोस्", "नजिकको प्रहरी कार्यालय वा 100 मा सम्पर्क गर्नुहोस्"],
      whatToBring: ["हराएको व्यक्तिको फोटो", "परिचयपत्र", "अन्तिम पटक देखिएको विवरण"],
      nextStep: "तुरुन्त 100 वा नजिकको प्रहरी कार्यालयमा खबर गर्नुहोस्।",
      rights: [
        "बेपत्ता भएको 24 घण्टा नपुग्दै पनि उजुरी दिन पाउने अधिकार।",
        "उजुरीको दर्ता भरपाई पाउने अधिकार।",
        "खोजीको प्रगति बुझ्ने अधिकार।",
      ],
      whatPoliceCannotDo: [
        "बेपत्ता भएको 24 घण्टा पुग्नुपर्छ भनी उजुरी अस्वीकार गर्न पाइँदैन।",
        "घुस माग्न पाइँदैन।",
      ],
      constitutionalRefs: ["Constitution Article 20", "Constitution Article 27"],
      complaintIfViolated: ["राष्ट्रिय मानव अधिकार आयोग (NHRC)", "प्रहरी प्रधान कार्यालय, नक्साल"],
      recommendedUnitTypes: ["station", "dpo", "mpo"],
      emergencyNumber: "100", helpline: null,
    },
    {
      key: "sexual_offence", titleNp: "यौन दुर्व्यवहार", titleEn: "Sexual offence",
      actName: "National Penal (Code) Act, 2017",
      sectionRefs: ["Section 219", "Section 224"],
      summaryNp: "यौन दुर्व्यवहार वा यौन आक्रमणको घटना। गोपनीयता कायम गरिन्छ।",
      whatYouCanDo: [
        "महिला तथा बालबालिका सेवा कक्षमा सम्पर्क गर्नुहोस्",
        "महिला अधिकारी उपस्थित हुने व्यवस्था माग्नुहोस्",
        "चिकित्सकीय परीक्षण गराउनुहोस्",
      ],
      whatToBring: ["परिचयपत्र", "घटनाको विवरण", "प्रमाण (भए)"],
      nextStep: "महिला तथा बालबालिका सेवा कक्ष वा नजिकको प्रहरी कार्यालयमा सम्पर्क गर्नुहोस्।",
      rights: [
        "महिला अधिकारीबाट उजुरी लिने अधिकार।",
        "पहिचान गोपनीय राख्ने अधिकार।",
        "चिकित्सकीय परीक्षण र मनोवैज्ञानिक सहयोग पाउने अधिकार।",
        "उजुरीको भरपाई पाउने अधिकार।",
      ],
      whatPoliceCannotDo: [
        "पीडितको पहिचान सार्वजनिक गर्न पाइँदैन।",
        "पुरुष अधिकारीबाट मात्र उजुरी लिन बाध्य पार्न पाइँदैन।",
        "घुस माग्न पाइँदैन।",
      ],
      constitutionalRefs: ["Constitution Article 20", "Constitution Article 21", "Constitution Article 24"],
      complaintIfViolated: ["राष्ट्रिय मानव अधिकार आयोग (NHRC)", "राष्ट्रिय महिला आयोग", "प्रहरी प्रधान कार्यालय, नक्साल"],
      recommendedUnitTypes: ["women_children", "dpo"],
      emergencyNumber: "100", helpline: "1145",
    },
    {
      key: "traffic", titleNp: "सवारी दुर्घटना / ट्राफिक जाँच", titleEn: "Traffic / license check",
      actName: "Motor Vehicle and Transport Management Act, 2049",
      sectionRefs: ["Section 60"],
      summaryNp: "सवारी दुर्घटना वा ट्राफिक प्रहरीद्वारा गरिने जाँच सम्बन्धी।",
      whatYouCanDo: [
        "ट्राफिक प्रहरीले मागे लाइसेन्स र सवारी कागजात देखाउनुहोस्",
        "जाँचको क्रममा शिष्टाचार कायम राख्नुहोस्",
        "घाइते भए उपचार गराउनुहोस्",
      ],
      whatToBring: ["सवारी चालक अनुमतिपत्र", "सवारी दर्ता प्रमाणपत्र", "बीमा कागजात"],
      nextStep: "नजिकको ट्राफिक प्रहरी वा प्रहरी कार्यालयमा सम्पर्क गर्नुहोस्।",
      rights: [
        "ट्राफिक प्रहरीले मागे लाइसेन्स र सवारी दर्ता कागजात देखाउनुपर्छ (कानूनी दायित्व)।",
        "जाँचको कारण सोध्ने अधिकार।",
        "जाँचको क्रममा दुर्व्यवहार भए उजुरी दिने अधिकार।",
      ],
      whatPoliceCannotDo: [
        "सवारीको साँचो (key) माग्न पाइँदैन।",
        "घुस वा फिरौती माग्न पाइँदैन।",
        "बिना कारण सवारी जफत गर्न पाइँदैन।",
        "शारीरिक दुर्व्यवहार वा धम्की दिन पाइँदैन (Constitution Article 24 - Right against Torture)।",
      ],
      constitutionalRefs: ["Constitution Article 20", "Constitution Article 24", "Constitution Article 27"],
      complaintIfViolated: ["ट्राफिक प्रहरी कार्यालय", "राष्ट्रिय मानव अधिकार आयोग (NHRC)", "प्रहरी प्रधान कार्यालय, नक्साल"],
      recommendedUnitTypes: ["mpo", "station", "dpo"],
      emergencyNumber: "100", helpline: "103",
    },
  ];
  await LegalCard.insertMany(cards);

  return { dpoId: dpo._id, stationId: station._id };
}

module.exports = { seedAll };