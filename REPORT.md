# REPORT.md — Biblioteca Escolar

**Autor:** Guilherme Steffen Maciel  
**Data:** 2025-08-26

## Arquitetura
Fluxo: `Front (fetch) → FastAPI (validações) → SQLAlchemy/SQLite → Resposta JSON`.

- Entidade: Livro(id, titulo, autor, ano, genero, isbn?, status, data_emprestimo?).

## Tecnologias e versões
- Python 3.10+
- FastAPI, Uvicorn, SQLAlchemy, Pydantic v2
- HTML5, CSS3 (Grid/Flex), JavaScript ES6+

## Prompts usados com IA (exemplos, preencha com o que você realmente usou)
1. "Gere um CRUD FastAPI para entidade Livro com validações e endpoints de empréstimo."
2. "Crie um layout acessível com tema claro/escuro e atalhos de teclado Alt+N."
3. "Implemente export CSV/JSON no front."

(Adapte/complete com suas conversas reais e edições.)

## Peculiaridades implementadas
- Acessibilidade real (aria, foco, atalhos).
- Ordenação persistida (localStorage).
- Paginação e export CSV/JSON.
- Tratamento de erros com toasts + HTTP codes.

## Validações
- Front: required, min/max, ano 1900–atual, prevenção de título duplicado antes de enviar.
- Back: schema Pydantic, status permitido, duplicidade título/autor/ano, regras de empréstimo.

## Acessibilidade
- aria-label nos inputs/botões, aria-live para feedback, tabindex/foco em modais.
- Contraste ≥ 4.5:1 conforme paleta do enunciado.

## Como rodar
Ver README.md (passo a passo).

## Limitações e melhorias futuras
- Autenticação/admin.
- Upload de capas.
- Paginação server-side.
