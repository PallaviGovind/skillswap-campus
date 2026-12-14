# SkillSwap Campus

A MERN app where students teach each other. You list what you can teach and what you want to learn, and the app finds people to swap with.

**The problem:** the person who could teach you React may be in the next classroom, looking for someone to teach them Java, and neither of you knows it. Even when you do find them, two people rarely want exactly what the other offers. SkillSwap Campus ranks the direct swaps, and it also finds circles of three people who can teach each other when no two of them could swap.

![Welcome page with a circle of three students tied together by string](docs/screenshots/welcome.png)

## Features

- **Dashboard** with your numbers, everything that waits for your answer, and your best matches
- **Ranked matches** on a campus notice board. A ring shows how well you fit, and a stamp marks a perfect match
- **Tear-off tabs:** tear off the skill you want to learn to send a request
- **Browse** all students by skill, with a filter for who can teach it and who wants to learn it
- **Skill circles:** three-way swaps, drawn as a loop of string that closes once all three people accept
- **Ratings:** after an accepted swap, both students can give 1 to 5 stars and a short review
- **Profile** with removable skill chips and a live preview of your notice
- Email addresses stay hidden until everyone involved has accepted
- Light and dark mode, on phones and computers, also with only a keyboard
- A demo account with sample students, so you can look around without signing up

## Screenshots

**Dashboard:** every number and every waiting item leads to the right page

![Dashboard](docs/screenshots/dashboard.png)

**Matches:** the highlighted skills fit yours

![Matches page](docs/screenshots/matches.png)

**Browse** in dark mode

![Browse page in dark mode](docs/screenshots/browse-dark.png)

**Circles:** a piece of string is tied each time someone accepts

![Circles page](docs/screenshots/circles.png)

**Requests:** emails and the rating form appear after a request is accepted

![Requests page](docs/screenshots/requests.png)

**Profile:** your notice changes as you type

![Profile page](docs/screenshots/profile.png)

**On a phone**

![Dashboard, matches, circles and requests on a phone](docs/screenshots/phone.png)

## Tech stack

| Part | Used |
|---|---|
| Client | React 19, Vite, Axios, plain CSS |
| Server | Node.js, Express 5 |
| Database | MongoDB with Mongoose |
| Login | JSON Web Tokens, passwords hashed with bcrypt |
| Security | helmet, express-rate-limit, CORS limited to the client |
| Tests | Jest, Supertest |

## Architecture

```mermaid
flowchart TD
  subgraph client["React client, port 5173"]
    direction LR
    screens["Screens<br>Dashboard, Matches,<br>Browse, Circles,<br>Requests, Profile"] --> api["api.js<br>adds the login token"]
  end
  subgraph server["Express server, port 5000"]
    direction LR
    app["app.js<br>helmet, CORS,<br>JSON"]
    app --> login["routes/auth.js<br>register, log in,<br>rate limit"]
    app --> auth["middleware/auth.js<br>checks the token"]
    auth --> routes["routes/<br>users, swaps,<br>circles"]
    login --> models["models/<br>User, Circle, Rating,<br>SwapRequest"]
    routes --> models
    login -. error .-> handler["middleware/<br>errorHandler.js"]
    routes -. error .-> handler
  end
  client -- request --> server
  server --> db[("MongoDB")]
```

The `auth` middleware turns the token into the logged-in user. The route then checks the input and reads or writes MongoDB through Mongoose. Every error ends as JSON in the same form, `{ "message": "..." }`, and the client shows that message to the user.

```
client/src/
  App.jsx              login state, tabs and messages
  api.js               Axios client: adds the token, handles an expired login
  App.css              all styles, with the colours for light and dark mode at the top
  components/          one file per screen, plus the parts they share
server/
  index.js             connects to MongoDB and starts the server
  app.js               Express app: security, routes, errors
  middleware/          auth.js (login check) and errorHandler.js
  models/              User, SwapRequest, Circle, Rating
  routes/              auth, users (with the matching), swaps (with the ratings), circles
  findCircles.js       finds three-way swaps
  seed.js              sample data for the demo account
  *.test.js            tests
```

[LEARNING.md](LEARNING.md) explains every file in simple words.

## How matching works

You see a student in your matches if they teach something you want, or want something you teach.

