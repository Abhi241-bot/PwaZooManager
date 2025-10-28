from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File, Request, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from typing import List, Optional
import socketio
import os

from database import engine, get_db, Base
from models import User, Role, Report, Comment, SOSAlert, ModelFile, ReportStatus as DBReportStatus
from schemas import (
    UserCreate, UserLogin, UserResponse, Token,
    RoleCreate, RoleResponse,
    ReportCreate, ReportResponse, ReportUpdate,
    CommentCreate, CommentResponse,
    SOSAlertCreate, SOSAlertResponse,
    AudioToSchemaResponse, ReportStatus
)
from auth import (
    get_password_hash, verify_password, create_access_token,
    get_current_user
)
from utils import save_upload_file, get_file_url

app = FastAPI(title="Zoo Management API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

sio = socketio.AsyncServer(
    async_mode='asgi',
    cors_allowed_origins='*'
)
socket_app = socketio.ASGIApp(sio, app)

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

active_connections = {}

@sio.event
async def connect(sid, environ):
    print(f"Client connected: {sid}")
    active_connections[sid] = {"user_id": None}

@sio.event
async def disconnect(sid):
    print(f"Client disconnected: {sid}")
    if sid in active_connections:
        del active_connections[sid]

@sio.event
async def authenticate(sid, data):
    active_connections[sid]["user_id"] = data.get("user_id")
    print(f"User {data.get('user_id')} authenticated on socket {sid}")

@app.on_event("startup")
async def startup_event():
    db = next(get_db())
    
    admin_role = db.query(Role).filter(Role.name == "Admin").first()
    if not admin_role:
        admin_role = Role(
            name="Admin",
            description="Administrator with full access",
            permissions={
                "manage_users": True,
                "manage_roles": True,
                "view_all_reports": True,
                "manage_reports": True,
                "delete_reports": True
            },
            hierarchy_level=3
        )
        db.add(admin_role)
        db.commit()
        db.refresh(admin_role)
    
    doctor_role = db.query(Role).filter(Role.name == "Doctor").first()
    if not doctor_role:
        doctor_role = Role(
            name="Doctor",
            description="Veterinary doctor",
            permissions={
                "view_reports": True,
                "add_comments": True,
                "update_report_status": True,
                "view_sos_alerts": True
            },
            hierarchy_level=2
        )
        db.add(doctor_role)
        db.commit()
    
    zookeeper_role = db.query(Role).filter(Role.name == "Zookeeper").first()
    if not zookeeper_role:
        zookeeper_role = Role(
            name="Zookeeper",
            description="Zoo keeper managing animals",
            permissions={
                "create_reports": True,
                "upload_media": True,
                "send_sos": True,
                "view_own_reports": True
            },
            hierarchy_level=1
        )
        db.add(zookeeper_role)
        db.commit()
    
    admin_user = db.query(User).filter(User.username == "admin").first()
    if not admin_user:
        admin_user = User(
            username="admin",
            email="admin@zoo.com",
            hashed_password=get_password_hash("admin123"),
            full_name="Admin User",
            role_id=admin_role.id
        )
        db.add(admin_user)
        db.commit()
    
    db.close()

@app.post("/auth/signup", response_model=UserResponse)
def signup(user: UserCreate, db: Session = Depends(get_db)):
    existing_user = db.query(User).filter(
        (User.username == user.username) | (User.email == user.email)
    ).first()
    
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email already registered"
        )
    
    role = db.query(Role).filter(Role.id == user.role_id).first()
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    
    db_user = User(
        username=user.username,
        email=user.email,
        hashed_password=get_password_hash(user.password),
        full_name=user.full_name,
        role_id=user.role_id
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    return db_user

@app.post("/auth/login", response_model=Token)
def login(user: UserLogin, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.username == user.username).first()
    
    if not db_user or not verify_password(user.password, str(db_user.hashed_password)):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
    
    if not bool(db_user.is_active):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive"
        )
    
    access_token = create_access_token(data={"sub": db_user.id})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": db_user
    }

