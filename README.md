# MediCare+ — Clinic Appointment Booking System

Full-stack **MERN** clinic appointment booking application with role-based portals for **Patients**, **Doctors**, and **Admins**.

## Live Deployment & Stack

- **Frontend (Vercel):** `[https://clinic-appointment-booking-system-swart.vercel.app](https://clinic-appointment-booking-system-swart.vercel.app)` (React + Vite)
- **Backend (Render):** `[https://medicare-backend-o7dy.onrender.com](https://medicare-backend-o7dy.onrender.com)` (Node.js + Express, health check: `/api/health`)
- **Database:** MongoDB Atlas (`cluster0.olravgm.mongodb.net/clinic`)

## Recent UI & Layout Updates

- Added a dedicated vertical sidebar layout for logged-in patients (`frontend/src/patient/PatientLayout.jsx`) with **MediCare+**, **Appointments**, **Find Doctors**, patient profile card, and **Logout**.
- Routed `/patient/appointments`, `/patient/doctors`, and `/patient/doctors/:id/reviews` inside `PatientLayout` (with `/doctors` redirecting logged-in patients to `/patient/doctors`).
- Removed the footer from `frontend/src/website/SiteLayout.jsx` and tightened spacing/sidebar rules in `frontend/src/styles/app.css`.

## Project Structure

```text
├── backend/
│   ├── routes/
│   ├── server.js
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── admin/
    │   ├── auth/
    │   ├── doctor/
    │   ├── patient/
    │   │   ├── pages/
    │   │   └── PatientLayout.jsx
    │   ├── services/
    │   ├── shared/
    │   ├── styles/app.css
    │   └── website/SiteLayout.jsx
    └── vite.config.js

```

## Environment Variables

### Backend (`backend/.env`)

```
env MONGO_URI=mongodb+srv://<user>:<password>@cluster0.olravgm.mongodb.net/clinic?retryWrites=true&w=majority&appName=Cluster0 JWT_SECRET=your_jwt_secret CLIENT_URL=[https://clinic-appointment-booking-system-swart.vercel.app](https://clinic-appointment-booking-system-swart.vercel.app) ADMIN_EMAIL=[admin@medicare.com](mailto:admin@medicare.com) ADMIN_PASSWORD=change_me

```

### Frontend (Vercel → Config / `.env`)

```
env VITE_API_URL=[https://medicare-backend-o7dy.onrender.com](https://medicare-backend-o7dy.onrender.com)

```

## Local Setup

```bash 
# Backend 
npm install 
npm start

# Frontend
npm install 
npm run dev

```

## Demo Credentials

- **Admin:** `[admin@medicare.com](mailto:admin@medicare.com)` / `admin123`
- **Patient (local/demo):** `[patient@medicare.in](mailto:patient@medicare.in)` / `patient123`
