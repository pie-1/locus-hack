from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import health, transcribe, extract, classify, triage, pdf, improve
from app.config import config

app = FastAPI(title="Hello Police ML Service (self)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(transcribe.router)
app.include_router(extract.router)
app.include_router(classify.router)
app.include_router(triage.router)
app.include_router(pdf.router)
app.include_router(improve.router)

@app.get("/")
def root():
    return {
        "service": "Hello Police ML",
        "endpoints": ["/health", "/transcribe", "/extract", "/classify", "/triage", "/extract-pdf", "/improve"],
    }

@app.on_event("startup")
def startup():
    config.ensure_dirs()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=config.PORT, reload=True)