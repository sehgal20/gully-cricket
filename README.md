# Gully Cricket

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![React and Vite](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-149eca)
![Node.js and Express](https://img.shields.io/badge/API-Node.js%20%2B%20Express-43853d)
![MongoDB](https://img.shields.io/badge/Database-MongoDB-00684a)
![Socket.IO](https://img.shields.io/badge/Live%20updates-Socket.IO-black)

Gully Cricket is a free, open-source scorekeeping and league management app for grassroots cricket. Hosts can register teams, run matches, and share a live scorecard that spectators can open without an account.

## Why I built it

I captained a district-level tennis-ball cricket team in India. I found that paywalls, accessibility barriers, and disconnected tools made it harder for local organizers to run a competition and for friends and families to follow it. Gully Cricket brings basic administration, scoring, and spectator access together so that communities can use the essential features for free.

The longer-term goal is to support the grassroots ecosystem, including affordable equipment such as bats and umpire kits. The equipment marketplace is a future idea.

## What works today

- **Leagues and tournaments** — Create tournaments, add teams, browse tournaments, and view points tables. The API supports host-managed points updates.
- **Teams and players** — Build rosters from registered player lookups or guest entries. Player profiles and batting, bowling, and six-hitting leaderboards show recorded statistics.
- **Hosted matches** — Set up teams, overs, venue, and an optional schedule. The server records the coin flip and the winner’s decision to bat or bowl. Hosts select openers for each innings.
- **Live scoring** — Record deliveries, runs, extras, wickets, and bowler changes. The application calculates targets, match results, and career statistics from recorded play.
- **Public scorecards** — Share the match link or QR code. Spectators receive live updates and can view batting and bowling figures without signing in.
- **Accounts and permissions** — bcrypt password hashing, JWT authentication, role checks, and server-side resource ownership checks.

| Access | Permissions |
| --- | --- |
| Guest | Open public scorecards and player profiles, and browse leagues and leaderboards. |
| `player` | Sign in and view their account. Hosting and scoring routes are restricted. |
| `host` | Role assigned through public registration. Can create and manage their own teams, matches, and tournaments, look up players, and score their own matches. |
| `tester` | Same hosting permissions within their own resources. The seeded tester is restricted to the local demo environment. |
| `admin` | Can access other hosts’ resources where the backend implements the admin override. Public registration cannot grant this role. |

## Architecture

```mermaid
flowchart LR
    Browser["React browser client"]
    API["Node.js / Express"]
    DB[("MongoDB")]
    Browser <-->|HTTP JSON and multipart| API
    Browser <-->|Socket.IO match notifications| API
    API <-->|Mongoose| DB
```

React, React Router, and Vite power the frontend. Axios calls the Express API. The backend stores users, teams, tournaments, matches, innings, and deliveries through Mongoose. The scorer writes over authenticated HTTP. The server sends a notification to the match’s Socket.IO room, and the spectator client refreshes the public scorecard. Vite proxies API, upload, and Socket.IO requests during local development.

```text
backend/
  config/          MongoDB and demo environment checks
  controllers/     Account, team, tournament, match, and scoring logic
  middleware/      Authentication, upload checks, and match write guard
  models/          Mongoose schemas
  routes/          Express routes
  server.js        HTTP and Socket.IO server
frontend/
  src/components/  Shared interface components
  src/context/     Authentication state
  src/pages/       Host and spectator views
  vite.config.js   Local development proxy
screenshots/       Interface previews
```

## Run locally

### Prerequisites

- Git, Node.js 22 or newer, and npm. The release checks used Node.js 24.
- A local MongoDB Community Server listening on IPv4 loopback at port `27017`. Start the MongoDB service before starting the backend. MongoDB creates the development database when needed. [MongoDB installation guide](https://www.mongodb.com/docs/manual/installation/)

### Install dependencies

```powershell
git clone https://github.com/sehgal20/gully-cricket.git
cd gully-cricket
npm ci --prefix backend
npm ci --prefix frontend
```

### Configure the backend

Create `backend/.env` from [the backend example](backend/.env.example). Preserve an existing local file if you already have one.

```powershell
if (-not (Test-Path backend/.env)) {
  Copy-Item backend/.env.example backend/.env
}
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Paste the locally generated value into `JWT_SECRET` in your ignored file. Keep the value private.

| Variable | Local configuration |
| --- | --- |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/gully_cricket` |
| `JWT_SECRET` | Required. Use the generated value above. The server requires at least 32 characters and rejects the example placeholder. |
| `PORT` | Defaults to `5000`. |
| `CLIENT_URL` | Defaults to `http://localhost:5173`. Set your allowed client origin explicitly for production. |
| `NODE_ENV` | Use `development` locally or `test` for the isolated demo. |
| `DEMO_MONGO_URI` | Optional. Used only by the demo seeder. |

The frontend works through the Vite proxy with no required environment file. The shell variable `API_PROXY_TARGET` overrides its default backend target, `http://127.0.0.1:5000`. The optional `VITE_API_URL` overrides the browser’s Socket.IO origin. Vite exposes `VITE_*` settings to the browser. Keep secrets out of them. [Frontend example](frontend/.env.example)

### Start both services

Run the commands from the project root in separate terminals.

```powershell
npm --prefix backend start
```

```powershell
npm --prefix frontend run dev
```

Open [the local frontend](http://localhost:5173). The API listens on port `5000` by default.

### Isolated demo

Run the seeder only against a disposable local MongoDB instance and the exact database named `gully_cricket_demo_test`. It refuses production mode, other database names, remote hosts, credentials, URI options, and a `MONGO_URI` targeting the demo database during seeding.

```powershell
cd backend
$env:NODE_ENV = 'test'
$env:DEMO_MONGO_URI = 'mongodb://127.0.0.1:27017/gully_cricket_demo_test'
npm run seed:demo
```

Keep the generated login information private. In a separate terminal, set `NODE_ENV=test` and `MONGO_URI` to the demo URI, configure a separate JWT secret, and start the backend. Keep the demo instance local. [Demo account guide](backend/DEMO-ACCOUNTS.md)

### Available npm scripts

| Package | Scripts |
| --- | --- |
| Backend | `start` runs Node.js, `dev` uses Nodemon, and `seed:demo` populates the isolated demo. |
| Frontend | `dev` starts Vite, `build` generates static production assets, and `preview` serves the build locally. |

### Verify a change

```powershell
npm --prefix frontend run build
npm --prefix backend audit
npm --prefix frontend audit
git diff --check
git diff --cached --check
```

Run `node --check` on changed backend JavaScript files. Use an isolated database for workflows that write records. A useful end-to-end check covers registration and login, a second host denied access to the match, team setup, the toss, both innings, and live updates in a separate signed-out browser. There is currently no committed automated test suite.

## Screenshots

These screenshots show an earlier interface using example match data. The roster screenshot uses a redacted copy. Display names in the examples do not represent endorsements or actual project participation.

### Account and dashboard

![Login form](screenshots/Screenshot%202026-03-27%20132517.png)
*Login with your phone number and password.*

![Registration form](screenshots/Screenshot%202026-03-27%20132529.png)
*Create a profile before hosting your first match.*

![Host dashboard](screenshots/Screenshot%202026-03-27%20130912.png)
*See career totals and find hosted matches.*

### Roster and toss

![Roster setup with phone numbers redacted](screenshots/team-roster-redacted.png)
*Build a match roster by looking up registered players or adding guests.*

![Toss and opening player selection](screenshots/Screenshot%202026-03-27%20132158.png)
*Choose the opening players after the toss.*

### Scoring and spectators

![Live scoring controls](screenshots/Screenshot%202026-03-27%20132216.png)
*Record deliveries, runs, and extras from the scoring panel.*

![Wicket recording dialog](screenshots/Screenshot%202026-03-27%20132231.png)
*Record a dismissal and select the next batter when needed.*

![Public live scorecard](screenshots/Screenshot%202026-03-27%20132245.png)
*Follow the match as a spectator without signing in.*

![Player leaderboards](screenshots/Screenshot%202026-03-27%20132254.png)
*Browse batting and bowling performance.*

## Known limitations and roadmap

- Scoring currently spans multiple database writes. In-process serialization helps on one server. Crash recovery and multi-instance scoring need transactional or idempotent writes and deployment testing.
- Public accounts can host, and roster lookup does not obtain player consent. Planned improvements include roster invitations and clearer privacy controls.
- The app stores bearer tokens in browser local storage. A public deployment needs appropriate HTTPS, origin restrictions, and protection against abuse. Review how player data and uploads are stored and shared before hosting publicly.
- Planned improvements include stronger automated tests and CI, accessibility and mobile refinements, more detailed player analytics, tournament scheduling and standings automation, and a verified public deployment.
- The equipment marketplace and broader community ecosystem remain future work. Essential scoring and spectator access are intended to stay free.

## Contributing and license

Start with [CONTRIBUTING.md](CONTRIBUTING.md) for the development workflow and how to report security issues. Gully Cricket is released under the [MIT License](LICENSE), copyright © 2026 Sahil Sehgal.

Thanks to grassroots players, scorers, and organizers whose needs inspired the project. Dependencies retain their own licenses. The app loads Bebas Neue, Rajdhani, and Inter from Google Fonts. Those typefaces retain their upstream terms. GitHub badges are served by Shields.io.
