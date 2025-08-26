from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.sql import func
from sqlalchemy.orm import Mapped, mapped_column
from database import Base

class Livro(Base):
    __tablename__ = "livros"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    titulo: Mapped[str] = mapped_column(String(90), index=True)
    autor: Mapped[str] = mapped_column(String(120))
    ano: Mapped[int] = mapped_column(Integer, index=True)
    genero: Mapped[str | None] = mapped_column(String(40), nullable=True)
    isbn: Mapped[str | None] = mapped_column(String(40), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="disponivel", index=True)
    data_emprestimo: Mapped[str | None] = mapped_column(String(40), nullable=True)  # ISO string UTC