| What counts | Points |
|---|---|
| Each skill you share, in either direction | 2 |
| The swap works both ways (perfect match) | 5 |
| Their average rating, divided by 5 | 0 to 1 |

The matches are sorted by these points. The ring shows the points times 10 as a percentage, so 10 points or more fill it.

**Example:** you teach Java and want React. Asha teaches React and wants Java, and has 4 stars. That is 2 shared skills (4 points), it works both ways (5 points), and the rating adds 0.8. Asha gets 9.8 points, and the ring shows 98%.

The rating adds at most 1 point, which is less than one shared skill. It only decides between students who fit you equally well.

**Circles** link you with two people you can't swap with directly: you teach Arjun Python, Arjun teaches Meera Figma, and Meera teaches you React. `findCircles.js` collects the people who only want something from you and the people who only teach you something. Then it looks for pairs where the first can teach the second. Anyone can decline while the circle is pending.

## Setup and run

You need Node.js 22.13 or newer and a MongoDB database (local or Atlas). Port 5173 must be free, because the API only accepts requests from that address.

1. Clone this repository. Copy `server/.env.example` to `server/.env` and fill in your own values:

   | Name | What to put there |
   |---|---|
   | `MONGO_URI` | your MongoDB connection string |
   | `JWT_SECRET` | any long random text |
   | `PORT` | `5000` |
   | `CLIENT_URL` | `http://localhost:5173` |

2. Start the server. `npm run seed` adds the sample students.

   ```
   cd server
   npm install
   npm run seed
   npm run dev
   ```

3. Start the client in a second terminal:

   ```
   cd client
   npm install
   npm run dev
   ```

4. Open http://localhost:5173 and click **Try the demo**.

If the API is not at `http://localhost:5000/api`, set `VITE_API_URL` in `client/.env.local`.

### Sample data

`npm run seed` (in `server/`) creates 10 sample students with swaps, circles and reviews. Run it again to reset them. It only replaces sample accounts, never real ones.

The **Try the demo** button logs in as `demo@skillswap.example`. To see the other side of a request, log in as another sample student, for example `priya@skillswap.example`. They all use the password `demo123`.

Sample students and real accounts never see each other, so a new account of your own starts with an empty board.

### Tests

```
cd server
npm test
```

The tests send real requests to the API with Supertest and check the results in MongoDB. They use a separate `skillswap_test` database on the same MongoDB server and delete it afterwards. They cover:

- registration and login, with invalid input, duplicate emails and too many failed tries
- missing or invalid tokens, unknown routes and malformed JSON
- match ranking, the rating bonus, and keeping emails and passwords out of the results
- browsing by skill, also with characters like `c++`
- sending, accepting and rating a swap, and who is allowed to
- starting a circle, and two members accepting it at the same moment
- security headers and the allowed client address

## API

