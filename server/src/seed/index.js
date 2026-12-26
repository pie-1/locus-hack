const mongoose = require("mongoose");
const env = require("../config/env");
const { seedAll } = require("./seedAll");

(async () => {
  await mongoose.connect(env.MONGO_URI);
  const ids = await seedAll();
  console.log("[seed] done", ids);
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});