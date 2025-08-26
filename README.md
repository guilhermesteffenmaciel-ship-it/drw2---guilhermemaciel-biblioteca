# Biblioteca Escolar — Mini Sistema (DW2)

Projeto base para o trabalho **Biblioteca** (Catálogo e Empréstimos).

## Como rodar

### Backend (FastAPI + SQLite)
```bash
cd backend
python -m venv .venv && . .venv/Scripts/activate  # Windows PowerShell
pip install -r requirements.txt
python seed.py  # cria e popula app.db com ~20 registros
uvicorn app:app --reload
```

### Frontend (HTML/CSS/JS)
Basta abrir `frontend/index.html` no navegador (ou usar uma extensão de servidor local).

Por padrão, o frontend chama `http://127.0.0.1:8000`.

## Peculiaridades implementadas (mínimo 3)
- Acessibilidade: aria-label, aria-live, foco gerenciado, atalhos de teclado (Alt+N).
- Ordenação persistida (localStorage) + tema claro/escuro com persistência.
- Paginação no front (10 por página) e export CSV/JSON da lista filtrada.
- Validações front e back (ano, título/autor/ano duplicado, status).

## Estrutura
- `/frontend` — UI com filtros, grid, modais, export, paginação.
- `/backend` — API REST com CRUD e endpoints de empréstimo/devolução.
