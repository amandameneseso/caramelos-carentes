# Caramelos Carentes

Plataforma de adoção de animais: quem quer doar cadastra o pet com fotos, e quem quer adotar encontra pets, envia solicitações de adoção e acompanha o andamento por notificações.

Site: https://caramelos-carentes.vercel.app

## Funcionalidades

- **Página inicial** com os pets cadastrados mais recentes e como funciona a adoção
- **Cadastro, edição e exclusão de pets**, com até 5 fotos e uma prévia de como o pet aparece na busca. A raça é opcional ("Sem raça definida")
- **Adotar:** busca por nome, raça ou descrição, com filtros de espécie, porte, idade, sexo, cidade e outros
- **Feed:** pets recomendados a partir das preferências escolhidas nas Configurações
- **Cidades da lista do IBGE**, no formato "Teresina - PI"
- **Solicitações de adoção:**
  - o formulário já vem com as respostas salvas nas Configurações (moradia e experiência)
  - o doador aprova ou recusa, com um motivo
  - ao aprovar, o pet fica "em processo de adoção" e sai das buscas; as outras solicitações pendentes ficam em espera
  - o doador confirma a adoção (o pet é marcado como adotado e as outras solicitações são encerradas) ou informa que não deu certo (o pet volta a ficar disponível)
  - quem pediu pode cancelar a solicitação
- **Contato protegido:** o perfil público nunca mostra email nem telefone. Só o doador vê o contato de quem pediu, e só depois de aprovar
- **Notificações:** novas e anteriores (de 20 em 20), marcar como lida, marcar todas e excluir
- **Meu perfil e perfil público** de quem doa, com os pets para adoção e os já adotados
- **Limite de envios por pessoa:** até 10 solicitações por hora e 10 pets cadastrados por dia
- **Exclusão de conta:** apaga os dados no Convex e o login no Clerk
- **Prévia dos links** (WhatsApp, Instagram, Google), `sitemap.xml` e `robots.txt`

## Tecnologias

