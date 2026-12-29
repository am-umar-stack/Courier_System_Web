# A.M.U Courriers

A courier booking and parcel tracking site for cities across Pakistan. Two lorries come down a forest highway on the home page, and a truck on the tracking page drives to the stop your parcel has reached.

This is a portfolio project. It does not carry real parcels.

![Home page with two lorries on a highway at dusk](docs/home.png)

![Tracking page showing a parcel in transit from Karachi to Lahore](docs/tracking.png)

## What it does

Customers can:

- book a pickup, see the price before confirming, and get a tracking number at once
- follow a parcel from pickup to delivery, with the city and time of each stop
- leave a review

Staff can sign in at `/desk` to:

- search and filter parcels, move them to the next stop, or cancel them
- publish or delete reviews

It works on phones, has day and night themes, and respects the reduced motion setting.

## Run it

You need Node.js 22.12 or newer. The database is a local SQLite file, so there is nothing else to install.

```bash
npm install
npm run setup         # creates the database
npm run admin:create  # asks for a staff email and password
npm run dev           # http://localhost:3000
```

For production, run `npm run build` and then `npm start`. Serve it over HTTPS, because the sign-in cookie requires it. Settings are listed in `.env.example`.

## Security

| Risk | What the app does |
| --- | --- |
| Stolen passwords | Hashes them with scrypt and a random salt. There is no default account. |
| Stolen sessions | Keeps the token in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie. The database holds only its hash, and it expires after 8 hours. |
| Password guessing | Allows 5 failed sign-ins per address every 15 minutes. Wrong emails and wrong passwords get the same answer. |
| Skipping the sign-in page | Checks the session on the server for every staff request. |
| Personal data leaks | Tracking pages show "Fatima A.", never full names or phone numbers. Tracking numbers are random and too many to guess. |
| Tampered requests | Validates every field on the server, which also sets the price. Unknown fields are refused. |
| Script injection | React escapes all text, and a Content-Security-Policy blocks inline scripts. |
| Requests from other sites | Refuses them, on top of the `SameSite` cookie. |

Known limits: rate limits live in memory, so they reset on restart and are not shared between servers. Names and phone numbers are not encrypted in the database file.

## How it is built

React 19 and Vite in the browser, Express 5 on the server, and Prisma with SQLite for data.

```
shared/   prices, statuses and validation used by both sides
server/   API, sessions and security
src/      pages, animated artwork and styles
prisma/   database schema and migrations
test/     API, security and pricing tests
```

`npm test` runs the tests against a temporary database. GitHub Actions runs the type check, build, tests and a dependency audit on every pull request.

## Credits

The visual style was inspired by [Logistic Website UIUX Design](https://dribbble.com/shots/27040850-Logistic-Website-UIUX-Design) by Ismail Nahid. The logo, artwork, text and code here are original. The typefaces are Big Shoulders and Hanken Grotesk.
