# Arogya Tamil Nadu

Arogya Tamil Nadu is a full-stack healthcare platform for patients, doctors, hospitals, and government administrators.

## Architecture

- `backend/`: Flask app factory, SQLAlchemy models, JWT authentication, role-aware REST API modules, demo seeding, and pytest coverage.
- `frontend/`: React + Vite + TypeScript app with Tailwind CSS and Shadcn-style reusable UI components.
- `SQLite`: default database for local development. Set `DATABASE_URL=postgresql://...` to move to PostgreSQL.

## Backend Setup

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
flask --app wsgi init-db
flask --app wsgi seed-demo
flask --app wsgi run --host 0.0.0.0 --port 5000
```

Seed credentials:

- Patient: `patient@example.com` / `Patient@12345`
- Doctor: `dr.meena@arogya.tn.gov.in` / `Doctor@12345`
- Hospital: `madurai.general@arogya.tn.gov.in` / `Hospital@12345`
- Admin: `admin@arogya.tn.gov.in` / `Admin@12345`

## Frontend Setup

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173`.

## API Modules

- Auth: register, login, refresh, current user, profile update
- Patients, doctors, hospitals
- Appointments
- Medical records, prescriptions, lab reports
- Pharmacy items and orders
- Emergency requests
- Government health schemes and enrollments
- AI health assistant history and triage
- Health tracker metrics
- Notifications
- Role-scoped analytics
- Admin user management

## Testing

```bash
cd backend
pytest

cd ../frontend
npm test
npm run build
```

## Production Notes

- Replace all secrets in `.env`.
- Use HTTPS and a managed PostgreSQL database for production.
- Restrict `CORS_ORIGINS` to deployed frontend origins.
- Keep `ADMIN_BOOTSTRAP_TOKEN` private. The first admin can bootstrap the platform; later admin registration requires the token.
- Run migrations with Flask-Migrate before deploying schema changes.
