import os
import aiofiles
from typing import Optional
from fastapi import UploadFile
import uuid

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(f"{UPLOAD_DIR}/audio", exist_ok=True)
os.makedirs(f"{UPLOAD_DIR}/images", exist_ok=True)
os.makedirs(f"{UPLOAD_DIR}/videos", exist_ok=True)
os.makedirs(f"{UPLOAD_DIR}/models", exist_ok=True)

async def save_upload_file(upload_file: UploadFile, file_type: str = "images") -> str:
    file_extension = upload_file.filename.split(".")[-1] if "." in upload_file.filename else "bin"
    unique_filename = f"{uuid.uuid4()}.{file_extension}"
    file_path = f"{UPLOAD_DIR}/{file_type}/{unique_filename}"
    
    async with aiofiles.open(file_path, 'wb') as out_file:
        content = await upload_file.read()
        await out_file.write(content)
    
    return file_path

def get_file_url(file_path: str, request) -> str:
    base_url = str(request.base_url).rstrip('/')
    return f"{base_url}/{file_path}"
