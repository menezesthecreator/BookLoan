# BookLoan

Sistema web de gerenciamento de empréstimos de livros, desenvolvido para o Projeto Final da disciplina de Redes de Computadores e Cloud Computing (FICR).

**Equipe:** Heloisa Vitória Menezes de Araújo, Gabriel Vilela e Marcelo Henrique. 
**Desenvolvimento:** Aplicação web (Parte 2).

## Sobre o projeto

O BookLoan é uma biblioteca virtual onde leitores podem consultar livros e solicitar empréstimos por 14 dias. Bibliotecários podem gerenciar o acervo, os empréstimos e os usuários.

## Tecnologias

- React + Vite
- Supabase (PostgreSQL, autenticação e RLS)
- supabase-js
- Vercel

## Funcionalidades

**Leitor**
- Consultar o acervo e os detalhes dos livros.
- Solicitar empréstimos.
- Acompanhar seus empréstimos.

**Bibliotecário**
- Cadastrar, editar e excluir livros.
- Gerenciar empréstimos e devoluções.
- Alterar prazos.
- Gerenciar leitores.

## Banco de dados

O sistema utiliza três tabelas principais:

- `profiles`: dados e tipo de usuário.
- `books`: informações dos livros.
- `loans`: registros de empréstimos.

A configuração do banco, incluindo tabelas, gatilhos, funções e políticas de segurança, está em `supabase/setup.sql`.

## Segurança

- Variáveis de ambiente protegidas pelo `.gitignore`.
- Autenticação pelo Supabase.
- Controle de acesso por RLS (Row-Level Security).
- Chave `service_role` não utilizada no front-end.

## Como executar

Requisitos: Node.js LTS e um projeto configurado no Supabase.

```bash
npm install
npm run dev
```

Configure as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no `.env` e execute o arquivo `supabase/setup.sql` no SQL Editor do Supabase.

A aplicação ficará disponível em `http://localhost:5173`.

## Deploy

Aplicação publicada na Vercel, com integração ao repositório GitHub e variáveis de ambiente configuradas.

**Site:** 

## Aprendizados

O desenvolvimento permitiu praticar integração entre front-end e banco de dados em nuvem, operações CRUD, autenticação, políticas de segurança e publicação de aplicações web.

## Uso de IA

Usei o Claude como apoio no desenvolvimento, especificamente para me auxiliar nas correções do "Esqueci minha senha", alterar Leitor para Admin direto do Supabase e a corrigir erros na aba de emprestimos.
