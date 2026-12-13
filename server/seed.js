// Fills the database with sample students for the "Try the demo" button: npm run seed
// Run it again to reset them. It only replaces accounts marked `demo`, never real ones.
// shortcut: all demo visitors share one account, give each visitor a copy if the demo gets real traffic
require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Circle = require("./models/Circle");
const SwapRequest = require("./models/SwapRequest");
const User = require("./models/User");

const people = [
  {
    name: "Demo Student",
    email: "demo@skillswap.example",
    department: "MCA",
    bio: "Comfortable with Java and Python. I want to learn React, and guitar for fun.",
    skillsOffered: ["java", "python"],
    skillsWanted: ["react", "guitar"],
  },
  {
    name: "Priya",
    email: "priya@skillswap.example",
    department: "CSE",
    bio: "I build the websites for our college fests. Preparing for placements.",
    skillsOffered: ["react", "css"],
    skillsWanted: ["java", "python"],
  },
  {
    name: "Asha",
    email: "asha@skillswap.example",
    department: "IT",
    bio: "React developer who needs help with Java basics.",
    skillsOffered: ["react", "html"],
    skillsWanted: ["java"],
  },
  {
    name: "Rahul",
    email: "rahul@skillswap.example",
    department: "ECE",
    bio: "Guitarist in the college band. New to coding.",
    skillsOffered: ["guitar"],
    skillsWanted: ["python"],
  },
  {
    name: "Kabir",
    email: "kabir@skillswap.example",
    department: "BCA",
    bio: "I photograph campus events. Stuck on my Java lab work.",
    skillsOffered: ["photography"],
    skillsWanted: ["java"],
  },
  {
    name: "Sara",
    email: "sara@skillswap.example",
    department: "Commerce",
    bio: "I teach guitar on weekends and want to take better photos.",
    skillsOffered: ["guitar"],
    skillsWanted: ["photography"],
  },
  {
    name: "Arjun",
    email: "arjun@skillswap.example",
    department: "Design",
    bio: "I use Figma every day. Want to write small Python scripts.",
    skillsOffered: ["figma"],
    skillsWanted: ["python"],
  },
  {
    name: "Meera",
    email: "meera@skillswap.example",
    department: "CSE",
    bio: "I can code a page in React but not design one.",
    skillsOffered: ["react"],
    skillsWanted: ["figma"],
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);

  const old = await User.find({ demo: true }).distinct("_id");
  await SwapRequest.deleteMany({ $or: [{ from: { $in: old } }, { to: { $in: old } }] });
  await Circle.deleteMany({ "members.user": { $in: old } });
  await User.deleteMany({ demo: true });

  // Public on purpose, the login page uses it too
  const password = await bcrypt.hash("demo1234", 10);
  const [demo, priya, asha, rahul, kabir, sara] = await User.create(
    people.map((p) => ({ ...p, password, demo: true }))
  );

  // One request in each state. Saved in order, so the one waiting for an answer is listed first.
  const message = "Hi! Would you like to swap skills?";
  await SwapRequest.create(
    [
      { from: demo, to: asha, offerSkill: "java", wantSkill: "react", message, status: "accepted" },
      { from: demo, to: rahul, offerSkill: "python", wantSkill: "guitar", message },
      {
        from: priya,
        to: demo,
        offerSkill: "react",
        wantSkill: "python",
        message: "Hi! I can teach you React. Could you help me with Python?",
      },
    ],
    { ordered: true }
  );

  // Waiting for the demo account. Arjun and Meera complete a second circle, shown as a suggestion.
  await Circle.create({
    members: [
      { user: kabir, skill: "photography", accepted: true },
      { user: sara, skill: "guitar", accepted: true },
      { user: demo, skill: "java" },
    ],
  });

  console.log(`Added ${people.length} sample students. Log in as ${demo.email} with password demo1234`);
}

seed()
  .catch((err) => {
    console.error("Seeding failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
