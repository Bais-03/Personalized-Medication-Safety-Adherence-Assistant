# MediSync Backend

Node.js + Express.js + MongoDB (Mongoose) REST API for **MediSync – Personalized Medication Safety and Adherence Assistant**.

## Tech Stack
- **Runtime:** Node.js (ES Modules)
- **Framework:** Express.js
- **Database:** MongoDB & Mongoose
- **Security & Validation:** Helmet, CORS, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `zod`
- **Scheduling & Notifications:** `node-cron`, `nodemailer`
- **Testing:** Jest & Supertest

## Setup & Installation

```bash
cd backend
npm install
cp .env.example .env
```

Update `.env` with your local `MONGO_URI` and a secure `JWT_SECRET`.

## Running the Server

- **Development (with auto-reload):**
  ```bash
  npm run dev
  ```
- **Production:**
  ```bash
  npm start
  ```
- **Tests:**
  ```bash
  npm test
  ```
- **Dataset Import & Seeding (once implemented):**
  ```bash
  npm run import:datasets
  npm run seed
  ```

## Health Check
- `GET http://localhost:5000/api/health`
