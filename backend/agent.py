"""
TutorIA — Agente RAG Local con Ollama
API nueva de LangChain (LCEL) - compatible con langchain >= 0.2
Ejecutar: python agent.py
Chat web: http://localhost:8000/app
"""

import shutil
from pathlib import Path
from typing import Optional

Path("./uploads").mkdir(exist_ok=True)

CHROMA_DIR    = "./chroma_db"
UPLOADS_DIR   = "./uploads"
EMBED_MODEL   = "nomic-embed-text"
LLM_MODEL     = "llama3"
CHUNK_SIZE    = 512
CHUNK_OVERLAP = 64

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import PyMuPDFLoader, TextLoader
from langchain_community.embeddings import OllamaEmbeddings         # ← actualizado
from langchain_community.vectorstores import Chroma
from langchain_ollama import OllamaLLM as Ollama        # ← actualizado
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnablePassthrough

PROMPT_TEMPLATE = """Eres un tutor academico de Inteligencia Artificial.
Usa UNICAMENTE el siguiente contexto para responder.
Si la respuesta no esta en el contexto, di:
"No tengo esa informacion en los documentos cargados."
Responde en espanol con claridad y precision tecnica.

Contexto:
{context}

Pregunta: {question}

Respuesta:"""

prompt = PromptTemplate.from_template(PROMPT_TEMPLATE)

app = FastAPI(title="TutorIA", version="2.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Sirve el frontend desde la carpeta ../docs relativa al backend
DOCS_DIR = Path(__file__).parent.parent / "docs"
if DOCS_DIR.exists():
    app.mount("/app", StaticFiles(directory=str(DOCS_DIR), html=True), name="static")

vectorstore: Optional[Chroma] = None
embeddings  = OllamaEmbeddings(model=EMBED_MODEL)
llm         = Ollama(model=LLM_MODEL)

def format_docs(docs):
    return "\n\n".join(doc.page_content for doc in docs)

def load_document(path: str):
    ext = Path(path).suffix.lower()
    if ext == ".pdf":
        return PyMuPDFLoader(path).load()
    return TextLoader(path, encoding="utf-8").load()

def ingest(file_path: str) -> int:
    global vectorstore
    docs     = load_document(file_path)
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP
    )
    chunks = splitter.split_documents(docs)
    if vectorstore is None:
        vectorstore = Chroma.from_documents(
            chunks, embeddings, persist_directory=CHROMA_DIR
        )
    else:
        vectorstore.add_documents(chunks)
    vectorstore.persist()
    return len(chunks)

def get_chain():
    if vectorstore is None:
        raise HTTPException(
            status_code=400,
            detail="No hay documentos cargados. Sube un PDF primero."
        )
    retriever = vectorstore.as_retriever(search_kwargs={"k": 10})
    chain = (
        {"context": retriever | format_docs, "question": RunnablePassthrough()}
        | prompt
        | llm
        | StrOutputParser()
    )
    return retriever, chain

@app.get("/")
def root():
    return {"status": "TutorIA corriendo", "chat_web": "http://localhost:8000/app"}

@app.get("/status")
def status():
    loaded = vectorstore is not None
    count  = vectorstore._collection.count() if loaded else 0
    return {"documentos_cargados": loaded, "chunks_en_db": count}

@app.post("/upload")
async def upload(file: UploadFile = File(...)):
    allowed = {".pdf", ".txt", ".md", ".pl"}
    ext = Path(file.filename).suffix.lower()
    if ext not in allowed:
        raise HTTPException(status_code=400, detail=f"Tipo no soportado: {ext}")
    dest = Path(UPLOADS_DIR) / file.filename
    dest.write_bytes(await file.read())
    try:
        n = ingest(str(dest))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    return {"message": f"'{file.filename}' ingerido.", "chunks": n}

class Query(BaseModel):
    pregunta: str

@app.post("/ask")
def ask(body: Query):
    retriever, chain = get_chain()
    respuesta = chain.invoke(body.pregunta)
    source_docs = retriever.invoke(body.pregunta)
    sources = [
        {
            "archivo"  : doc.metadata.get("source", "—"),
            "pagina"   : doc.metadata.get("page", "—"),
            "fragmento": doc.page_content[:200] + "..."
        }
        for doc in source_docs
    ]
    return {"respuesta": respuesta, "fuentes": sources}

@app.delete("/reset")
def reset():
    global vectorstore
    if Path(CHROMA_DIR).exists():
        shutil.rmtree(CHROMA_DIR)
    vectorstore = None
    return {"message": "Vectorstore reiniciado."}

if __name__ == "__main__":
    import uvicorn
    print("\nTutorIA iniciando...")
    print("Chat web: http://localhost:8000/app\n")
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=False)
