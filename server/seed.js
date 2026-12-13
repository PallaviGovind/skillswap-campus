// Fills the database with sample students for the "Try the demo" button: npm run seed
// Run it again to reset them. It only replaces accounts marked `demo`, never real ones.
// shortcut: all demo visitors share one account, give each visitor a copy if the demo gets real traffic
require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Circle = require("./models/Circle");
const Rating = require("./models/Rating");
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
  // These two share no skill with the demo account, so they only show up in Browse
  {
    name: "Divya",
    email: "divya@skillswap.example",
    department: "Mathematics",
    bio: "I like numbers more than microphones. Seminar season scares me.",
    skillsOffered: ["statistics", "excel"],
    skillsWanted: ["public speaking"],
  },
  {
    name: "Farhan",
    email: "farhan@skillswap.example",
    department: "English",
    bio: "I run the debate club. My club budget sheet is a mess.",
    skillsOffered: ["public speaking", "content writing"],
    skillsWanted: ["excel"],
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);

  const old = await User.find({ demo: true }).distinct("_id");
  const byOldStudents = { $or: [{ from: { $in: old } }, { to: { $in: old } }] };
  await SwapRequest.deleteMany(byOldStudents);
  await Rating.deleteMany(byOldStudents);
  await Circle.deleteMany({ "members.user": { $in: old } });
  await User.deleteMany({ demo: true });

  // Public on purpose, the login page uses it too
  const password = await bcrypt.hash("demo123", 10);
  const [demo, priya, asha, rahul, kabir, sara, arjun, meera, divya, farhan] = await User.create(
    people.map((p) => ({ ...p, password, demo: true }))
  );

  // One request in each state. Saved in order, so the one waiting for an answer is listed first.
  const message = "Hi! Would you like to swap skills?";
  const [withAsha] = await SwapRequest.create(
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

  // Asha rated the demo account. The demo account has not rated Asha yet, so a visitor can try it.
  await Rating.create({
    swap: withAsha,
    from: asha,
    to: demo,
    stars: 5,
    review: "Classes and objects finally make sense.",
  });
  await Rating.updateAverage(demo);

  // Finished swaps between the others: who wrote it, about whom, what they swapped, stars, review
  const reviews = [
    [arjun, priya, "figma", "css", 5, "We turned my Figma screen into a real page."],
    [rahul, priya, "guitar", "react", 4, "Clear React basics. We met twice a week."],
    [kabir, asha, "photography", "html", 4, "Helped me build a page for my photos."],
    [meera, kabir, "react", "photography", 4, "Good tips for photos in low light."],
    [farhan, arjun, "content writing", "figma", 5, "I made my first poster in one evening."],
    [divya, meera, "statistics", "react", 4, "Patient, and always had a small example ready."],
    [divya, farhan, "excel", "public speaking", 5, "I gave my seminar without reading the slides."],
    [farhan, divya, "public speaking", "excel", 4, "The club budget adds up now."],
  ];
  for (const [from, to, offerSkill, wantSkill, stars, review] of reviews) {
    const swap = await SwapRequest.create({ from, to, offerSkill, wantSkill, status: "accepted" });
    await Rating.create({ swap, from, to, stars, review });
    await Rating.updateAverage(to);
  }

  // Waiting for the demo account. Arjun and Meera complete a second circle, shown as a suggestion.
  await Circle.create({
    members: [
      { user: kabir, skill: "photography", accepted: true },
      { user: sara, skill: "guitar", accepted: true },
      { user: demo, skill: "java" },
    ],
  });

  console.log(`Added ${people.length} sample students. Log in as ${demo.email} with password demo123`);
}

seed()
  .catch((err) => {
    console.error("Seeding failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
