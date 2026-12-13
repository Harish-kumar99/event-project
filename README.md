# EventOrganise — Event Management & Booking Platform

A full-stack MERN (MongoDB, Express, React, Node.js) web application for discovering events, requesting ticket bookings with email OTP verification, and managing events and booking confirmations through user and admin dashboards.

--- 

## Features

- **Authentication & Account Verification**
  - User registration and login with `bcryptjs` password hashing and JWT-based authentication (`1d` token expiry).
  - 6-digit email OTP verification on signup and unverified login attempts (OTPs expire automatically after 5 minutes via MongoDB TTL index).
  - Role-based access control (`user` and `admin`).
- **Event Discovery & Search**
  - Browse upcoming events with ticket pricing, remaining seat counts, dates, and locations.
  - Debounced search filtering across event `title`, `category`, and `location`.
  - Detailed event view with live seat availability.
- **OTP-Verified Event Booking**
  - Authenticated users request a 6-digit booking OTP sent to their registered email before submitting a booking request.
  - Users can track booking status (`pending`, `confirmed`, `cancelled`) and payment status (`paid`, `not_paid`) from `/dashboard`, or cancel bookings.
- **Admin Dashboard**
  - Overview stats for total revenue, paid clients, and pending booking requests.
  - Create and delete events.
  - Confirm pending bookings (which decrements `availableSeats` and sends an HTML booking confirmation email) or cancel/reject booking requests.

---

## Tech Stack

### Frontend (`client/`)
- **React 19** & **Vite**
- **React Router DOM v7**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Axios** (with JWT `Authorization: Bearer <token>` request interceptor)
- **React Icons**

### Backend (`server/`)
- **Node.js** & **Express v5**
- **MongoDB** & **Mongoose v9**
- **JSON Web Token (`jsonwebtoken`)** & **`bcryptjs`**
- **Nodemailer** (configured for Gmail SMTP)
- **CORS** & **`dotenv`**

---

## Project Structure

```text
event-project/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   └── Navbar.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── EventDetails.jsx
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── PaymentFailed.jsx
│   │   │   ├── PaymentSuccess.jsx
│   │   │   ├── Register.jsx
│   │   │   └── UserDashboard.jsx
│   │   ├── utils/
│   │   │   └── axios.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
└── server/                     # Express + Mongoose backend
    ├── controllers/
    │   ├── authController.js
    │   ├── bookingController.js
    │   └── eventController.js
    ├── middlewares/
    │   └── auth.js
    ├── models/
    │   ├── Booking.js
    │   ├── Event.js
    │   ├── Otp.js
    │   └── User.js
    ├── routes/
    │   ├── authroute.js
    │   ├── bookingRoutes.js
    │   └── eventRoutes.js
    ├── utils/
    │   └── email.js
    ├── .env.example
    ├── index.js
    └── package.json
```

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** (local instance or MongoDB Atlas connection URI)
- **Gmail account** with an App Password (for sending OTP and booking confirmation emails via Nodemailer)

### 1. Backend Setup (`server/`)

```bash
cd server
npm install
```

Create a `.env` file in `server/` based on `server/.env.example`:

```env
PORT=5001
MONGO_URI=your_mongodb_connection_string
EMAIL_USER=your_gmail_address@gmail.com
EMAIL_PASS=your_gmail_app_password
JWT_SECRET=your_jwt_secret_key
```

> **Note:** `client/src/utils/axios.js` is configured with `baseURL: 'http://localhost:5001/api'`, and `server/index.js` falls back to port `5001` if `PORT` is unset. Keep `PORT=5001` in `server/.env` (even though `.env.example` lists `5000`), or update `baseURL` in `client/src/utils/axios.js` to match your chosen port.

Start the backend server:

```bash
# Development (with nodemon)
npm run dev

# Production
npm start
```

### 2. Frontend Setup (`client/`)

```bash
cd client
npm install
npm run dev
```

Available client scripts:
- `npm run dev` — Start the Vite development server
- `npm run build` — Build production assets into `client/dist`
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run ESLint

---

## API Endpoints

Base URL: `http://localhost:5001/api`

### Health Check
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Verify server status |

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a new user and send verification OTP |
| `POST` | `/auth/login` | Public | Authenticate user and return JWT (triggers OTP if unverified) |
| `POST` | `/auth/verify-otp` | Public | Verify account OTP and return JWT |

### Events (`/api/events`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/events` | Public | List all events (supports `?search=` query by title, category, or location) |
| `GET` | `/events/:id` | Public | Get details for a single event |
| `POST` | `/events` | Admin | Create a new event |
| `PUT` | `/events/:id` | Admin | Update an existing event |
| `DELETE` | `/events/:id` | Admin | Delete an event |

### Bookings (`/api/bookings`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/bookings/send-otp` | Authenticated | Send a 6-digit booking OTP to the user's email |
| `POST` | `/bookings` | Authenticated | Submit a booking request with `eventId` and `otp` |
| `GET` | `/bookings/my-bookings` | Authenticated | Fetch bookings for the authenticated user |
| `PUT` | `/bookings/:id/confirm` | Admin | Confirm a booking (`paymentStatus: "paid"`), decrement seats, and send confirmation email |
| `DELETE` | `/bookings/:id` | Authenticated | Cancel a booking (restores seat count if previously confirmed) |

---

## Database Models

- **User**: `name`, `email` (unique), `password`, `role` (`"user"` | `"admin"`), `isVerified`
- **Event**: `title`, `description`, `date`, `location`, `category`, `price`, `totalSeats`, `availableSeats`, `imageUrl`, `createdBy` (`User` ref)
- **Booking**: `userId` (`User` ref), `eventId` (`Event` ref), `status` (`"pending"` | `"confirmed"` | `"cancelled"`), `paymentStatus` (`"paid"` | `"not_paid"`), `amount`, `timestamp`
- **Otp**: `email`, `otp`, `action` (`"account_verification"` | `"event_booking"`), `createdAt` (TTL `300s`)

---

## Frontend Routes

- `/` — Home page with hero banner and searchable event catalog
- `/events/:id` — Event details and OTP-verified booking flow
- `/login` — Sign-in and unverified-account OTP verification
- `/register` — User registration and OTP verification
- `/dashboard` — User dashboard for viewing and cancelling bookings
- `/admin` — Admin dashboard for managing events and confirming/rejecting bookings
- `/payment-success` — Booking confirmation page
- `/payment-failed` — Payment failure page
