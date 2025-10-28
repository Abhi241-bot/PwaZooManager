from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum

class ReportStatus(str, Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    URGENT = "urgent"

class RoleBase(BaseModel):
    name: str
    description: Optional[str] = None
    permissions: Optional[Dict[str, Any]] = {}
    hierarchy_level: Optional[int] = 0

class RoleCreate(RoleBase):
    pass

class RoleResponse(RoleBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

class UserBase(BaseModel):
    username: str
    email: EmailStr
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str
    role_id: int

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(UserBase):
    id: int
    role_id: int
    is_active: bool
    created_at: datetime
    role: Optional[RoleResponse] = None
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class ReportBase(BaseModel):
    title: str
    description: Optional[str] = None
    animal_name: Optional[str] = None
    animal_type: Optional[str] = None
    qa_schema: Optional[Dict[str, Any]] = None

class ReportCreate(ReportBase):
    pass

class ReportUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    animal_name: Optional[str] = None
    animal_type: Optional[str] = None
    status: Optional[ReportStatus] = None
    assigned_to_id: Optional[int] = None

class ReportResponse(ReportBase):
    id: int
    audio_url: Optional[str] = None
    image_urls: List[str] = []
    video_urls: List[str] = []
    status: ReportStatus
    creator_id: int
    assigned_to_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    creator: Optional[UserResponse] = None
    
    class Config:
        from_attributes = True

class CommentBase(BaseModel):
    content: str

class CommentCreate(CommentBase):
    report_id: int

class CommentResponse(CommentBase):
    id: int
    report_id: int
    author_id: int
    created_at: datetime
    author: Optional[UserResponse] = None
    
    class Config:
        from_attributes = True

class SOSAlertCreate(BaseModel):
    message: str
    location: Optional[str] = None
    report_id: Optional[int] = None

class SOSAlertResponse(BaseModel):
    id: int
    report_id: Optional[int] = None
    creator_id: int
    message: str
    location: Optional[str] = None
    is_active: bool
    created_at: datetime
    creator: Optional[UserResponse] = None
    
    class Config:
        from_attributes = True

class AudioToSchemaResponse(BaseModel):
    success: bool
    qa_schema: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
