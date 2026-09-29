# Student Attendance Management System

## Requirements

- Node.js 18 or newer
- MongoDB connection string for the API

## Run locally

Start the API in one terminal:

```powershell
cd server
Copy-Item .env.example .env
npm ci
npm run dev
```

Update `server/.env` with your MongoDB connection string and a long, random
`JWT_SECRET`. Configure the SMTP values if email features are needed.

Start the frontend in a second terminal from the repository root:

```powershell
Copy-Item .env.example .env
npm ci
npm run dev
```

The frontend uses `http://localhost:5000/api` by default. To use another API
address, set `VITE_API_URL` in the root `.env` file.

## Production

Build the frontend from the repository root with `npm run build`; the static
output is in `dist/`. Run the API as a Node.js service from `server/` with
`npm start`. Set the frontend's `VITE_API_URL` to the deployed API address and
configure the API environment variables in the hosting provider. Do not deploy
or commit local `.env` files.
