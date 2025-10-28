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

## Audio Model Integration

### Current Implementation
The `/api/audio/process` endpoint currently returns mock data. To integrate your custom Hindi audio-to-schema model:

### Step-by-Step Integration

1. **Upload Your Model (via Admin Dashboard)**
   - Login as admin (username: `admin`, password: `admin123`)
   - Navigate to Admin Dashboard
   - Use the model upload feature to upload your trained model file
   - The model is stored in `backend/uploads/models/`

2. **Update the Audio Processing Endpoint**
   - Edit `backend/main.py`, find the `/api/audio/process` endpoint (around line 301)
   - Replace the mock `qa_schema` with your model's inference code:

```python
@app.post("/api/audio/process", response_model=AudioToSchemaResponse)
async def process_audio(
    audio: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Save the audio file
    file_path = await save_upload_file(audio, "audio")
    
    # TODO: Replace this with your model inference
    # Example:
    # from your_model import load_model, process_audio_file
    # model = load_model("backend/uploads/models/your_model.pkl")
    # qa_schema = model.predict(file_path)
    
    # Current mock implementation:
    qa_schema = {
        "animal_name": "Sample Animal",
        "animal_type": "Mammal",
        "symptoms": "Sample symptoms from audio",
        "behavior": "Normal behavior observed",
        "notes": "Additional notes from audio transcription"
    }
    
    return {
        "success": True,
        "qa_schema": qa_schema,
        "error": None
    }
```

3. **Expected Output Format**
Your model should return a dictionary with these fields (all strings):
- `animal_name`: Name or ID of the animal
- `animal_type`: Species or type
- `symptoms`: Extracted symptoms from audio
- `behavior`: Behavioral observations
- `notes`: Any additional notes

4. **Error Handling**
If model processing fails, return:
```python
return {
    "success": False,
    "qa_schema": None,
    "error": "Error message describing what went wrong"
}
```

5. **Install Model Dependencies**
If your model requires additional packages (e.g., torch, transformers), install them:
```bash
uv add your-package-name
```

## Default Login Credentials
- **Admin**: username: `admin`, password: `admin123`
- **Note**: Create additional users via signup or admin dashboard

## User Preferences
- Clean, modern UI with Material-UI
- Mobile-first responsive design
- Real-time notifications
- Offline capability important for field work

## Project Completion Status
✅ Complete PWA implementation with:
- Multi-role authentication and authorization
- All three dashboards (Zookeeper, Doctor, Admin)
- Real-time WebSocket notifications for SOS alerts
- File upload system for audio, images, videos
- Audio processing endpoint (ready for model integration)
- Role and user management
- Database migrations
- PWA features (offline mode, installable, background sync)
- Both frontend and backend workflows running successfully
