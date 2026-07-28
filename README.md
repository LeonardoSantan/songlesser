# 🎵 Songlesser

Jogo de adivinhar músicas ouvindo trechos curtos, no estilo Songless/Heardle —
mas com o mix gerado a partir das **suas próprias playlists**.

**Jogue agora:** https://leonardosantan.github.io/songlesser/

## Como funciona

1. Monte um mix pelo Deezer (busca ou link de playlist pública), por
   frase/humor, ou colando uma lista de músicas exportada do Spotify.
2. Escolha a playlist e o tamanho do mix — as faixas são sorteadas sem repetição.
3. Para cada música, você ouve um trecho que começa em **0.1s** e vai crescendo:
   `0.1s → 0.5s → 1s → 3s → 7s → 15s → 30s`.
4. Acertou cedo, pontua mais: `1000 → 800 → 600 → 400 → 250 → 150 → 100`.
5. No fim, rank de **S** a **D** e um resumo compartilhável estilo Wordle.

O palpite tem autocomplete restrito às faixas da playlist de origem — universo
fechado, mais justo.

## Por que não usar o áudio do Spotify?

O Spotify descontinuou o `preview_url` para apps novos. Então a playlist serve
como **fonte da lista de faixas**, e o áudio de 30s vem do preview
correspondente em outra plataforma:

- **Deezer** (primária) — boa cota, mas sem CORS, então via JSONP;
- **iTunes Search API** (fallback) — rate limit agressivo, resolvido em fila.

O matching é feito por `artista + título` normalizados (removendo "feat.",
"- Remastered" etc.). Faixa sem preview em nenhuma das duas é descartada e
outra é sorteada no lugar.

## Stack

- **100% frontend**: React + Vite + TypeScript, sem backend.
- **Spotify OAuth** Authorization Code + **PKCE** direto no navegador
  (não expõe client secret; conta free funciona) — desativado por enquanto,
  ver aviso abaixo.
- Persistência de playlist padrão, configurações e recordes em `localStorage`.
- Deploy automático no **GitHub Pages** via GitHub Actions.

## Rodando localmente

```bash
npm install
npm run dev
```

Acesse `http://127.0.0.1:5173` — o Spotify não aceita mais `localhost` como
redirect URI, então o app redireciona `localhost` → `127.0.0.1` automaticamente.

Para usar o login do Spotify você precisa de um app registrado no
[dashboard de desenvolvedor](https://developer.spotify.com/dashboard) com a
redirect URI `http://127.0.0.1:5173/callback`.

> ⚠️ O login do Spotify está **desativado por enquanto** (flag `SPOTIFY_ENABLED`
> em `src/config.ts`): desde a migração da Web API (fev–mar/2026), apps em
> development mode só funcionam para o dono e até 25 convidados cadastrados no
> dashboard — e só acessam playlists do próprio usuário logado. Enquanto isso,
> dá pra jogar com playlist do Spotify colando a lista de músicas no modo
> "Importar lista".

## Estrutura

```
src/
  api/        # Spotify (PKCE), Deezer (JSONP), iTunes + normalização de títulos
  game/       # sorteio do mix, fontes de faixas, pontuação
  hooks/      # auth, áudio com corte preciso por etapa, estado do jogo
  components/ # telas e controles
  storage/    # localStorage
```

Mais detalhes de decisões e roadmap em [PLANO.md](PLANO.md).
