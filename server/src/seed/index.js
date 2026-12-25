const mongoose = require("mongoose");
const env = require("../config/env");
const Unit = require("../models/Unit");
const User = require("../models/User");
const { register } = require("../modules/auth/auth.service");

async function run() {
  await mongoose.connect(env.MONGO_URI);
  console.log("[seed] connected");

  await Unit.deleteMany({});
  await User.deleteMany({});

  const dpo = await Unit.create({
    name: "District Police Office, Rupandehi",
    type: "dpo",
    district: "Rupandehi",
    municipality: "Butwal",
    wards: [1, 2, 3, 10, 11],
    phone: "071-000001",
    location: { lat: 27.7000, lng: 83.4500 }
  });

  const station = await Unit.create({
    name: "Butwal Area Police Office",
    type: "station",
    district: "Rupandehi",
    municipality: "Butwal",
    wards: [11],
    parentUnit: dpo._id,
    location: { lat: 27.7015, lng: 83.4530 }
  });

  const mpo = await Unit.create({
    name: "Metropolitan Police Office, Kathmandu",
    type: "mpo",
    district: "Kathmandu",
    municipality: "Kathmandu",
    wards: [1, 2, 3],
    location: { lat: 27.7172, lng: 85.3240 }
  });

  const cyber = await Unit.create({
    name: "Cyber Bureau, Bhotahity",
    type: "cyber_bureau",
    district: "Kathmandu",
    municipality: "Kathmandu",
    location: { lat: 27.7100, lng: 85.3150 }
  });

  const control = await Unit.create({
    name: "District Control Room, Rupandehi",
    type: "control_room",
    district: "Rupandehi",
    parentUnit: dpo._id,
    location: { lat: 27.6990, lng: 83.4490 }
  });

  await User.create({
    name: "Call Taker",
    email: "calltaker@hp.local",
    passwordHash: await require("bcryptjs").hash("pass1234", 10),
    role: "calltaker",
    unitId: dpo._id,
  });
  await User.create({
    name: "Officer",
    email: "officer@hp.local",
    passwordHash: await require("bcryptjs").hash("pass1234", 10),
    role: "officer",
    unitId: station._id,
  });
  await User.create({
    name: "Supervisor",
    email: "supervisor@hp.local",
    passwordHash: await require("bcryptjs").hash("pass1234", 10),
    role: "supervisor",
    unitId: dpo._id,
  });

  console.log("[seed] done");
  console.log("units:", { dpo: dpo._id, station: station._id, mpo: mpo._id, cyber: cyber._id, control: control._id });
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});