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

To create the first principal, choose **Principal** on the login page and select
**Create the principal account** in the local development app. Setup is blocked
in production and after a principal account already exists.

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

## Deploy for public use

This repository includes a Render Blueprint for the API. A public deployment
also needs a MongoDB database and a frontend deployment:

1. Create a MongoDB Atlas database and a database user. Copy the connection
   string for the database; keep its password private.
2. In Render, create a new Blueprint from this GitHub repository and apply
   `render.yaml`. Enter the Atlas connection string as `MONGO_URI`. Render
   generates `JWT_SECRET`; set `CLIENT_URL` temporarily to `http://localhost:5173`
   until the frontend is deployed.
3. In Atlas Network Access, allow the outbound IP addresses listed for the
   Render service, then redeploy the API and wait for its health check to pass.
   Copy its Render URL, for example `https://student-attendance-api.onrender.com`.
4. Import this repository into Vercel. Leave the project root at the repository
   root and set `VITE_API_URL` to the API URL with `/api` appended, for example
   `https://student-attendance-api.onrender.com/api`. Deploy the frontend.
5. Copy the Vercel site URL. In the Render service's environment settings, set
   `CLIENT_URL` to that exact URL, then redeploy the API.
6. Open the Vercel site, create a teacher account, and test login, student
   management, and attendance using non-sensitive test data first.

The frontend's API URL is included at build time, so redeploy the frontend after
changing `VITE_API_URL`. Never put database credentials, SMTP passwords, or
other secrets in Vercel's `VITE_*` variables or in GitHub. Only use real student
information after confirming access controls, backups, and your institution's
data-protection requirements. To enable password-reset emails, also configure
`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `MAIL_FROM` in
Render's environment settings. Teacher registration is public; it does not
create a principal account.
