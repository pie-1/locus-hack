from fastapi import APIRouter
from pydantic import BaseModel
from app.services.llm import improve_text

router = APIRouter()

class ImproveReq(BaseModel):
    text: str

@router.post("/improve")
async def improve(req: ImproveReq):
    return await improve_text(req.text)