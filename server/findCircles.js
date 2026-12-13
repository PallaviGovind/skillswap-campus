const shared = (teacher, learner) => teacher.skillsOffered.find((s) => learner.skillsWanted.includes(s));

// Three-way swaps: I teach B, B teaches C, C teaches me.
// People who can swap with me directly are left out, they already show up as perfect matches.
// shortcut: compares every B with every C in memory, move to a DB aggregation past a few thousand users
module.exports = (me, others) => {
  const learners = others.filter((u) => shared(me, u) && !shared(u, me));
  const teachers = others.filter((u) => shared(u, me) && !shared(me, u));

  return learners.flatMap((b) =>
    teachers
      .filter((c) => shared(b, c))
      .map((c) => [
        { user: me, skill: shared(me, b) },
        { user: b, skill: shared(b, c) },
        { user: c, skill: shared(c, me) },
      ])
  );
};