@app.get("/auth/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@app.post("/roles", response_model=RoleResponse)
def create_role(
    role: RoleCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.role.permissions.get("manage_roles", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission denied"
        )
    
    existing_role = db.query(Role).filter(Role.name == role.name).first()
    if existing_role:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Role already exists"
        )
    
    db_role = Role(**role.dict())
    db.add(db_role)
    db.commit()
    db.refresh(db_role)
    
    return db_role

@app.get("/roles", response_model=List[RoleResponse])
def get_roles(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    roles = db.query(Role).all()
    return roles

@app.get("/users", response_model=List[UserResponse])
def get_users(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.role.permissions.get("manage_users", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission denied"
        )
    
    users = db.query(User).all()
    return users

@app.put("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    role_id: Optional[int] = None,
    is_active: Optional[bool] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.role.permissions.get("manage_users", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission denied"
        )
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    if role_id is not None:
        setattr(user, 'role_id', role_id)
    if is_active is not None:
        setattr(user, 'is_active', is_active)
    
    db.commit()
    db.refresh(user)
    
    return user

@app.post("/api/model/upload")
async def upload_model(
    file: UploadFile = File(...),
    version: str = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.role.permissions.get("manage_users", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can upload models"
        )
    
    file_path = await save_upload_file(file, "models")
    
    db.query(ModelFile).update({"is_active": False})
    
    model_file = ModelFile(
        filename=file.filename,
        file_path=file_path,
        version=version,
        is_active=True,
        uploaded_by_id=current_user.id
    )
    db.add(model_file)
    db.commit()
    
    return {
        "message": "Model uploaded successfully",
        "file_path": file_path,
        "version": version
    }

@app.post("/api/audio/process", response_model=AudioToSchemaResponse)
async def process_audio(
    audio: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    file_path = await save_upload_file(audio, "audio")
    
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

@app.post("/reports", response_model=ReportResponse)
async def create_report(
    request: Request,
    title: str = Form(...),
    description: str = Form(None),
    animal_name: str = Form(None),
    animal_type: str = Form(None),
    qa_schema: str = Form(None),
    images: List[UploadFile] = File(None),
    videos: List[UploadFile] = File(None),
    audio: UploadFile = File(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.role.permissions.get("create_reports", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission denied"
        )
    
    image_urls = []
    if images:
        for image in images:
            if image.filename:
                file_path = await save_upload_file(image, "images")
                image_urls.append(get_file_url(file_path, request))
    
    video_urls = []
    if videos:
        for video in videos:
            if video.filename:
                file_path = await save_upload_file(video, "videos")
                video_urls.append(get_file_url(file_path, request))
    
    audio_url = None
    if audio and audio.filename:
        audio_path = await save_upload_file(audio, "audio")
        audio_url = get_file_url(audio_path, request)
    
    import json
    qa_data = json.loads(qa_schema) if qa_schema else None
    
    report = Report(
        title=title,
        description=description,
        animal_name=animal_name,
        animal_type=animal_type,
        qa_schema=qa_data,
        audio_url=audio_url,
        image_urls=image_urls,
        video_urls=video_urls,
        creator_id=current_user.id,
        status=DBReportStatus.PENDING
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    
    return report

@app.get("/reports", response_model=List[ReportResponse])
def get_reports(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role.permissions.get("view_all_reports", False):
        reports = db.query(Report).all()
    elif current_user.role.permissions.get("view_reports", False):
        reports = db.query(Report).filter(
            (Report.assigned_to_id == current_user.id) | 
            (Report.creator_id == current_user.id)
        ).all()
    elif current_user.role.permissions.get("view_own_reports", False):
        reports = db.query(Report).filter(Report.creator_id == current_user.id).all()
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission denied"
        )
    
    return reports

@app.get("/reports/{report_id}", response_model=ReportResponse)
def get_report(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    report = db.query(Report).filter(Report.id == report_id).first()
    
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found"
        )
    
    can_view = (current_user.role.permissions.get("view_all_reports", False) or
                report.creator_id == current_user.id or
                report.assigned_to_id == current_user.id)
    if not can_view:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission denied"
        )
    
    return report

@app.put("/reports/{report_id}", response_model=ReportResponse)
def update_report(
    report_id: int,
    report_update: ReportUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    report = db.query(Report).filter(Report.id == report_id).first()
    
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found"
        )
    
    if not (current_user.role.permissions.get("update_report_status", False) or
            current_user.role.permissions.get("manage_reports", False)):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission denied"
        )
    
    update_data = report_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        if key == "status" and isinstance(value, ReportStatus):
            setattr(report, key, DBReportStatus[value.value.upper()])
        else:
            setattr(report, key, value)
    
    db.commit()
    db.refresh(report)
    
    return report

@app.post("/comments", response_model=CommentResponse)
def create_comment(
    comment: CommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.role.permissions.get("add_comments", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission denied"
        )
    
    report = db.query(Report).filter(Report.id == comment.report_id).first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found"
        )
    
    db_comment = Comment(
        report_id=comment.report_id,
        author_id=current_user.id,
        content=comment.content
    )
    db.add(db_comment)
    db.commit()
    db.refresh(db_comment)
    
    return db_comment

@app.get("/reports/{report_id}/comments", response_model=List[CommentResponse])
def get_comments(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found"
        )
    
    comments = db.query(Comment).filter(Comment.report_id == report_id).all()
    return comments

@app.post("/sos", response_model=SOSAlertResponse)
async def create_sos_alert(
    alert: SOSAlertCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.role.permissions.get("send_sos", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission denied"
        )
    
    sos_alert = SOSAlert(
        report_id=alert.report_id,
        creator_id=current_user.id,
        message=alert.message,
        location=alert.location
    )
    db.add(sos_alert)
    db.commit()
    db.refresh(sos_alert)
    
    doctors_and_admins = db.query(User).join(Role).filter(
        Role.hierarchy_level >= 2
    ).all()
    
    for sid, conn_data in active_connections.items():
        user_id = conn_data.get("user_id")
        if user_id in [u.id for u in doctors_and_admins]:
            await sio.emit('sos_alert', {
                'id': sos_alert.id,
                'message': sos_alert.message,
                'location': sos_alert.location,
                'creator': current_user.username,
                'created_at': str(sos_alert.created_at)
            }, room=sid)
    
    return sos_alert

@app.get("/sos", response_model=List[SOSAlertResponse])
def get_sos_alerts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.role.permissions.get("view_sos_alerts", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission denied"
        )
    
    alerts = db.query(SOSAlert).filter(SOSAlert.is_active == True).all()
    return alerts

@app.get("/")
def read_root():
    return {"message": "Zoo Management API is running"}
