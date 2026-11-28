# BookLoan

Sistema web para empréstimo de livros de uma biblioteca, feito para o Projeto Final de Redes de Computadores e Cloud Computing (FICR, Prof. Wagner Johnatan da Silva).

**Equipe:** Heloisa Vitória Menezes de Araújo, Gabriel Vilela, Marcelo Henrique
**Minha parte:** Parte 2, a aplicação web.

## Sobre o projeto

O BookLoan é uma biblioteca virtual. O leitor consulta o acervo e pede um livro emprestado por 14 dias. O bibliotecário cuida do acervo, dos empréstimos e dos leitores. O banco de dados fica na nuvem, no Supabase (DBaaS), e o site conversa com ele em tempo real.

Escolhemos o tema "biblioteca" porque tem relações simples de entender (livro, leitor e empréstimo) e dá para mostrar o CRUD completo em cada uma.

## Tecnologias

- React com Vite, para a interface
- Supabase, para banco PostgreSQL, login e regras de acesso
- supabase-js, o SDK oficial, para ligar o site ao banco
- Vercel, para publicar o site

## O que dá para fazer no sistema

**Leitor:** ver o acervo, abrir os detalhes de um livro, solicitar empréstimo e acompanhar os seus empréstimos.

**Bibliotecário:** tudo isso, e também cadastrar, editar e excluir livros, registrar empréstimos e devoluções, alterar prazos, excluir empréstimos e gerenciar os leitores.

O CRUD completo está em três telas: **Livros**, **Empréstimos** e **Leitores**.

## Banco de dados

São três tabelas:

- `profiles`: nome e tipo de conta (`admin` ou `reader`) de cada usuário, ligada ao login do Supabase
- `books`: título, autor, ISBN, categoria, descrição, capa e quantidade de exemplares
- `loans`: quem pegou qual livro, as datas de retirada, prazo e devolução, e a situação

Um livro pode ter vários empréstimos, e um usuário também. Os empréstimos ligam as duas tabelas.

O arquivo [`supabase/setup.sql`](supabase/setup.sql) tem tudo que configurei no banco: o gatilho que cria o perfil no cadastro, as regras de segurança e a função de solicitar empréstimo.

## Segurança

- A URL e a chave do Supabase ficam no arquivo `.env`, que está no `.gitignore` e por isso não vai para o GitHub. Na Vercel eu cadastrei as mesmas variáveis no painel.
- A chave usada no site é a `anon`, que é pública. Quem protege os dados é o RLS (Row-Level Security), que escolhe o que cada usuário pode ver e alterar. O leitor só vê os próprios empréstimos, e só o bibliotecário altera livros, empréstimos e leitores.
- A chave `service_role` não é usada em nenhum lugar do site.

## Como rodar

1. Instale o Node.js (versão LTS).
2. No terminal, dentro da pasta do projeto:
   ```
   npm install
   npm run dev
   ```
3. Abra `http://localhost:5173`.

## Como publiquei

Subi o código no GitHub, importei o repositório na Vercel, cadastrei `VITE_SUPABASE_URL=https://xqrywhqajfdtgosslibl.supabase.co` e `VITE_SUPABASE_ANON_KEY=sb_publishable_SuzlbZrO3COBV-JywcukHw_u1bAtNQZ` em Environment Variables e fiz o deploy.

## Onde o site fala com o banco

- Conexão: `src/supabase.js`
- Create: `Books.jsx`, ao cadastrar livro, e `Loans.jsx`, ao registrar empréstimo
- Read: `Loans.jsx`, que busca os empréstimos já trazendo o título do livro e o nome do leitor
- Update: edição de livro, devolução e alteração de prazo
- Delete: exclusão de livros, empréstimos e leitores

## Dificuldades que tive

- O `npm` não funcionava no meu computador. Precisei instalar o Node.js e liberar a execução de scripts do PowerShell.
- As ações de devolver, mudar prazo e excluir pareciam não funcionar. O Supabase estava bloqueando por falta de política do RLS e não mostrava erro. Corrigi as políticas e fiz o site mostrar uma mensagem quando isso acontece.
- O plano gratuito limita o envio de e-mails. Por isso o "esqueci minha senha" ficou incompleto: o site pede um código, mas o e-mail padrão manda um link, e trocar o modelo exige um SMTP próprio. Quando alguém esquece a senha, o administrador redefine em Authentication, Users.
- O projeto gratuito do Supabase pausa depois de 7 dias sem uso, então precisa ser reativado antes da apresentação.

## O que aprendi

Aprendi a diferença entre o front-end e o banco em nuvem e como o RLS protege os dados mesmo com a chave pública.

## Uso de IA

Usei o Claude como apoio no desenvolvimento, especificamente para me auxiliar nas correções do "Esqueci minha senha", alterar Leitor para Admin direto do Supabase e a corrigir erros na aba de emprestimos.