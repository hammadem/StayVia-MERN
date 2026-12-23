# StayVia — MERN

StayVia is a full-stack accommodation listing and review application. This repository migrates the original StayVia EJS frontend to React while retaining the original layouts, Bootstrap and Font Awesome assets, styles, routes, MongoDB models, Passport sessions, Cloudinary uploads, Mapbox geocoding, Joi validation, and listing/review features.

The [original StayVia project](https://github.com/hammadem/StayVia) and its existing deployment are unchanged.

## Project structure

```text
StayVia-MERN/
├── Frontend/
│   ├── public/css/                # Original CSS and rating styles
│   ├── src/
│   │   ├── views/
│   │   │   ├── components/        # Nav, Flash, Footer, Map, ListingFields
│   │   │   ├── ListingsPage.jsx
│   │   │   ├── ListingDetailsPage.jsx
│   │   │   ├── CreateListingPage.jsx
│   │   │   ├── EditListingPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── SignupPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   └── ErrorPage.jsx
│   │   ├── utils/api.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── Backend/
│   ├── controllers/
│   ├── routers/
│   ├── models/
│   ├── init/
│   ├── utils/
│   ├── test/
│   ├── app.js
│   ├── Cloud_Config.js
│   ├── middlewares.js
│   ├── schema.js
│   ├── cron-refresher.js
│   ├── .env.example
│   └── package.json
├── Images/
├── LICENSE
├── package.json
└── README.md
```

## Install and run locally

Use Node.js 22.12+ (or a newer supported version) and npm.

```bash
git clone https://github.com/hammadem/StayVia-MERN.git
cd StayVia-MERN
npm run setup
```

Copy `Backend/.env.example` to `Backend/.env` and supply your own configuration. Do not commit the .env file.

| Variable | Purpose |
|---|---|
| ATLAS_DB | MongoDB connection string |
| SECRET | Session signing secret |
| CLOUD_NAME, CLOUD_API, CLOUD_API_SECRET | Cloudinary configuration |
| MAP_TOKEN | Backend Mapbox geocoding token |
| MAP_PUBLIC_TOKEN | Optional public Mapbox browser token (required if MAP_TOKEN is secret) |
| PORT | Backend port, default 8080 |
| KEEP_ALIVE_URL | Optional URL for the original 14-minute cron keep-alive; use your own deployment |

Start two terminals from the repository root:

```bash
npm run dev:backend
```

```bash
npm run dev:frontend
```

Open http://localhost:5173/listings. The Vite proxy forwards /api requests to Express on port 8080. Passport still uses the same MongoDB-backed cookie sessions; no JWT conversion or database migration is required.

## Frontend and backend integration

React uses the current browser URL to fetch a JSON page from the Express API. The API retains the existing page response format. For example, GET /api/listings returns:

```json
{
  "view": "index",
  "listPresent": [],
  "success": [],
  "error": [],
  "currUser": null,
  "reqPath": "/listings"
}
```

`App.jsx` selects the corresponding React view and spreads the server response into its props. It renders the shared navigation, flash messages, and footer directly. Each form declares its API endpoint and HTTP method using `submitForm`, which handles browser validation, form encoding, and redirects. `utils/api.js` is the single place where API requests are sent.

| Route | HTTP method | JSON view / response |
|---|---|---|
| /listings | GET | index: listPresent |
| /listings/category/:categoryName | GET | index: listPresent |
| /listings/search?destination=Islamabad | GET | index: listPresent (matches accommodation title, location, country, or geocoded destination; otherwise redirectTo) |
| /listings/new | GET | new |
| /listings | POST (multipart) | redirectTo |
| /listings/:id | GET | show: listingDet, mapToken |
| /listings/:id/edit | GET | edit: listing, originalURl, categories |
| /listings/:id | PUT (multipart) | redirectTo |
| /listings/:id | DELETE | redirectTo |
| /listings/:id/review | POST | redirectTo |
| /listings/:id/reviews/:reviewId | DELETE | redirectTo |
| /signup | GET / POST | signup / redirectTo |
| /login | GET / POST | signin / redirectTo |
| /logout | GET | redirectTo |
| /dashboard | GET (authenticated) | dashboard: stats, myListings |

The logged-in Dashboard displays the user's listing count, portfolio average star rating (the mean of rated listings' individual averages), and their own listings with review counts and links to view or edit them. Unrated listings display “No reviews yet” and are excluded from the average; no database migration is needed.

New registrations require a valid email address format and a password with at least 8 characters, including lowercase, uppercase, a number, and a special character. The form and backend both enforce these rules; the email check does not verify mailbox ownership. Existing users can still sign in with their existing passwords.

React calls these routes with an /api prefix, leaving the browser page URLs unchanged. For example, the visible page /listings/123 uses GET /api/listings/123. When Express is run without a built frontend, the original unprefixed backend URLs are also available. Search is a normal GET with a query parameter, so results can be refreshed, bookmarked, and revisited using browser history. React sends native PUT and DELETE requests for updates and removals. The old POST search and method-override routes remain supported for existing clients.

Former res.redirect calls now send `{ "redirectTo": "/listings" }`. React navigates there and the following page request consumes the original session flash messages. Error pages receive `err: { status, message }` as a prop.

## Production build

```bash
npm run setup
npm run build
npm start
```

Express serves Frontend/dist at the original page URLs and the JSON API under /api, including SPA reloads and direct links. Set NODE_ENV=production and the environment values on your hosting platform; production sessions require HTTPS. For Render, the build command is `npm run setup && npm run build` and the start command is `npm start`.

## Tests

```bash
npm test
```

The backend tests exercise the JSON page contract and routes with mocked database models/sessions rather than using real service credentials. Frontend tests cover API requests, redirects, errors, and form encoding. Full integration with MongoDB, Cloudinary and Mapbox requires your own configured services.

The existing seed script in Backend/init is intentionally not run by startup. It deletes existing listings before inserting seed data; use it only against a disposable development database.

## License

ISC. Developed by [hammadem](https://github.com/hammadem).
