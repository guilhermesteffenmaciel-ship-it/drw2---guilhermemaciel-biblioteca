from database import Base, engine, SessionLocal
from models import Livro
import random, datetime

Base.metadata.create_all(bind=engine)
db = SessionLocal()

TITULOS = [
    "Estruturas de Dados", "Introdução à Programação", "O Senhor dos Anéis",
    "Dom Casmurro", "Memórias Póstumas", "Aprendendo SQL", "Python Fluente",
    "Algoritmos Descomplicados", "A Guerra dos Tronos", "Biografia de Turing",
    "Fundação", "1984", "Clean Code", "O Pequeno Príncipe", "Harry Potter e a Pedra Filosofal",
    "Redes de Computadores", "Banco de Dados Moderno", "Engenharia de Software",
    "Inteligência Artificial", "Sistemas Operacionais"
]
AUTORES = ["Machado de Assis","George Orwell","J. R. R. Tolkien","Robert Martin","Eric Matthes","Ian Sommerville","Andrews","Martin Fowler","Asimov","S. Tanenbaum"]
GENEROS = ["Romance","Fantasia","Ficção","Técnico","Biografia","Didático"]

def main():
    db.query(Livro).delete()
    for i in range(20):
        titulo = TITULOS[i % len(TITULOS)]
        autor = random.choice(AUTORES)
        ano = random.randint(1950, 2024)
        genero = random.choice(GENEROS)
        status = random.choice(["disponivel","disponivel","emprestado"])  # mais chances de disponível
        data_emprestimo = None
        if status == "emprestado":
            data_emprestimo = datetime.datetime.utcnow().isoformat()
        livro = Livro(
            titulo=titulo, autor=autor, ano=ano, genero=genero, isbn=None,
            status=status, data_emprestimo=data_emprestimo
        )
        db.add(livro)
    db.commit()
    print("Seed concluído: 20 livros.")

if __name__ == "__main__":
    main()
