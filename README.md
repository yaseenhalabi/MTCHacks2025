# MTCHacks 2026
Source code for the MTCHacks website. It's a Vite + React site deployed on Vercel, with
registration handled by Vercel Functions in `/api` and a Postgres database.

### Installation
```
git clone <repo>
cd <repo>
npm i
cp .env.example .env.local   # needed for registration; see docs/REGISTRATION.md
npm run dev
```

### Where to update things
| What | File |
| --- | --- |
| Event dates, location, social links | `src/config/event.ts` |
| Registration button / status wording | `src/config/event.ts` |
| Schedule | `src/data/scheduleData.ts` |
| Prizes | `src/data/prizes.ts` |
| Mentors | `src/data/mentors.ts` |
| Sponsors | `src/data/sponsors.ts` |
| FAQ | `src/data/faq.ts` |
| Colors | top of `src/App.css` (CSS) and `src/theme.ts` (animated background) |
| Capacity (200 confirmed / 100 waitlist) | environment variables, see `.env.example` |

Empty schedule/prize/mentor/sponsor lists show a "Coming Soon" placeholder automatically.

### Registration
See [docs/REGISTRATION.md](docs/REGISTRATION.md) for setup, the waitlist,
exporting data and downloading resumes, and handling cancellations.