- [Next.js 16](https://nextjs.org) (App Router) + React 19, em JavaScript
- [Convex](https://convex.dev): banco de dados e funções de backend, com o
  componente `@convex-dev/rate-limiter` para o limite de envios
- [Clerk](https://clerk.com): login e cadastro, em português
  (`@clerk/localizations`)
- [UploadThing](https://uploadthing.com): upload das fotos dos pets
- Tailwind CSS 4, fontes Figtree (textos) e Bricolage Grotesque (títulos) e
  alguns componentes de [shadcn/ui](https://ui.shadcn.com)
- [Vitest](https://vitest.dev) + [convex-test](https://www.npmjs.com/package/convex-test):
  testes do backend

## Estrutura

```
app/                   páginas (App Router)
  (auth)/              entrar e cadastro (Clerk)
  (dashboard)/         área logada (/dashboard/...)
  api/uploadthing/     rota de upload
  not-found.jsx,       telas de erro
  error.jsx, global-error.jsx
components/            componentes React
  landing/             página inicial
  ui/                  componentes do shadcn/ui
convex/                backend: schema, funções e testes (*.test.js)
  lib/                 login e dono do registro, validações, limites,
                       cidades, notificações
lib/                   estilos, opções dos formulários, rotas públicas,
                       dados do site
public/images/         fotos da página inicial e da prévia dos links
providers/             provider do Convex integrado ao Clerk
proxy.js               middleware do Clerk (rotas protegidas)
.github/workflows/     CI: lint e testes a cada push na dev e na master
```

## Como rodar localmente

Pré-requisitos: Node.js 20+ e contas no Convex, no Clerk e no UploadThing.

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Inicie o Convex (deixe rodando num terminal):

   ```bash
   npx convex dev
   ```

   Na primeira vez ele pede login e para escolher (ou criar) o projeto, e já
   grava `CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL` e
   `NEXT_PUBLIC_CONVEX_SITE_URL` no `.env.local`. Enquanto estiver rodando, ele
   publica no deployment de desenvolvimento cada alteração feita em `convex/`.

3. Complete o `.env.local` e configure o Convex (veja
   [Variáveis de ambiente](#variáveis-de-ambiente)).

4. Em outro terminal, inicie o Next:

   ```bash
   npm run dev
   ```

   Acesse http://localhost:3000.

### Scripts

| Comando              | O que faz                                           |
| -------------------- | --------------------------------------------------- |
| `npm run dev`        | servidor de desenvolvimento                         |
| `npm run build`      | build de produção                                   |
| `npm run start`      | serve o build de produção                           |
| `npm run lint`       | ESLint                                              |
| `npm test`           | testes do backend (convex-test, em memória)         |
| `npm run test:watch` | testes do backend, rodando de novo a cada alteração |

## Variáveis de ambiente

### No `.env.local` (Next.js)

O arquivo `.env.local` não vai para o Git. Ele precisa ter:

| Variável                            | Onde conseguir                             |
| ----------------------------------- | ------------------------------------------ |
| `CONVEX_DEPLOYMENT`                 | gerada pelo `npx convex dev`               |
| `NEXT_PUBLIC_CONVEX_URL`            | gerada pelo `npx convex dev`               |
| `NEXT_PUBLIC_CONVEX_SITE_URL`       | gerada pelo `npx convex dev`               |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk Dashboard → API Keys                 |
| `CLERK_SECRET_KEY`                  | Clerk Dashboard → API Keys (secreta)       |
| `UPLOADTHING_TOKEN`                 | UploadThing Dashboard → API Keys (secreta) |

### No Convex

As funções do Convex não leem o `.env.local`. As variáveis abaixo precisam
ser definidas no próprio deployment:

| Variável                  | Valor                                                                                                                                                           |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CLERK_JWT_ISSUER_DOMAIN` | Frontend API URL do Clerk, ex.: `https://seu-app.clerk.accounts.dev`                                                                                            |
| `UPLOADTHING_TOKEN`       | O mesmo token do `.env.local`. Usado para apagar do UploadThing as fotos de pets excluídos ou removidas (`convex/files.js`). Sem ele, as fotos ficam guardadas. |

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://seu-app.clerk.accounts.dev
# lê o token do .env.local sem mostrá-lo na tela
npx convex env set UPLOADTHING_TOKEN "$(grep '^UPLOADTHING_TOKEN=' .env.local | cut -d= -f2- | tr -d '\r"'"'")"
```

No Clerk, ative a integração com o Convex (Clerk Dashboard → Integrations →
Convex), para que o token de login seja aceito pelo Convex
(`convex/auth.config.js`).

## Deploy (Vercel)

Produção e desenvolvimento usam deployments do Convex separados, com dados
separados. Cada push na `master` publica o Convex de produção e o site juntos.

- **Build Command** na Vercel:
  `npm run lint && npm test && npx convex deploy --cmd 'npm run build'`.
  Se o lint ou os testes falharem, nada é publicado.
- **Variáveis na Vercel (Production):** `CONVEX_DEPLOY_KEY` (Convex Dashboard →
  Settings → Deploy Keys, deployment de produção),
  `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `UPLOADTHING_TOKEN`
  e `NEXT_PUBLIC_SITE_URL` (endereço do site, usado na prévia dos links e no
  sitemap; sem ela, vale o endereço de produção da Vercel).
  Não defina `NEXT_PUBLIC_CONVEX_URL` nem `CONVEX_DEPLOYMENT` na Vercel: o
  `convex deploy` define a URL de produção durante o build.
- No deployment de **produção** do Convex, defina também o
  `CLERK_JWT_ISSUER_DOMAIN` e o `UPLOADTHING_TOKEN` (o mesmo da Vercel):

  ```bash
  npx convex env set CLERK_JWT_ISSUER_DOMAIN https://seu-app.clerk.accounts.dev --prod
  npx convex env set UPLOADTHING_TOKEN "$(grep '^UPLOADTHING_TOKEN=' .env.local | cut -d= -f2- | tr -d '\r"'"'")" --prod
  ```
