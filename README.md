# StayVia — MERN

StayVia is a MERN accommodation listing and review application. A React single-page application owns navigation, UI, forms and session state. An Express JSON API handles authentication, listings, reviews and dashboard data using MongoDB, Passport sessions, Cloudinary uploads, Mapbox geocoding and Joi validation.

The [original StayVia project](https://github.com/hammadem/StayVia) and its existing deployment are unchanged.

## Project structure

```text
StayVia-MERN/
├── Frontend/
│   ├── public/css/                # Original CSS and rating styles
│   ├── src/
│   │   ├── components/            # Nav, Notice, Footer, Map, ListingFields
│   │   ├── constants/categories.js # Display categories and icons
│   │   ├── pages/                  # React Router page components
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
│   ├── constants/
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
│   ├── keep-alive.js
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
| KEEP_ALIVE_URL | Optional URL for a 14-minute keep-alive request; leave unset if unnecessary |
| SEED_OWNER_ID | Existing development user ID; only needed for the optional seed script |

Start two terminals from the repository root:

```bash
npm run dev:backend
```

```bash
npm run dev:frontend
```

Open http://localhost:5173/listings. The Vite proxy forwards /api requests to Express on port 8080. Passport still uses the same MongoDB-backed cookie sessions; no JWT conversion or database migration is required.

## Frontend and backend integration

React Router in `Frontend/src/App.jsx` defines the browser routes. Pages call Axios directly with the small shared client in `utils/api.js` (for example, `api.get("/listings")` or `api.post("/listings", formData)`). They handle loading, submission, errors and navigation locally. Forms use direct submission handlers without pending state; each page keeps only the data and error state it needs. One-time loads are plain Axios GET requests. Search and listing-ID changes use a local effect flag to ignore outdated responses; no request cancellation setup or custom API hooks are needed. App manages session state, protected routes and notifications. Forms use native HTML validation, with Joi on the server. The backend never selects a React component or returns a browser redirect.

For example, the URL `/listings/123` renders ListingDetailsPage, which calls `GET /api/listings/123`. A collection request returns:

```json
{
  "listings": []
}
```

| API endpoint | Method | Request / response |
|---|---|---|
| /api/auth/session | GET | Current user or null |
| /api/auth/signup | POST | JSON username, email, password → user and message |
| /api/auth/login | POST | JSON username, password → user and message |
| /api/auth/logout | POST | Message |
| /api/listings | GET | Optional category and destination query parameters → listings |
| /api/listings/:id | GET | Listing with reviews, owner and public map token |
| /api/listings | POST | Multipart listing fields and optional image → id and message |
| /api/listings/:id | PUT | Multipart listing fields and optional image → id and message |
| /api/listings/:id | DELETE | Message |
| /api/listings/:id/reviews | POST | JSON comment and rating → id and message |
| /api/listings/:id/reviews/:reviewId | DELETE | Message |
| /api/dashboard | GET | Signed-in user's stats and listings |

Listing upload fields are `title`, `description`, `price`, `location`, `country`, `category`, and optional `image`. Errors return a standard HTTP status (400, 401, 403, 404 or 500) and a JSON object with a `message` field. There are no page-render responses or unprefixed API routes.

Search and categories use one browser route, such as `/listings?destination=Islamabad&category=Homestays`, backed by the same collection endpoint. Search still supports accommodation names, destinations, countries and geocoded destinations. No-match results display an empty state.

The dashboard displays a user's listing count, portfolio average star rating (the mean of rated listings' individual averages), and their own listings with review counts and links to view or edit them. Unrated listings are excluded from the average.

New registrations require a valid email address and a password of at least 8 characters, including lowercase, uppercase, a number, and a special character. Validation runs both in React and on the server. Existing users can still sign in with their existing passwords.

Passport and MongoDB-backed cookie sessions are retained. No database migration is required. API clients must use the new data endpoints, flat fields, JSON requests for non-file forms, and native HTTP methods.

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

Backend tests exercise REST endpoints, session authentication, validation, access controls, safe seeding and listing/review operations with mocked database models and services. Frontend tests cover Axios queries, JSON requests, uploads, HTTP errors, and category consistency. Full integration with MongoDB, Cloudinary and Mapbox requires your own configured services.

### Optional development seed

Use a disposable, empty development database. Set `ATLAS_DB` and `SEED_OWNER_ID` in Backend/.env (the owner ID must belong to a user in that database), then run:

```bash
npm run seed --prefix Backend
```

Seeding is never run at startup. It refuses production mode, missing owners and non-empty listing collections. It does not delete existing records.

## License

ISC. Developed by [hammadem](https://github.com/hammadem).
