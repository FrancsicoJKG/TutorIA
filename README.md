# 🧠 TutorIA — RAG Local + Obsidian + GitHub Pages

Agente RAG 100% local que responde preguntas sobre tus documentos usando **Ollama** (sin pagar APIs).

---

## 📁 Estructura del Proyecto

```
proyecto/
├── backend/
│   ├── agent.py          ← API FastAPI + pipeline RAG
│   └── requirements.txt
├── docs/                 ← GitHub Pages (chat web)
│   ├── assets/
│   ├── data/
│   ├── js/main.js
│   ├── .nojekyll
│   ├── index.html
│   └── styles.css
├── obsidian-vault/       ← Abre esto en Obsidian
│   ├── TutorIA Hub.md
│   ├── Preguntas y Respuestas.md
│   └── Stack Tecnológico.md
└── .gitignore
```

---

## 🚀 Setup en 4 pasos

### 1. Instala Ollama y los modelos
```bash
# Descarga Ollama desde https://ollama.com
ollama pull llama3            # LLM principal
ollama pull nomic-embed-text  # Embeddings
```

### 2. Arranca el backend
```bash
cd backend
pip install -r requirements.txt
python agent.py
# → API en http://localhost:8000
# → Docs interactivas en http://localhost:8000/docs
```

### 3. Abre el vault en Obsidian
- Abre Obsidian → "Abrir carpeta como vault" → selecciona `obsidian-vault/`
- Usa las notas para documentar tus sesiones y explorar el sistema

### 4. Despliega la web en GitHub Pages
1. Sube el repo a GitHub
2. Settings → Pages → Source: rama `main`, carpeta `/docs`
3. Tu chat estará en `https://tu-usuario.github.io/nombre-repo/`
4. En la web, cambia la URL del backend a tu IP local si accedes desde otra máquina

---

## 💬 Uso del chat

1. Ingresa la URL del backend (por defecto `http://localhost:8000`)
2. Haz clic en **"Verificar conexión"**
3. Arrastra o selecciona un **PDF, TXT, MD o .pl**
4. ¡Haz preguntas!

---

## 🔒 Seguridad

- **Cero API keys** en el código — todo corre local con Ollama
- El `.gitignore` excluye `chroma_db/`, `uploads/`, `.env` y cualquier secreto
- El backend solo acepta `.pdf`, `.txt`, `.md` y `.pl`

---

## 🔧 Modelos locales usados

| Componente | Modelo | Comando |
|---|---|---|
| LLM | llama3 | `ollama pull llama3` |
| Embeddings | nomic-embed-text | `ollama pull nomic-embed-text` |

Puedes cambiarlos en `backend/agent.py` líneas `EMBED_MODEL` y `LLM_MODEL`.
