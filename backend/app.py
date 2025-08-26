from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel, Field, field_validator
from database import Base, engine, get_db
from models import Livro
import datetime

Base.metadata.create_all(bind=engine)

app = FastAPI(title="API Biblioteca Escolar", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class LivroIn(BaseModel):
    titulo: str = Field(..., min_length=3, max_length=90)
    autor: str
    ano: int = Field(..., ge=1900, le=datetime.datetime.utcnow().year)
    genero: Optional[str] = None
    isbn: Optional[str] = None
    status: str = Field(default="disponivel")

    @field_validator("status")
    @classmethod
    def status_valid(cls, v):
        if v not in {"disponivel", "emprestado"}:
            raise ValueError("status deve ser 'disponivel' ou 'emprestado'")
        return v

class LivroOut(BaseModel):
    id: int
    titulo: str
    autor: str
    ano: int
    genero: Optional[str]
    isbn: Optional[str]
    status: str
    data_emprestimo: Optional[str]
    class Config:
        from_attributes = True

@app.get("/health")
def health(): return {"ok": True}

@app.get("/livros", response_model=List[LivroOut])
def list_livros(
    search: Optional[str] = None,
    genero: Optional[str] = None,
    ano: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Livro)
    if search:
        like = f"%{search.lower()}%"
        query = query.filter((Livro.titulo.ilike(like)) | (Livro.autor.ilike(like)))
    if genero:
        query = query.filter(Livro.genero == genero)
    if ano:
        query = query.filter(Livro.ano == ano)
    if status:
        query = query.filter(Livro.status == status)
    return query.all()

@app.post("/livros", response_model=LivroOut, status_code=201)
def create_livro(payload: LivroIn, db: Session = Depends(get_db)):
    # regra: impedir título duplicado no back no mesmo ano e autor (exemplo de validação extra)
    exists = db.query(Livro).filter(
        Livro.titulo == payload.titulo, Livro.autor == payload.autor, Livro.ano == payload.ano
    ).first()
    if exists:
        raise HTTPException(status_code=422, detail="Livro já existente com mesmo título/autor/ano.")
    if payload.status == "emprestado":
        # se já nasce emprestado, seta data_emprestimo
        emprestimo = datetime.datetime.utcnow().isoformat()
    else:
        emprestimo = None
    obj = Livro(
        titulo=payload.titulo, autor=payload.autor, ano=payload.ano, genero=payload.genero,
        isbn=payload.isbn, status=payload.status, data_emprestimo=emprestimo
    )
    db.add(obj); db.commit(); db.refresh(obj)
    return obj

@app.put("/livros/{id}", response_model=LivroOut)
def update_livro(id: int, payload: LivroIn, db: Session = Depends(get_db)):
    obj = db.get(Livro, id)
    if not obj: raise HTTPException(404, "Livro não encontrado")
    # validações simples
    obj.titulo = payload.titulo
    obj.autor = payload.autor
    obj.ano = payload.ano
    obj.genero = payload.genero
    obj.isbn = payload.isbn
    # manter regra de status + data
    if obj.status != payload.status:
        if payload.status == "emprestado":
            if obj.status == "emprestado":
                raise HTTPException(400, "Livro já está emprestado")
            obj.status = "emprestado"
            obj.data_emprestimo = datetime.datetime.utcnow().isoformat()
        else:
            obj.status = "disponivel"
            obj.data_emprestimo = None
    db.commit(); db.refresh(obj)
    return obj

@app.delete("/livros/{id}", status_code=204)
def delete_livro(id: int, db: Session = Depends(get_db)):
    obj = db.get(Livro, id)
    if not obj: raise HTTPException(404, "Livro não encontrado")
    db.delete(obj); db.commit()
    return

@app.post("/livros/{id}/emprestar", response_model=LivroOut)
def emprestar(id: int, db: Session = Depends(get_db)):
    obj = db.get(Livro, id)
    if not obj: raise HTTPException(404, "Livro não encontrado")
    if obj.status == "emprestado":
        raise HTTPException(400, "Não é possível emprestar: já está emprestado.")
    obj.status = "emprestado"
    obj.data_emprestimo = datetime.datetime.utcnow().isoformat()
    db.commit(); db.refresh(obj)
    return obj

@app.post("/livros/{id}/devolver", response_model=LivroOut)
def devolver(id: int, db: Session = Depends(get_db)):
    obj = db.get(Livro, id)
    if not obj: raise HTTPException(404, "Livro não encontrado")
    if obj.status != "emprestado":
        raise HTTPException(400, "Não é possível devolver: não está emprestado.")
    obj.status = "disponivel"
    obj.data_emprestimo = None
    db.commit(); db.refresh(obj)
    return obj
