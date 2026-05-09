@echo off
echo Instalando dependencias TutorIA...
pip install fastapi "uvicorn[standard]" python-multipart langchain langchain-community langchain-core langchain-text-splitters langchain-ollama chromadb pymupdf unstructured
echo.
echo Listo! Ahora ejecuta: python backend\agent.py
pause