All routes except register and login need an `Authorization: Bearer <token>` header.

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/users/me` | Get my profile |
| PUT | `/api/users/me` | Update my profile and skills |
| GET | `/api/users/matches` | Get ranked matches |
| GET | `/api/users?skill=&show=` | Browse students. `show` is `all`, `teaches` or `wants` |
| GET | `/api/users/:id/reviews` | Read the reviews about a student |
| POST | `/api/swaps` | Send a swap request |
| GET | `/api/swaps` | List requests I sent and received |
| PATCH | `/api/swaps/:id` | Accept or reject (receiver only) |
| POST | `/api/swaps/:id/rating` | Rate the other person once, after the swap was accepted |
| GET | `/api/circles/suggestions` | Find circles I could start |
| GET | `/api/circles` | List my circles |
| POST | `/api/circles` | Start a circle |
| PATCH | `/api/circles/:id` | Accept or reject (any member) |

## Bugs found and fixed

- **Server claimed to run when it didn't.** If port 5000 was taken, it still printed "Server running". Express 5 passes startup errors to the `listen` callback, which ignored them.
- **Sent requests looked unsent.** "Request sent" changed back after switching tabs, because only the page remembered it. It now comes from the API.
- **Server downtime logged people out.** Reloading while the API was unreachable deleted the login token. It is now removed only when the API rejects it.
- **Some requests could never succeed.** Asking for a swap with someone who teaches nothing always failed. Their notice now has nothing to tear off.
- **Two quick requests looked like one.** If you asked a second person before the first request finished, only one of them was marked as sent. The page now adds each request to the latest list.

## Known limitations

- Skill names must match exactly, so "js" and "javascript" count as different skills.
- You choose the skill you want to learn, but the app picks the skill you offer in return. You can't write your own message or cancel a sent request.
- Circles always have three people and can't be rated.
- A rating can't be changed later.
- There is no email verification or password reset.
- The login token is kept in the browser's local storage. That is simple, but a cookie that scripts can't read would be safer.
- Failed logins are counted by IP address in the server's memory. People on the same Wi-Fi share the limit, and a restart clears the count.
- Browse shows the first 60 students, and matches are not split into pages.
- The tabs have no web address of their own, so the browser's Back button leaves the app.
- Everyone who tries the demo shares one account, so they see each other's changes.
- The React client has no automated tests.
- The fonts come from Google Fonts, so without internet the app shows plain ones.

## AI Development Experience (Code0)

I used the **CodeZero (Code0) VS Code extension** by Frigga Labs, with this repository connected, to understand, review and improve the code. Below are five tasks I did with it.

### 1. Understanding the three-way skill circles and the frontend flow
- **Task:** Asked Code0 to explain how `findCircles` finds three-way skill swaps, and how the React app is organised (`App.jsx`, `api.js`, `components/`).
- **How Code0 helped:** It walked through the API routes (`/api/swaps`, `/api/circles`) and the frontend step by step: how `api.js` adds the token, how `App.jsx` switches between screens, and which component handles each tab.
- **What I checked myself:** I opened `server/routes/circles.js` and `client/src/App.jsx` and followed the code line by line to match the explanation.
- **Outcome:** I can now explain how a request travels from a button click to the database and back.

![Code0: findCircles and frontend](docs/screenshots/code0-1-findcircles-and-frontend.png)

### 2. Security review of the auth middleware
- **Task:** Asked Code0 to review `server/middleware/auth.js` and the login code for security problems.
- **How Code0 helped:** It confirmed the token signature is really checked with `jwt.verify` (not `jwt.decode`), that the server refuses to start without `JWT_SECRET`, and that errors go to the central error handler.
- **What I checked myself:** I read `server/middleware/auth.js` and `server/index.js` to confirm these points.
- **Outcome:** No critical issues found in the JWT handling.

![Code0: security review](docs/screenshots/code0-2-security-review.png)

### 3. How the axios interceptor attaches the JWT
- **Task:** Asked Code0 to explain how `client/src/api.js` sends the login token with every request.
- **How Code0 helped:** It explained that the interceptor reads the token from `localStorage` before each request and adds the `Authorization: Bearer <token>` header, and that a 401 response logs the user out.
- **What I checked myself:** I logged in and checked the request headers in the browser's Network tab.
- **Outcome:** I understand the full login flow from frontend to backend.

![Code0: axios interceptor](docs/screenshots/code0-3-axios-interceptor.png)

### 4. Improvement suggestion: preventing duplicate pending requests
- **Task:** Asked Code0 to suggest one improvement for `server/routes/swaps.js`.
- **How Code0 helped:** It pointed out that two requests sent at the same moment could both pass the `findOne` duplicate check, and suggested a MongoDB unique partial index on `{ from, to }` for pending requests, noting that the existing error handler already turns a duplicate-key error (11000) into a 409 response.
- **What I checked myself:** I reviewed the suggestion against `server/models/SwapRequest.js` and `server/middleware/errorHandler.js`.
- **Outcome:** Recorded as a planned improvement; not applied yet because existing duplicate data must be cleaned first.

![Code0: duplicate requests](docs/screenshots/code0-4-duplicate-requests.png)

### 5. Architecture overview
- **Task:** Asked Code0 for an overview of the whole app, using sending a swap request as an example.
- **How Code0 helped:** It traced the full path: the Matches tab, then `api.post("/swaps")`, then the `auth.js` token check, then the validations in `swaps.js`, then saving a `pending` SwapRequest, then the receiver accepting it.
- **What I checked myself:** I tested this flow in the app with two accounts.
- **Outcome:** I used this to prepare explanations for the interview.

![Code0: architecture overview](docs/screenshots/code0-5-architecture-overview.png)

## Other AI tools

Claude Code was used to review the first version of this app and fix the bugs listed above. It also wrote the notice-board design, the dashboard, browse, ratings, skill circles, the sample data, the tests and the drafts of this README and LEARNING.md.
