# SkillSwap Campus

A MERN app where students teach each other. You list what you can teach and what you want to learn, and the app finds people to swap with.

**The problem:** the person who could teach you React may be in the next classroom, looking for someone to teach them Java, and neither of you knows it. Even when you do find them, two people rarely want exactly what the other offers. SkillSwap Campus ranks the direct swaps, and it also finds circles of three people who can teach each other when no two of them could swap.

## Screenshots

**Matches:** two-way swaps come first

![Matches page](docs/screenshots/matches.png)

**Circles:** three-way swaps

![Circles page](docs/screenshots/circles.png)

**Requests:** emails appear only after a request is accepted

![Requests page](docs/screenshots/requests.png)

**Login and profile**

![Login page](docs/screenshots/login.png)

![Profile page](docs/screenshots/profile.png)

## Features

- Register and log in
- Profile with skills to teach and skills to learn
- Ranked matches
- Swap requests that the receiver can accept or reject
- Skill circles: three-way swaps that start once all three people accept
- Email addresses stay hidden until everyone involved has accepted
- Demo account with sample students

## Technologies

| Part | Used |
|---|---|
| Client | React 19, Vite, Axios |
| Server | Node.js, Express 5 |
| Database | MongoDB with Mongoose |
| Login | JSON Web Tokens, passwords hashed with bcrypt |
| Tests | Node.js built-in test runner |

## Architecture

```
client/src/
  App.jsx              session handling and tabs
  api.js               Axios client, adds the login token to every request
  components/          one component per screen
server/
  index.js             connects to MongoDB and starts the server
  app.js               Express app: routes and error handling
  middleware/auth.js   checks the login token
  models/              User, SwapRequest, Circle
  routes/              auth, users, swaps, circles
  findCircles.js       finds three-way swaps
  seed.js              sample data for the demo account
```

The React client calls the REST API with a token. The `auth` middleware turns that token into a user id, then the route validates the input and reads or writes MongoDB through Mongoose. Errors come back as JSON with a `message` that the client shows to the user.

## Setup and run

You need Node.js 22.13 or newer and a MongoDB database (local or Atlas).

1. Clone this repository and create `server/.env`:

   ```
   MONGO_URI=your MongoDB connection string
   JWT_SECRET=a long random string
   PORT=5000
   ```

2. Start the server. `npm run seed` adds the sample students for the demo.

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

To see the other side of a request, log in as another sample student, for example `priya@skillswap.example`. They all use the password `demo1234`. Run `npm run seed` again to reset the sample data. Sample students and real accounts are never shown to each other.

If the API is not at `http://localhost:5000/api`, set `VITE_API_URL` in `client/.env.local`.

## How matching works

A user appears in your matches if they teach something you want, or want something you teach. Each shared skill scores 2 points. If it works both ways it is a perfect match and gets 5 extra points.

A circle links you with two people you can't swap with directly: you teach Arjun Python, Arjun teaches Meera Figma, and Meera teaches you React. Anyone can decline while the circle is pending.

## API

All routes except register and login need an `Authorization: Bearer <token>` header.

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/users/me` | Get my profile |
| PUT | `/api/users/me` | Update my profile and skills |
| GET | `/api/users/matches` | Get ranked matches |
| POST | `/api/swaps` | Send a swap request |
| GET | `/api/swaps` | List requests I sent and received |
| PATCH | `/api/swaps/:id` | Accept or reject (receiver only) |
| GET | `/api/circles/suggestions` | Find circles I could start |
| GET | `/api/circles` | List my circles |
| POST | `/api/circles` | Start a circle |
| PATCH | `/api/circles/:id` | Accept or reject (any member) |

## Testing and debugging

```
cd server
npm test
```

The tests send real requests to the API and check the results in MongoDB. They use a separate `skillswap_test` database on the same MongoDB server and delete it afterwards. They cover:

- registration and login, including invalid input and duplicate emails
- missing or invalid tokens, unknown routes and malformed JSON
- match ranking, and keeping emails and passwords out of the results
- sending, accepting and re-answering a swap request, and who is allowed to
- starting a circle, and two members accepting it at the same moment

Bugs found and fixed:

- **Server claimed to run when it didn't.** If port 5000 was taken, it still printed "Server running". Express 5 passes startup errors to the `listen` callback, which ignored them.
- **Sent requests looked unsent.** "Request sent" changed back to "Request swap" after switching tabs, because it was only remembered by the page. It now comes from the API.
- **Server downtime logged people out.** Reloading while the API was unreachable deleted the login token. It is now removed only when the API rejects it.
- **Some requests could never succeed.** Asking for a swap with someone who teaches nothing always failed. The button is now disabled for them.

## Known limitations

- Skill names must match exactly, so "js" and "javascript" count as different skills.
- If several skills match, the app picks the first. Users can't choose the skill, write their own message or cancel a sent request.
- Circles always have three people.
- There is no email verification, password reset or limit on login attempts.
- Match results are not split into pages.
- Everyone who tries the demo shares one account, so they see each other's changes.
- The React client has no automated tests.

## AI development experience

### Code0

> **TODO before submitting:** fill in this table with 3 to 5 things actually done with the Code0 extension, then delete this note.

| Task | How Code0 helped | What I checked myself | Outcome |
|---|---|---|---|
| | | | |
| | | | |
| | | | |

### Claude Code

Claude Code was used to review the first version of the app and fix the bugs listed above. It also wrote skill circles, the demo data, the API tests and the draft of this README.
