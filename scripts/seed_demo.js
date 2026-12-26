const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');

// Use env variable or default
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("Error: MONGO_URI is not set.");
  process.exit(1);
}

async function seedDemo() {
  const client = new MongoClient(MONGO_URI);
  try {
    await client.connect();
    console.log("Connected to MongoDB");
    const db = client.db('hello-police');

    // Clear demo accounts
    await db.collection('users').deleteMany({ email: /@demo.local$/ });

    const passwordHash = await bcrypt.hash('DemoPass123!', 10);

    const demoUsers = [
      {
        name: "Demo Citizen",
        email: "citizen@demo.local",
        phone: "9800000001",
        passwordHash,
        role: "citizen",
      },
      {
        name: "Demo Officer",
        email: "officer@demo.local",
        phone: "9800000002",
        passwordHash,
        role: "officer",
        rank: "Inspector",
        badgeId: "DEMO-001"
      },
      {
        name: "Demo Supervisor",
        email: "supervisor@demo.local",
        phone: "9800000003",
        passwordHash,
        role: "supervisor",
      }
    ];

    await db.collection('users').insertMany(demoUsers);
    console.log("Demo accounts seeded successfully.");
  } catch (err) {
    console.error("Error seeding demo accounts:", err);
    process.exit(1);
  } finally {
    await client.close();
  }
}

seedDemo();
