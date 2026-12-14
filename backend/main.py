
# main.py - Ask My Notes Backend

import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from groq import Groq

from ingest import collection, add_pdf
from agent_langchain import ask_agent


# ==========================================
# 1. ENVIRONMENT CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env", override=True)

api_key = os.getenv("GROQ_API_KEY")

if not api_key:
    raise RuntimeError(
        "GROQ_API_KEY is missing. Check backend/.env"
    )


# ==========================================
# 2. INITIALIZE GROQ
# ==========================================

ai = Groq(api_key=api_key)


# ==========================================
# 3. CREATE FASTAPI APP
# ==========================================

app = FastAPI(
    title="Ask My Notes API",
    description="AI-powered PDF Study Assistant",
    version="1.0.0"
)


# ==========================================
# 4. CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# 5. GEMINI LIVE VOICE ROUTER
# ==========================================

from voice import router as voice_router

app.include_router(voice_router)


# ==========================================
# 6. REQUEST MODEL
# ==========================================

class Question(BaseModel):
    question: str


# ==========================================
# 7. HOME ROUTE
# ==========================================

@app.get("/")
def home():

    return {
        "status": "Ask My Notes API is running",
        "database_pieces": collection.count()
    }


# ==========================================
# 8. PDF UPLOAD ROUTE
# ==========================================

@app.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):

    try:

        if not file.filename:
            raise HTTPException(
                status_code=400,
                detail="Please select a PDF file."
            )

        if not file.filename.lower().endswith(".pdf"):
            raise HTTPException(
                status_code=400,
                detail="Only PDF files are allowed."
            )

        content = await file.read()

        if not content:
            raise HTTPException(
                status_code=400,
                detail="Uploaded PDF is empty."
            )

        if not content.startswith(b"%PDF-"):
            raise HTTPException(
                status_code=400,
                detail="Invalid PDF file."
            )

        docs_folder = BASE_DIR / "docs"
        docs_folder.mkdir(parents=True, exist_ok=True)

        filename = Path(file.filename).name
        file_path = docs_folder / filename

        with open(file_path, "wb") as f:
            f.write(content)

        # Add PDF content to ChromaDB
        added = add_pdf(str(file_path))

        return {
            "message": "PDF uploaded successfully!",
            "filename": filename,
            "pieces_added": added,
            "total_pieces": collection.count()
        }

    except HTTPException:
        raise

    except Exception as e:

        print("PDF Upload Error:", str(e))

        raise HTTPException(
            status_code=500,
            detail=f"PDF processing failed: {str(e)}"
        )

    finally:
        await file.close()


# ==========================================
# 9. ASK MY NOTES - RAG
# ==========================================

@app.post("/ask")
def ask(q: Question):

    question = q.question.strip()

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Please enter a question."
        )

    try:

        total = collection.count()

        if total == 0:
            raise HTTPException(
                status_code=400,
                detail="No PDFs uploaded. Please upload a PDF first."
            )

        # Search relevant PDF content
        results = collection.query(
            query_texts=[question],
            n_results=min(4, total)
        )

        pieces = results["documents"][0]
        sources = results["metadatas"][0]

        if not pieces:
            raise HTTPException(
                status_code=404,
                detail="No relevant notes found."
            )

        # Build notes context
        notes = "\n\n".join(pieces)

        prompt = f"""
You are Ask My Notes, an AI study assistant.

Answer using ONLY the information in the provided notes.

If the answer is unavailable, say:
"Not found in your notes."

Give simple, clear and understandable explanations.

NOTES:
{notes}

QUESTION:
{question}

ANSWER:
"""

        # Generate response using Groq
        reply = ai.chat.completions.create(
            model="openai/gpt-oss-120b",
            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.2
        )

        answer = reply.choices[0].message.content

        return {
            "answer": answer,
            "sources": [
                info for info in sources if info is not None
            ]
        }

    except HTTPException:
        raise

    except Exception as e:

        print("Ask Error:", str(e))

        raise HTTPException(
            status_code=500,
            detail=f"Unable to generate answer: {str(e)}"
        )


# ==========================================
# 10. AI AGENT ROUTE
# ==========================================

@app.post("/agent")
def agent(q: Question):

    question = q.question.strip()

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Please enter a question."
        )

    try:

        answer, steps = ask_agent(question)

        return {
            "answer": answer,
            "steps": steps
        }

    except Exception as e:

        print("Agent Error:", str(e))

        raise HTTPException(
            status_code=500,
            detail=f"Agent failed: {str(e)}"
        )


# ==========================================
# 11. HEALTH CHECK
# ==========================================

@app.get("/health")
def health():

    return {
        "status": "healthy",
        "groq_configured": True,
        "database_pieces": collection.count(),
        "agent_enabled": True,
        "voice_enabled": True
    }
