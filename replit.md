# Zoo Management PWA

## Project Overview
A comprehensive Progressive Web App for zoo management with multi-level role-based access control, real-time alerts, and offline capabilities.

## Tech Stack
**Backend:**
- FastAPI (Python)
- PostgreSQL database with SQLAlchemy ORM
- JWT authentication
- WebSocket support (python-socketio)
- File upload handling

**Frontend:**
- React with Vite
- Material-UI (MUI) for components
- Socket.io-client for real-time communication
- PWA features with vite-plugin-pwa
- Workbox for service workers

## Project Structure
```
/backend
  - main.py (FastAPI app with all endpoints)
  - database.py (Database connection)
  - models.py (SQLAlchemy models)
  - schemas.py (Pydantic schemas)
  - auth.py (JWT authentication)
  - utils.py (File upload utilities)
  
/src
  - main.jsx (React entry point)
  - App.jsx (Main app with routing)
  - /context
    - AuthContext.jsx (Authentication state)
    - SocketContext.jsx (WebSocket state)
  - /pages
    - Login.jsx
    - Signup.jsx
    - ZookeeperDashboard.jsx
    - DoctorDashboard.jsx
    - AdminDashboard.jsx
```

## User Roles & Permissions

### Zookeeper (Hierarchy Level 1)
- Create animal reports
- Record/upload Hindi audio for Q&A extraction
- Upload images and videos
- Send SOS emergency alerts
- View own reports

### Doctor (Hierarchy Level 2)
- View assigned and created reports
- Add comments to reports
- Update report status
- Receive real-time SOS alerts
- Access animal images and videos

### Admin (Hierarchy Level 3)
- Full user management (create, activate/deactivate)
- Create custom roles with permissions
- View all reports across the system
- Manage hierarchy and permissions
- Upload custom audio-to-schema model

## Key Features

### Authentication
- JWT-based login/signup
- Role-based access control
- Token stored in localStorage
- Protected routes by role

### Zookeeper Interface
- Audio recording with MediaRecorder API
- Audio file upload support
- Auto-fill form from audio-to-schema model
- Image and video upload (multiple files)
- Emergency SOS button with real-time alerts
- Editable forms before submission

### Doctor Interface
- Real-time SOS notifications via WebSocket
- Report viewing with images/videos
- Comment system for feedback
- Status update capability
- Notification badge system

### Admin Interface
- User management table with activate/deactivate
- Dynamic role creation with custom permissions
- Permission toggles for fine-grained control
- Reports overview across all users
- Hierarchy monitoring

### PWA Features
- Service worker for offline caching
- App manifest for installability
- Background sync capability
- Cache-first strategy for static assets
- Network-first for API calls
- Push notification support

### Real-Time Features
- WebSocket connection for live updates
- SOS alerts broadcast to doctors/admins
- Browser notifications for alerts
- Auto-reconnection on disconnect

## API Endpoints

### Authentication
- POST `/auth/signup` - Create new user
- POST `/auth/login` - Login and get JWT token
- GET `/auth/me` - Get current user info

### Roles
- POST `/roles` - Create new role (Admin only)
- GET `/roles` - Get all roles

### Users
- GET `/users` - Get all users (Admin only)
- PUT `/users/{user_id}` - Update user status/role

### Reports
- POST `/reports` - Create report with media uploads
- GET `/reports` - Get reports (filtered by role)
- GET `/reports/{report_id}` - Get specific report
- PUT `/reports/{report_id}` - Update report status

### Comments
- POST `/comments` - Add comment to report
- GET `/reports/{report_id}/comments` - Get report comments

### SOS Alerts
- POST `/sos` - Create emergency alert
- GET `/sos` - Get active alerts

### Model Upload
- POST `/api/model/upload` - Upload audio-to-schema model (Admin only)
- POST `/api/audio/process` - Process audio to extract Q&A schema

## Environment Variables
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - JWT secret key
- `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` - Database config

## Development Setup
1. Backend runs on port 8000
2. Frontend runs on port 5000 (proxies API calls to backend)
3. WebSocket connects to backend for real-time features

## Database Migrations
The project uses Alembic for database migrations:

### Initial Setup (Already Done)
```bash
cd backend
alembic init alembic
alembic revision --autogenerate -m "Initial migration"
```

### Apply Migrations
```bash
cd backend
alembic upgrade head
```

### Create New Migration (After Model Changes)
```bash
cd backend
alembic revision --autogenerate -m "Description of changes"
alembic upgrade head
```

### Rollback Migration
```bash
cd backend
alembic downgrade -1
```

## Recent Changes
- Initial project setup with FastAPI backend
- Complete database models for users, roles, reports, comments, SOS alerts
- JWT authentication with role-based permissions
- React frontend with Material-UI
- All three role-based dashboards implemented
- WebSocket integration for real-time SOS alerts with dynamic URL resolution
- PWA configuration with offline support and service workers
- File upload system for audio, images, and videos
- Alembic migrations for database schema management
- Fixed API proxy configuration for all endpoints
- Fixed bcrypt compatibility issue (downgraded to 4.0.1)
- WebSocket URL now supports dev and production environments

## User Preferences
- Clean, modern UI with Material-UI
- Mobile-first responsive design
- Real-time notifications
- Offline capability important for field work
