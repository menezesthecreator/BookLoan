# BookLoan

Sistema web de gerenciamento de empréstimos de livros, desenvolvido para o Projeto Final da disciplina de Redes de Computadores e Cloud Computing (FICR).

**Equipe:** Heloisa Vitória Menezes de Araújo, Gabriel Vilela e Marcelo Henrique. 
**Minha parte:** Aplicação web (Parte 2).

## Sobre o projeto

O BookLoan é uma biblioteca virtual. O leitor consulta o acervo e pede um livro emprestado por 14 dias. O bibliotecário cuida dos livros, dos empréstimos e dos leitores. O banco de dados fica na nuvem, no Supabase (DBaaS), e o site conversa com ele em tempo real.

## Como acessar

Site publicado: https://bookloan.vercel.app/
Para rodar localmente: configure o `.env` (veja o `.env.example`), rode `npm install` e depois `npm run dev`.

## Tecnologias

React com Vite, Supabase (PostgreSQL, login e regras de acesso), supabase-js e Vercel.

## Funcionalidades

- **Leitor:** ver o acervo, abrir os detalhes de um livro, solicitar empréstimo e acompanhar os seus empréstimos.
- **Bibliotecário:** tudo isso, mais o CRUD completo de livros, empréstimos (registrar, devolver, alterar prazo e excluir) e leitores.

## Banco de dados

Três tabelas: `profiles` (usuários e tipo de conta), `books` (acervo) e `loans` (empréstimos, ligando usuário e livro). 

## Segurança

- URL e chave ficam no `.env`, que está no `.gitignore`. Na Vercel, ficam em Environment Variables.
- O site usa só a chave `anon` (pública). Quem protege os dados é o RLS: o leitor só vê os próprios empréstimos e só o bibliotecário altera o acervo.

## Dificuldades que tive

- O `npm` não rodava: precisei instalar o Node.js e liberar scripts no PowerShell.
- Devolver, alterar prazo e excluir pareciam não funcionar: o RLS bloqueava sem mostrar erro. Corrigi as políticas e o site agora avisa quando isso acontece.
- O "esqueci minha senha" ficou incompleto: o plano gratuito limita e-mails e trocar o modelo exige SMTP próprio.
