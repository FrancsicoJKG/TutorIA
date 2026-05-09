---
tags: [tutoria, rag, ia, mvp]
fecha: 2026-05-08
estado: activo
---

# 🧠 TutorIA — Hub Principal

> Agente RAG local que responde preguntas desde tus documentos de IA usando Ollama (sin APIs de pago).

---

## ⚡ Inicio Rápido

```bash
# 1. Instala dependencias
pip install langchain langchain-community chromadb pymupdf fastapi uvicorn python-multipart

# 2. Asegúrate de tener Ollama corriendo con los modelos
ollama serve
ollama pull llama3
ollama pull nomic-embed-text

# 3. Arranca el agente
cd backend
python agent.py
# → API disponible en http://localhost:8000
```

---

## 📤 Subir un documento

```bash
curl -X POST http://localhost:8000/upload \
  -F "file=@mi_guia_de_ia.pdf"
```

O usa el **chat web** en GitHub Pages que se conecta a tu backend local.

---

## 💬 Hacer una pregunta

```bash
curl -X POST http://localhost:8000/ask \
  -H "Content-Type: application/json" \
  -d '{"pregunta": "¿Qué es la heurística admisible?"}'
```

---

## 🏗️ Arquitectura del Sistema

```
PDF / TXT / MD
      ↓
  PyMuPDF / TextLoader
      ↓
  Chunking (512 tokens, overlap 64)
      ↓
  nomic-embed-text (Ollama local)
      ↓
  ChromaDB (local, ./chroma_db/)
      ↓ (top-5 fragmentos relevantes)
  llama3 (Ollama local)
      ↓
  Respuesta + Fuentes citadas
```

---

## 📁 Documentos Cargados

> Agrega notas aquí cada vez que ingieras un documento nuevo.

| Documento | Fecha | Chunks | Estado |
|---|---|---|---|
| — | — | — | — |

---

## 🔗 Links Relacionados

- [[Stack Tecnológico]]
- [[Ciclo SDD]]
- [[Principios SOLID]]
- [[Preguntas y Respuestas]]

---

## 📊 Estado del Agente

Verifica en: `http://localhost:8000/status`

```json
{
  "documentos_cargados": true,
  "chunks_en_db": 142
}
```
