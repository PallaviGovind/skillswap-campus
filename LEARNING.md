# Learning guide

How SkillSwap Campus works, in simple words. Keep the code open next to this guide while you read.

1. [One click, step by step](#1-one-click-step-by-step)
2. [Key ideas](#2-key-ideas)
3. [Every file](#3-every-file)
4. [The matching algorithm](#4-the-matching-algorithm)
5. [Skill circles](#5-skill-circles)
6. [15 interview questions](#6-15-interview-questions)

## 1. One click, step by step

Start here. If you can follow this one click, you understand most of the app.

You are logged in as the demo student and click **react** on Priya's notice.

**In the browser**

1. `Notice.jsx` draws the notice. The click calls `onTear("react")`.
2. `NoticeBoard.jsx` runs `ask()`. It marks the tab as torn at once, so the app feels fast. Then it calls `api.post("/swaps", ...)`.
3. `api.js` adds the login token and sends the request to `http://localhost:5000/api/swaps`.

**On the server**

4. `app.js` is the front door. helmet, cors and `express.json()` run for every request.
5. `middleware/auth.js` checks the token and puts the logged-in student into `req.user`.
6. `routes/swaps.js` checks the request. Does Priya exist? Do I teach the skill I offer? Does Priya teach react? Did I already ask?
7. `SwapRequest.create()` saves the request in MongoDB. The model checks the data once more.
8. The server answers with status 201 (created) and the new request as JSON.

**Back in the browser**

9. The message "Request sent to Priya" appears at the bottom.

If a check fails, the server answers with an error status and `{ "message": "..." }`. Then the tab goes back to its place, and the message appears in red.

## 2. Key ideas

### JWT: how the server knows who you are

A JWT (JSON Web Token) is like an entry ticket with a signature.

```js
jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" }); // routes/auth.js, after login
jwt.verify(token, process.env.JWT_SECRET).id;                  // middleware/auth.js, on every request
```

- After login, the server puts your user id in a token and signs it with `JWT_SECRET`.
- The browser keeps the token in `localStorage` and sends it with every request.
- If somebody changes the id inside the token, the signature no longer fits, and the server refuses it.
- A token is signed, not secret. Anyone who has it can read it, so a password must never go inside.
- It stops working after 7 days.

### bcrypt: how passwords are stored

```js
const hashed = await bcrypt.hash(password, 10);   // register
await bcrypt.compare(password, user.password);    // login
```

The database never gets your password, only a hash. A hash is a one-way scramble: easy to make, but nobody can turn it back. At login, bcrypt scrambles the typed password in the same way and compares the results.

- bcrypt mixes in random text, called a salt. Two people with the same password get different hashes.
- The number 10 is the cost. It makes every try slow on purpose, so guessing millions of passwords takes too long.

### Middleware: steps before the route

A middleware is a function that runs between the request and the route. It can answer by itself and stop, or call `next()` to go on.

```js
router.get("/me", auth, (req, res) => res.json(req.user));
```

Here `auth` runs first. Without a valid token it answers 401, and the route never runs.

This app uses helmet, cors and `express.json()` for all requests, a rate limit for login and register, `auth` for everything else, and the error handler at the end.

### Mongoose models: rules for the data

MongoDB accepts data in any shape. A Mongoose schema says what the data must look like. The model uses the schema to read and write.

- `required`, `maxlength`, `match` and `enum` are checks before saving.
- `lowercase`, `trim` and `set` clean the data before saving.
- `unique` makes an index in MongoDB, and the database itself refuses a second copy.
- `ref: "User"` means that only the id of the user is stored. `.populate("from", "name")` then fetches the name for that id.
- `statics` add your own functions to a model, for example `User.findCandidates(me)`.

### $in, $or and $ne: questions for MongoDB

This is how the app finds possible partners (`findCandidates` in `models/User.js`, a little shortened):

```js
User.find({
  _id: { $ne: me._id },                          // not me
  $or: [                                         // one of these two is enough
    { skillsOffered: { $in: me.skillsWanted } }, // they teach something I want
    { skillsWanted: { $in: me.skillsOffered } }, // they want something I teach
  ],
});
```

`$in` means "is in this list". `skillsOffered` is a list too, so MongoDB checks if at least one of its skills is in my list. If I want `["react", "guitar"]`, then Priya with `["react", "css"]` is found, because of react.

### React components, props and state

- A **component** is a function that returns what to draw.
- **Props** come from the parent, for example `<Notice person={m.user} match={m} />`. A component does not change its props.
- **State** is the component's own memory. When it changes, React draws the component again.

```js
const [tab, setTab] = useState("Dashboard");
```

If the new state depends on the old one, pass a function, as in `NoticeBoard.jsx`:

```js
setAsked((old) => ({ ...old, [m.user._id]: value }));
```

Then two quick clicks both count. Without it, the second click could start from old data and wipe out the first. That was a real bug in this app.

### useEffect: do something after drawing

```js
useEffect(() => {
  api.get("/users/matches").then((res) => setMatches(res.data));
}, []);
```

The app uses `useEffect` mostly to load data. The list at the end says when to run it again:

- `[]` means once, when the screen appears.
- `[skill, show]` in `Browse.jsx` means again every time the search or the filter changes.

An effect can return a clean-up function. React runs it before the next effect and when the component goes away. `Browse.jsx` uses it to cancel an old search.

During development you see the loading requests twice in the browser's network tab. React's `StrictMode` runs effects twice on purpose to find mistakes. The built app does it once.

### useRef, useCallback and key

- `useRef` gives you a real element on the page. `SkillInput.jsx` uses it to put the cursor back into the text box, and `Notice.jsx` uses it to open the window with the reviews.
- `useCallback` keeps the same function every time the component is drawn. `App.jsx` uses it for `notify`, because `NoticeBoard.jsx` has `notify` in the list of its `useEffect`. Without it, every message at the bottom would make the board load again.
- `key` tells React which item in a list is which, for example `key={m.user._id}`. Then it updates the right notice when the list changes.

### Axios interceptors: one place for the token

An interceptor runs for every request or every answer. It is like middleware, but in the browser.

```js
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

Without it, every `api.get` and `api.post` would have to add the token by itself. A second interceptor looks at failed requests. On a 401 (login expired) it deletes the token and reloads the page, so the welcome page appears.

### async, await and Promise.all

`await` waits for slow work, like the database, and the server can answer other people in the meantime. `Promise.all([...])` starts several requests together and waits for all of them. The dashboard loads matches, swaps and circles this way.

### Requests, errors and status codes

A GET request reads, POST creates, PUT saves my profile, and PATCH changes one part, such as the status of a request. Login is also a POST, because a password must never be part of a web address.

In Express 5, an error inside an async route goes to the error handler automatically. That is why the routes have no `try/catch`. `middleware/errorHandler.js` gives every error the same form: `{ "message": "..." }`.

| Status | Meaning | Example in this app |
|---|---|---|
| 200 | OK | the list of matches |
| 201 | Created | a new account, request, circle or rating |
| 400 | Bad input | a password with 3 letters |
| 401 | Not logged in | no token, or a wrong password |
| 403 | Not allowed | the sender tries to accept their own request |
| 404 | Not found | the student does not exist |
| 409 | Conflict | this email is already registered |
| 429 | Too many tries | more than 20 failed logins |
| 500 | Our own bug | something nobody expected |

### helmet, CORS and rate limit

- **helmet** adds security headers to every answer. One of them stops the browser from guessing file types.
- **CORS** is a browser rule. A website may read answers from another address only if that address allows it. The API allows only the client. Tools like Postman ignore CORS, so the routes still check the token.
- The **rate limit** stops password guessing. After 20 failed tries, login and register are blocked for up to 15 minutes. It counts by IP address, so people on the same Wi-Fi share the 20 tries.

### Search without too many requests

`Browse.jsx` waits 300 milliseconds after the last key before it asks the server. Every new letter starts the wait again, so typing "excel" quickly sends one request, not five. This is called debouncing.

`AbortController` cancels a request that is still on its way. Without it, a slow old answer could replace a newer one.

### Dark mode with CSS variables

All colours are variables at the top of `App.css`. Dark mode gives the same variables other values. `ThemeButton.jsx` only changes `data-theme` on the page and remembers the choice in `localStorage`.

### Tests with Jest and Supertest

Jest runs the tests and compares results with `expect`. Supertest sends real requests to the Express app.

```js
expect((await login("wrong-password")).status).toBe(401);
```

This is also why `app.js` and `index.js` are two files. The tests can use the app without connecting to the real database or opening port 5000.

### Small JavaScript signs you see everywhere

| Code | Meaning |
|---|---|
| `{ ...old, name: "Priya" }` | a copy of `old` with another name |
| `const { email, password } = req.body` | take two fields out of an object |
| `toast?.type` | read `type`, or get `undefined` if there is no toast. No crash. |
| `req.body ??= {}` | use `{}` if there is no body |
| `error && <p>...</p>` | draw this only if there is an error |
| `list.map(...)` | a new list with every item changed |
| `list.filter(...)` | only the items that pass the check |
| `list.find(...)` | the first item that passes |
| `list.some(...)`, `list.every(...)` | does one item pass? do all of them? |
| `[...new Set(list)]` | the list without doubles |

## 3. Every file

### Server

| File | What it does |
|---|---|
| `index.js` | The start. Checks that `.env` is filled in, connects to MongoDB, then opens the port. |
| `app.js` | Builds the Express app: security first, then the routes, then "Route not found", then the error handler. The order matters. |
| `middleware/auth.js` | Checks the token and loads the student into `req.user`. |
| `middleware/errorHandler.js` | Turns every error into a status and a message. |
| `models/User.js` | A student: name, email, password hash, skills, average rating. It cleans the skills. `visibleTo` keeps sample and real accounts apart. `findCandidates` finds students who share a skill with me. |
| `models/SwapRequest.js` | One request: from, to, offered skill, wanted skill, message and status. |
| `models/Circle.js` | Three members. Each one teaches a skill to the next, and the last one teaches the first. |
| `models/Rating.js` | Stars and a review for one swap. Each person can rate a swap once. `updateAverage` saves the new average on the student. |
| `routes/auth.js` | Register and log in, with the rate limit. |
| `routes/users.js` | Profile, matches, browse and reviews. The function `compare` is the matching algorithm. |
| `routes/swaps.js` | Send, list, accept or reject, and rate swap requests. |
| `routes/circles.js` | Suggest, start, list, accept or reject circles. |
| `findCircles.js` | Finds groups of three. |
| `seed.js` | Fills the database with 10 sample students. |
| `app.test.js` | Tests the main flows with a separate test database. |
| `security.test.js` | Tests the security headers, CORS and the rate limit. |
| `findCircles.test.js` | Tests the circle search without a database. |
| `.env` | Your secrets. `dotenv` puts them into `process.env`. `.gitignore` keeps this file away from GitHub. |
| `.env.example` | Shows which names `.env` needs, without real values. |
| `package.json` | The packages the server needs, and the commands `dev`, `start`, `seed` and `test`. |
| `package-lock.json` | The exact version of every package. npm writes it. |

### Client

| File | What it does |
|---|---|
| `index.html` | The only HTML page. A small script sets light or dark mode before anything is drawn. |
| `vite.config.js` | Settings for Vite, the tool that runs and builds the client. |
| `src/main.jsx` | Starts React and puts `App` on the page. |
| `src/App.jsx` | Remembers who is logged in, which tab is open and which message is showing. Draws the header. |
| `src/api.js` | Sends all requests. Adds the token and handles an expired login. |
| `src/App.css` | All styles. |
| `public/` | `favicon.svg` is the logo, `felt.svg` is the texture of the green board. |
| `package.json`, `package-lock.json` | The same as on the server, with the commands `dev`, `build` and `lint`. |
| `eslint.config.js` | Rules for `npm run lint`, which finds common mistakes in the code. |

`README.md`, `public/icons.svg`, `src/assets/` and the empty `src/index.css` in `client/` are left over from the Vite template. The app does not use them. If you delete `index.css`, also delete its import in `src/main.jsx`.

Screens, in `src/components/`:

| File | What it does |
|---|---|
| `AuthForm.jsx` | Welcome page, login and register. |
| `Dashboard.jsx` | Loads matches, swaps and circles, counts them, and lists what waits for an answer. |
| `Matches.jsx` | All my matches. |
| `Browse.jsx` | Search by skill, with a filter. |
| `Circles.jsx` | Suggested circles and my circles. |
| `Requests.jsx` | Sent and received requests: accept, reject, rate. |
| `Profile.jsx` | The form, the live preview and my reviews. |

Shared parts, in `src/components/`:

| File | What it does |
|---|---|
| `NoticeBoard.jsx` | The board with notices on the dashboard, Matches and Browse. Sends a request when a tab is torn off. |
| `Notice.jsx` | One notice: score ring, "Perfect match" stamp, stars, skills, tear-off tabs, and the window with reviews. |
| `CircleBoard.jsx` | Draws three notes on a loop of string. |
| `SkillInput.jsx` | A text box that turns words into removable chips. |
| `RateForm.jsx` | Five stars and a short review. |
| `Reviews.jsx` | Loads and lists the reviews about one student. |
| `Stars.jsx` | Shows a finished rating. |
| `Toast.jsx` | The short message at the bottom. |
| `Empty.jsx` | A friendly text when there is nothing to list. |
| `Skeleton.jsx` | Grey shapes while the data is loading. |
| `ThemeButton.jsx` | Switches between light and dark. |

## 4. The matching algorithm

It is in `server/routes/users.js` and has two steps.

**Step 1: find candidates.** MongoDB returns everyone who shares at least one skill with me (the `$in` question above).

**Step 2: give points.** `compare(me, other)` makes two lists:

```js
const theyTeachMe = other.skillsOffered.filter((s) => me.skillsWanted.includes(s));
const iTeachThem = other.skillsWanted.filter((s) => me.skillsOffered.includes(s));
```

Then it counts:

- 2 points for every skill in the two lists
- 5 extra points if both lists have something in them, because then the swap works both ways
- up to 1 point for good ratings (average stars divided by 5)

The demo student teaches java and python, and wants react and guitar:

| Student | Teaches me | I teach | Skills | Both ways | Rating | Total | Ring |
|---|---|---|---|---|---|---|---|
| Priya | react | java, python | 3 × 2 = 6 | 5 | 4.5 ÷ 5 = 0.9 | 11.9 | 100% |
| Asha | react | java | 2 × 2 = 4 | 5 | 4 ÷ 5 = 0.8 | 9.8 | 98% |
| Rahul | guitar | python | 2 × 2 = 4 | 5 | 0 | 9 | 90% |
| Arjun | | python | 1 × 2 = 2 | 0 | 5 ÷ 5 = 1 | 3 | 30% |
| Sara | guitar | | 1 × 2 = 2 | 0 | 0 | 2 | 20% |

The ring is the total times 10, and never more than 100%. The list is sorted by the total.

## 5. Skill circles

Sometimes two people don't fit, but three do. `server/findCircles.js` looks for them:

1. **Learners** want something I teach, but teach nothing I want.
2. **Teachers** teach something I want, but want nothing I teach.
3. For every learner and every teacher: can the learner teach the teacher something? Then the circle is closed.

Example: I teach python and want react. Arjun wants python and teaches figma, so Arjun is a learner. Meera teaches react and wants figma, so Meera is a teacher. Arjun can teach Meera figma. The circle is me, Arjun, Meera, and back to me.

All three must accept. Two of them could click at the same moment, so `routes/circles.js` uses `findOneAndUpdate`. It saves my answer and gives back the newest circle in one step. The person who comes second always sees that everybody has accepted, and closes the circle. If both read an old copy first, each would think the other one is still missing.

## 6. 15 interview questions

**1. What does your app do?**
It helps students teach each other. You enter what you can teach and what you want to learn. The app finds people who fit, in pairs or in circles of three. Emails are shared only after everyone agrees.

**2. Why MERN?**
I can use JavaScript on both sides. MongoDB fits because each student has lists of skills, and it can store a list directly inside the student.

**3. What happens when I click a tear-off tab?**
React sends a POST request with my token. The server checks the token, checks the skills, saves the request in MongoDB and answers 201. If something is wrong, the tab comes back and a message appears.

**4. How does the login work?**
The server compares the password with the stored bcrypt hash. If it fits, it returns a JWT with my user id. The browser sends that token with every request, and the auth middleware checks it.

**5. Can you see the passwords of your users?**
No. The database has only bcrypt hashes, and a hash can't be turned back into the password.

**6. Where do you keep the token? Is that safe?**
In `localStorage`. It is simple, but a harmful script on the page could read it. A cookie marked `httpOnly` would be safer, because scripts can't read it. I would change that for a real product.

**7. What is middleware?**
A function that runs before the route. It can stop the request or pass it on with `next()`. My auth middleware stops everybody without a valid token.

**8. How does your matching work?**
Two points for each shared skill, five more if the swap works both ways, and up to one for good ratings. Then I sort by the points. The rating is small on purpose: it should never beat a real skill.

**9. What does `$in` do?**
It finds documents where a field has at least one value from my list. I use it to find everyone who teaches a skill I want.

**10. How do you protect private data?**
Lists never contain emails or passwords. Emails appear only after a request is accepted. Every change checks who is asking, for example only the receiver can accept. The profile route saves only the allowed fields, so nobody can change their own rating.

**11. What is the difference between props and state?**
Props come from the parent and the component does not change them. State is the component's own memory, and changing it draws the component again.

**12. When does `useEffect` run?**
After React has drawn the component, and again when a value in its list changes. With an empty list it runs once. I use it to load data.

**13. What if two people accept a circle at the same time?**
Each answer is saved with one atomic step in MongoDB that also returns the newest version. The second one sees that all three have accepted and closes the circle. There is a test for this.

**14. How did you test the app?**
Jest and Supertest send real requests to the API and use a separate test database. They cover login, matching, requests, ratings, circles and security. The React part has no automated tests, so it has to be checked by hand in the browser.

**15. What would you improve next?**
Treat similar names like "js" and "javascript" as one skill, add a password reset, keep the token in a safer cookie, and write tests for the React part.

They will probably also ask **how you used AI**. Prepare that answer yourself, and keep it honest: what the tool wrote, what you read and tested yourself, and one thing you learned or changed.
