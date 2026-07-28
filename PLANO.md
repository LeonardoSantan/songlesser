# app_musica — Plano de Estrutura

Jogo estilo Songless/Heardle: adivinhar músicas ouvindo trechos curtos, com o mix
gerado a partir de uma playlist do Spotify.

## Decisões tomadas (27/07/2026)

- **Áudio**: previews de 30s via **Deezer** (primária — cota de 50 req/5s, via
  JSONP porque não tem CORS) com fallback **iTunes Search API** (rate limit
  agressivo de ~20 req/min, por isso virou fallback). O Spotify descontinuou o
  `preview_url` para apps novos, então a playlist do Spotify serve como *fonte
  da lista de faixas*, e o áudio vem do preview correspondente em outra plataforma.
- **Stack**: 100% frontend — React + Vite + TypeScript, sem backend.
  Persistência (playlist padrão, configurações, recordes) em `localStorage`.
- **Spotify**: OAuth **Authorization Code + PKCE** direto no navegador (conta
  free serve; não expõe client secret). App "Songlesser" registrado no
  [dashboard](https://developer.spotify.com/dashboard). Atenção: o Spotify não
  aceita mais `localhost` como redirect URI — usar `http://127.0.0.1:5173/callback`
  (o app redireciona `localhost` → `127.0.0.1` automaticamente).
- **Palpite**: campo de texto com **autocomplete** sobre as faixas da playlist
  de origem (universo fechado = mais justo e não precisa de busca no catálogo).

## Fluxo do jogo

1. **Início**: conectar ao Spotify → escolher a **playlist padrão** (fica salva)
   ou colar o link/URL de **outra playlist** para um mix avulso.
2. **Configuração do mix**: número de músicas (padrão 10; se a playlist tiver
   menos, usa o que der). Sorteio aleatório **sem repetição**.
3. **Resolução de áudio**: para cada faixa sorteada, busca o preview no iTunes
   (por `artista + título` normalizados — remover "feat.", "- Remastered" etc.);
   se não achar, tenta Deezer; se não achar em nenhum, descarta e sorteia outra
   faixa da playlist.
4. **Rodada** (uma música por vez):
   - Etapas de tempo: **0.1s → 0.5s → 1s → 3s → 7s → 15s → 30s** (30s = o preview inteiro).
   - **▶️ Tocar**: toca o preview do início até o limite da etapa atual (pode repetir à vontade).
   - **➕ Mais tempo**: avança para a próxima etapa (reduz a pontuação possível).
   - **⏭️ Pular**: desiste da música → 0 pontos, revela a resposta, vai para a próxima.
   - **Palpite** com autocomplete: acertou → pontua pela etapa atual; errou →
     avança de etapa automaticamente (mesmo efeito do ➕). Esgotou as etapas sem
     acertar → 0 pontos e revela.
5. **Pontuação por música** conforme a etapa do acerto:
   `[1000, 800, 600, 400, 250, 150, 100]`.
6. **Fim do mix**: soma total → **rank** pelo percentual do máximo possível:
   - S ≥ 90% · A ≥ 75% · B ≥ 60% · C ≥ 40% · D < 40%
   - Tela de resultado com a lista das músicas, etapa de acerto de cada uma e
     resumo compartilhável (texto estilo Wordle).

## Configurações padrão (persistidas)

- Playlist padrão (id + nome).
- Nº de músicas do mix.
- (Futuro) durações das etapas customizáveis.

## Estrutura de pastas

```
src/
  main.tsx / App.tsx        # bootstrap e roteamento simples de telas
  api/
    spotify.ts              # PKCE auth, buscar playlists e faixas
    previews.ts             # iTunes Search (fetch) + Deezer (JSONP) + normalização de títulos
  game/
    mix.ts                  # sorteio do mix a partir da playlist
    engine.ts               # máquina de estados da rodada (etapas, palpites)
    scoring.ts              # pontos por etapa, cálculo do rank
  hooks/
    useSpotifyAuth.ts
    useAudio.ts             # HTMLAudioElement com corte preciso por etapa
    useGame.ts
  components/
    PlaylistPicker.tsx      # playlist padrão + playlist avulsa por link
    StageBar.tsx            # barra visual das etapas de tempo
    PlayerControls.tsx      # os 3 botões
    GuessInput.tsx          # autocomplete das faixas
    RoundReveal.tsx         # revelação da resposta (capa, título, artista)
    ResultScreen.tsx        # pontuação final + rank + compartilhar
  storage/
    settings.ts             # localStorage (playlist padrão, config, recordes)
```

## Riscos e mitigação

- **Migração da Web API (fev–mar/2026)**: `GET /playlists/{id}/tracks` virou
  `GET /playlists/{id}/items` (o antigo retorna 403) e o campo `tracks` dos
  objetos de playlist virou `items`. Além disso, apps em development mode agora
  **só recebem o conteúdo de playlists criadas pelo usuário logado (ou em que
  ele colabora)** — playlists de terceiros retornam só metadados; o "mix
  avulso" por link pode não funcionar com playlists alheias. Ver
  [changelog](https://developer.spotify.com/documentation/web-api/references/changes/february-2026).

- **Matching de preview imperfeito**: normalizar strings, comparar
  artista+título com tolerância; faixa sem preview é substituída no sorteio.
- **Rate limit do iTunes** (~20 req/min): resolver os previews em fila com
  pequeno intervalo, com indicador de "preparando mix".
- **Deezer sem CORS**: usar JSONP (`output=jsonp`) apenas como fallback.
- **Preview começa no meio da música**: aceitável (Songless também não começa
  sempre do início percebido); documentar no jogo.

## Roadmap

- **M1** ✅: esqueleto Vite + React + TS, registro do app Spotify, login PKCE, listar playlists.
- **M2** ✅: geração do mix + resolução de previews (Deezer/iTunes) + tela "preparando mix".
- **M3** ✅: gameplay — áudio com corte por etapa, 3 botões, palpite com autocomplete.
- **M4** ✅: pontuação, rank, tela de resultado e compartilhamento.
- **M5**: polish — recordes por playlist, ajustes de UX, deploy (exige HTTPS na redirect URI).
