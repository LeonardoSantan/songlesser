# 🎵 Songlesser

[![CI/CD](https://github.com/LeonardoSantan/songlesser/actions/workflows/ci.yml/badge.svg)](https://github.com/LeonardoSantan/songlesser/actions/workflows/ci.yml)
[![Monitoramento](https://github.com/LeonardoSantan/songlesser/actions/workflows/monitor.yml/badge.svg)](https://github.com/LeonardoSantan/songlesser/actions/workflows/monitor.yml)
[![Docker](https://github.com/LeonardoSantan/songlesser/actions/workflows/docker.yml/badge.svg)](https://github.com/LeonardoSantan/songlesser/actions/workflows/docker.yml)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=leofelip2001_songlesser&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=leofelip2001_songlesser)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=leofelip2001_songlesser&metric=coverage)](https://sonarcloud.io/summary/new_code?id=leofelip2001_songlesser)

Jogo de adivinhar músicas ouvindo trechos curtos, com o mix gerado a partir das
**suas próprias playlists**.

**Aplicação publicada:** https://leonardosantan.github.io/songlesser/

Trabalho final da disciplina de **Integração Contínua**: a SPA é o produto usado para
demonstrar um processo completo de CI/CD — testes, qualidade, segurança, build,
deploy automatizado e monitoramento.

---

## 1. Sobre o projeto

O Songlesser é uma Single Page Application 100% frontend (React + Vite + TypeScript).
O jogador monta um mix a partir de uma playlist e tenta reconhecer cada música ouvindo
trechos que começam em **0,1 s** e vão crescendo até 30 s. Quanto mais cedo acertar,
mais pontos ganha.

O projeto já existia como app pessoal e, durante a disciplina, ganhou testes,
pipeline de CI/CD, análise de qualidade e segurança, deploy automatizado,
monitoramento e containerização.

## 2. Serviço proposto

**Problema:** jogos de adivinhar músicas costumam usar um catálogo fixo, que não tem
a ver com o gosto de quem joga. O Songlesser usa as playlists do próprio usuário (ou
qualquer playlist pública), o que torna o jogo pessoal e bom para jogar com amigos.

**Público-alvo:** quem gosta de música e de jogos rápidos para jogar sozinho ou com
amigos — festas, grupos, streamers e comunidades de fãs.

**Monetização prevista** (não implementada):

- espaços patrocinados na tela inicial e no resultado (já reservados na interface pelo
  componente `AdSlot`);
- playlists patrocinadas por artistas, gravadoras ou festivais, para divulgar lançamentos;
- plano premium sem anúncios, com estatísticas e mixes salvos.

## 3. Funcionalidades

- Mix a partir de **playlist pública da Deezer** (busca ou link), sem login.
- **Mix por frase**: descreva um tema ou vibe e o app junta playlists da comunidade.
- **Importar lista**: cole as músicas em texto ou CSV exportado do Spotify.
- Escolha do tamanho do mix, com sorteio sem repetição.
- Etapas de áudio `0,1s → 0,5s → 1s → 3s → 7s → 15s → 30s`, com pontuação
  `1000 → 800 → 600 → 400 → 250 → 150 → 100`.
- Palpite com autocomplete restrito às faixas da playlist de origem.
- Resultado com rank de **S** a **D** e resumo compartilhável.
- Instalável como **PWA**.
- Espaço publicitário reservado na tela inicial e no resultado.

## 4. Tecnologias utilizadas

| Área | Tecnologia |
|---|---|
| Aplicação | React 18, TypeScript, Vite, vite-plugin-pwa |
| Dados | Deezer API (JSONP), iTunes Search API, Spotify Web API (PKCE) |
| Testes | Vitest, jsdom, cobertura com `@vitest/coverage-v8` |
| Qualidade | ESLint (typescript-eslint, react-hooks), `tsc`, SonarQube Cloud |
| Segurança | npm audit, Dependency Review, Dependabot, CodeQL, Gitleaks, Trivy |
| CI/CD | GitHub Actions |
| Deploy | GitHub Pages |
| Container (bônus) | Docker multi-stage, nginx sem root, GitHub Container Registry |

## 5. Arquitetura da aplicação

Não há backend. O navegador consulta as APIs públicas diretamente; o estado do usuário
fica no `localStorage`.

```mermaid
flowchart LR
    U[Usuário] --> SPA[SPA React<br/>GitHub Pages]
    SPA -->|JSONP| DZ[Deezer API<br/>playlists e previews]
    SPA -->|fetch| IT[iTunes Search API<br/>preview de fallback]
    SPA -.->|OAuth PKCE, desativado| SP[Spotify Web API]
    SPA <--> LS[(localStorage<br/>configurações)]
```

```
src/
  api/        # Deezer (JSONP), iTunes, Spotify (PKCE) + normalização de títulos
  game/       # sorteio do mix, fontes de faixas, pontuação, importação de listas
  hooks/      # autenticação, áudio com corte preciso por etapa, estado do jogo
  components/ # telas e controles (inclui o AdSlot)
  storage/    # localStorage
```

O Spotify descontinuou o `preview_url` para apps novos. Por isso a playlist serve como
**fonte da lista de faixas**, e o áudio de 30 s vem do preview correspondente na
Deezer (primária) ou no iTunes (fallback). O matching é feito por `artista + título`
normalizados. Mais detalhes das decisões estão em [PLANO.md](PLANO.md).

## 6. Estratégia de branches e versionamento

O projeto usa **GitHub Flow**:

```mermaid
gitGraph
    commit id: "app inicial"
    branch feat/testes-automatizados
    commit id: "testes"
    checkout main
    merge feat/testes-automatizados
    branch ci/pipeline-cicd
    commit id: "pipeline"
    checkout main
    merge ci/pipeline-cicd tag: "v1.0.0"
```

- `main` é sempre publicável: cada merge dispara o deploy.
- Todo trabalho acontece em uma branch curta, criada a partir da `main`, com prefixo
  por tipo: `feat/`, `fix/`, `test/`, `ci/`, `chore/`, `docs/`.
- A branch volta para a `main` por **Pull Request**. O PR só pode ser mergeado com o
  pipeline verde (lint, tipos, testes com cobertura, CodeQL, segurança e build).
- As mensagens de commit seguem **Conventional Commits** (`feat:`, `fix:`, `test:`,
  `ci:`, `docs:`, `chore:`).
- As versões seguem **SemVer**. Uma tag `vX.Y.Z` na `main` gera uma GitHub Release com o
  artefato do build anexado. O histórico de versões está em [CHANGELOG.md](CHANGELOG.md).

Proteção da `main` (Settings → Rules): PR obrigatório, checks obrigatórios do
workflow **CI/CD** e bloqueio de force push.

## 7. Pipeline CI/CD

Workflow: [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

**Quando roda:** push na `main`, Pull Requests para a `main`, tags `v*.*.*` e
manualmente (`workflow_dispatch`).

```mermaid
flowchart LR
    A[Push / PR] --> Q[Qualidade e testes<br/>lint · tipos · testes · cobertura · Sonar]
    A --> S[Segurança<br/>npm audit · dependency review · Gitleaks]
    A --> C[SAST<br/>CodeQL]
    Q --> B[Build e artefato]
    S --> B
    C --> B
    B -->|main| D[Deploy GitHub Pages<br/>+ smoke test]
    B -->|tag v*| R[Release com artefato]
    D --> M[Monitoramento]
```

| Job | Etapas | Bloqueia o deploy? |
|---|---|---|
| Qualidade e testes | `npm ci` → ESLint → `tsc` → Vitest com cobertura mínima → SonarQube Cloud com Quality Gate (na `main`) | Sim |
| Segurança | `npm audit` (high/critical) → Dependency Review (PRs) → Gitleaks | Sim |
| SAST | CodeQL `security-extended` | Sim |
| Build e artefato | `npm run build` → artefato `songlesser-dist-<sha>` | Sim |
| Deploy | publica no GitHub Pages e faz um smoke test na URL | — |
| Release | em tags, anexa `songlesser-vX.Y.Z.zip` à release | — |

Os três primeiros jobs rodam em paralelo. O build só começa se todos passarem, e o
deploy só acontece em push na `main`. Em PRs o pipeline valida sem publicar.

**Como verificar uma execução:** aba **Actions** → workflow **CI/CD** → clique na
execução. O grafo mostra os jobs, cada etapa tem log, e o **Summary** traz a lista de
arquivos do artefato e o relatório do `npm audit`.

## 8. Testes automatizados

- **Ferramenta:** Vitest com ambiente jsdom. 77 testes em 9 arquivos (`src/**/*.test.ts(x)`).
- **O que é testado:** regras de pontuação e rank, importação de listas (texto e CSV),
  sorteio do mix com substituição de faixas sem preview, fontes de faixas (Deezer,
  mix de playlists, lista importada), integração com Deezer via JSONP e fallback do
  iTunes (com mocks de rede), configurações no `localStorage`, validação dos tokens do Spotify e o espaço patrocinado.
- **Cobertura:** a camada de lógica (`src/game`, `src/api`, `src/storage`) tem limites
  mínimos no [`vitest.config.ts`](vitest.config.ts): 80% de linhas, funções e
  instruções e 70% de branches. Se a cobertura cair abaixo disso, o pipeline falha.
  Telas, hooks de áudio e o fluxo OAuth são validados manualmente e ficam fora da métrica.
- O relatório LCOV vai para o SonarQube e também fica disponível como artefato
  `coverage-report` em cada execução.

```bash
npm test           # roda os testes
npm run coverage   # testes + relatório de cobertura em coverage/
```

## 9. Qualidade de código

- **ESLint** ([`eslint.config.js`](eslint.config.js)) com `typescript-eslint` e as regras
  de hooks do React. Roda com `--max-warnings 0`, então qualquer aviso falha o pipeline.
- **TypeScript** em modo `strict` (`npm run typecheck`).
- **SonarQube Cloud** ([`sonar-project.properties`](sonar-project.properties)): análise
  estática de bugs, code smells, duplicação e security hotspots, usando a cobertura do
  Vitest. O scanner roda com `sonar.qualitygate.wait=true`, então um Quality Gate
  reprovado interrompe o pipeline antes do build e do deploy.
- **Limitação do plano gratuito:** com o projeto vinculado ao GitLab, o SonarQube Cloud
  Free só analisa a branch principal; PRs do GitHub e outras branches são recusados
  (`Could not find the pullrequest`, `not allowed to access data from non main branches`).
  Por isso o Sonar roda na `main`, antes do deploy, e nos PRs a barreira de qualidade
  fica com ESLint, TypeScript, cobertura mínima do Vitest e CodeQL.

```bash
npm run lint
npm run typecheck
```

## 10. Segurança

| Requisito | Ferramenta escolhida | Por quê |
|---|---|---|
| Análise de dependências | `npm audit --audit-level=high` | Nativo do npm, sem cadastro; bloqueia vulnerabilidades altas e críticas. |
| Dependências novas em PRs | Dependency Review | Barra o PR que introduz pacote vulnerável antes do merge. |
| Atualização contínua | Dependabot ([`dependabot.yml`](.github/dependabot.yml)) | Abre PRs semanais para npm, GitHub Actions e Docker. |
| SAST | CodeQL (`security-extended`) + SonarQube | CodeQL é gratuito para repositórios públicos e analisa fluxo de dados (XSS, injeção). Os alertas aparecem em **Security → Code scanning**. |
| Secret scanning | Gitleaks + secret scanning do GitHub | O Gitleaks varre todo o histórico no pipeline; o GitHub bloqueia o push de tokens conhecidos. |
| Imagem de container | Trivy | Bloqueia a imagem se houver CVE crítica com correção disponível. |
| Cadeia de suprimentos | Actions fixadas por **SHA completo** e permissões mínimas por job | Uma tag de action não pode ser trocada por código malicioso, e cada job recebe só as permissões que usa. |
| Secrets | GitHub Secrets | O único segredo (`SONAR_TOKEN`) fica em Settings → Secrets; nenhuma credencial está no código. |

A primeira execução do `npm audit` encontrou 1 vulnerabilidade crítica e 5 altas em
dependências de desenvolvimento. Elas foram corrigidas no commit
`fix(deps): corrige dependências de desenvolvimento vulneráveis`.

A primeira análise do SonarQube encontrou 3 problemas de segurança e 5 de confiabilidade,
corrigidos no commit `fix: corrige problemas apontados pelo SonarQube Cloud`:

- **open redirect** (Blocker): o redirecionamento `localhost → 127.0.0.1` reaproveitava a
  URL atual; agora usa um destino fixo e só roda em desenvolvimento;
- **browser storage poisoning** (High): a resposta de token do Spotify passou a ser
  validada antes de ir para o `localStorage`;
- **scripts de instalação** (Medium): `npm ci --ignore-scripts` no pipeline e no Dockerfile;
- regex com backtracking super-linear, promise sem tratamento de erro e `NaN` global.

O Client ID do Spotify em `src/config.ts` é público por definição: o fluxo OAuth com
PKCE não usa client secret. Veja também a [política de segurança](SECURITY.md).

## 11. Build e artefatos

- **Como é feito:** `npm run build` executa `tsc -b` (checagem de tipos) e `vite build`,
  que gera o bundle otimizado com hash nos nomes dos arquivos. O workflow define
  `DEPLOY_BASE=/songlesser/`, porque o Pages serve a aplicação nesse subcaminho.
- **Arquivos do artefato** (`dist/`): `index.html`, `404.html` (fallback da SPA),
  `assets/*.js` e `assets/*.css`, `manifest.webmanifest`, `sw.js` e `workbox-*.js`
  (PWA), ícones e `_headers`.
- **Onde é produzido:** no job **Build e artefato**, depois que qualidade, segurança e
  SAST passam. O artefato fica salvo por 30 dias como `songlesser-dist-<sha>`.
- **Como é usado:** o mesmo `dist/` é empacotado com `upload-pages-artifact` e publicado
  pelo job de deploy. Em tags de versão, ele é anexado à GitHub Release como
  `songlesser-vX.Y.Z.zip`. Nada é recompilado entre o build e a publicação.

## 12. Deploy

- **Hospedagem:** GitHub Pages — https://leonardosantan.github.io/songlesser/
- **Automação:** o job **Deploy (GitHub Pages)** roda a cada push na `main`, depois que
  o build termina, usando o environment `github-pages`.
- **Verificação:** depois de publicar, um smoke test acessa a URL e confere o título da
  página, com até 5 tentativas para esperar a propagação.
- **Rollback:** basta reverter o commit na `main` (o pipeline publica a versão anterior)
  ou reexecutar o deploy de uma execução antiga.

## 13. Monitoramento e observabilidade

Workflow: [`.github/workflows/monitor.yml`](.github/workflows/monitor.yml), usando o
script [`scripts/healthcheck.sh`](scripts/healthcheck.sh).

```mermaid
flowchart LR
    T[Agendamento a cada hora<br/>ou fim do CI/CD na main] --> H[Health check]
    H --> R{Disponível?}
    R -->|sim| OK[🟢 Execução verde<br/>fecha issue aberta]
    R -->|não, após 3 tentativas| F[🔴 Execução vermelha<br/>abre issue 'monitoramento']
```

- **Quando roda:** a cada hora (`cron: 17 * * * *`), logo após cada execução do CI/CD na
  `main` e manualmente.
- **O que verifica:** a URL pública responde com **HTTP 200**, o HTML contém
  `<title>Songlesser</title>`, o **bundle JS** principal também carrega e o tempo de
  resposta fica abaixo de 5 s. São 3 tentativas com 20 s de intervalo antes de declarar
  falha.
- **Como identifica a indisponibilidade:** se alguma verificação falhar nas 3
  tentativas, a execução fica vermelha e uma **issue** com a label `monitoramento` é
  aberta automaticamente. Quando a aplicação volta, a issue é fechada com um comentário.
- **Registro:** cada execução escreve no **Summary** do GitHub Actions o resultado, o
  detalhe, o número de tentativas e o horário.
- **Diferença de responsabilidades:** o CI/CD verifica se uma **versão nova** pode ser
  validada e entregue; o monitoramento verifica se a **versão já publicada** continua no ar.

```bash
scripts/healthcheck.sh https://leonardosantan.github.io/songlesser/ 3 20
```

## 14. Docker (bônus)

- [`Dockerfile`](Dockerfile) multi-stage: Node 22 compila a SPA; a imagem final usa
  Alpine com o nginx do repositório oficial do Alpine (sem root, porta 8080) e contém
  apenas os arquivos estáticos. A troca da base `nginx-unprivileged` aconteceu porque o
  Trivy barrou 5 CVEs críticas no nginx e no brotli dessa imagem.
- [`nginx.conf`](nginx.conf): fallback da SPA (`/callback` → `index.html`), os mesmos
  cabeçalhos de segurança do Pages e cache longo para os assets com hash.
- Workflow [`.github/workflows/docker.yml`](.github/workflows/docker.yml): build da
  imagem → container de teste (HTML, rota da SPA e cabeçalho CSP) → scan com **Trivy** →
  publicação no **GitHub Container Registry** (`ghcr.io/leonardosantan/songlesser`) em
  pushes na `main` e em tags. Em PRs a imagem é construída e testada, mas não publicada.

```bash
docker build -t songlesser .
docker run --rm -p 8080:8080 songlesser
# ou, a imagem publicada:
docker run --rm -p 8080:8080 ghcr.io/leonardosantan/songlesser:latest
```

Acesse http://localhost:8080.

## 15. Evidências

| Evidência | Onde ver |
|---|---|
| Execuções do pipeline CI/CD | [Actions → CI/CD](https://github.com/LeonardoSantan/songlesser/actions/workflows/ci.yml) |
| Pull Requests com checks | [Pull requests fechados](https://github.com/LeonardoSantan/songlesser/pulls?q=is%3Apr+is%3Aclosed) |
| Quality Gate e cobertura | [SonarQube Cloud](https://sonarcloud.io/summary/overall?id=leofelip2001_songlesser) |
| Alertas de SAST | [Security → Code scanning](https://github.com/LeonardoSantan/songlesser/security/code-scanning) |
| Monitoramento | [Actions → Monitoramento](https://github.com/LeonardoSantan/songlesser/actions/workflows/monitor.yml) |
| Imagem Docker | [Packages](https://github.com/LeonardoSantan?tab=packages&repo_name=songlesser) |
| Releases com artefato | [Releases](https://github.com/LeonardoSantan/songlesser/releases) |
| Aplicação publicada | https://leonardosantan.github.io/songlesser/ |

As capturas de tela ficam em [`docs/evidencias/`](docs/evidencias/).

---

## Como executar localmente

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm test           # testes
npm run lint       # lint
npm run build      # build de produção em dist/
```

O servidor de desenvolvimento usa `127.0.0.1`, porque o Spotify não aceita mais
`localhost` como redirect URI (o app redireciona automaticamente).

> ⚠️ O login do Spotify está **desativado** (flag `SPOTIFY_ENABLED` em `src/config.ts`):
> desde a migração da Web API (fev–mar/2026), apps em development mode só funcionam para
> o dono e até 25 convidados. Enquanto isso, dá para jogar com uma playlist do Spotify
> colando a lista de músicas no modo "Importar lista".
