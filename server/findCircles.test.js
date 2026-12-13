const findCircles = require("./findCircles");

const person = (name, skillsOffered, skillsWanted) => ({ name, skillsOffered, skillsWanted });
const me = person("me", ["java"], ["react"]);
const ben = person("ben", ["figma"], ["java"]);
const asha = person("asha", ["react"], ["figma"]);

test("finds a three-way circle in teaching order", () => {
  const circles = findCircles(me, [asha, ben]);
  expect(circles.map((c) => c.map((m) => [m.user.name, m.skill]))).toEqual([
    [["me", "java"], ["ben", "figma"], ["asha", "react"]],
  ]);
});

test("finds nothing when the chain is broken", () => {
  expect(findCircles(me, [ben])).toEqual([]);
  expect(findCircles(me, [ben, person("asha", ["react"], ["guitar"])])).toEqual([]);
});

test("leaves out people who can swap with me directly", () => {
  expect(findCircles(me, [ben, person("asha", ["react"], ["figma", "java"])])).toEqual([]);
});
