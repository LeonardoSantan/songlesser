# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e versões em [SemVer](https://semver.org/lang/pt-BR/).

## [1.0.0] - 2026-12-09

### Adicionado
- Testes unitários com Vitest e cobertura mínima na camada de lógica.
- ESLint com TypeScript e verificação de tipos no pipeline.
- Espaço patrocinado na tela inicial e no resultado.
- Pipeline de CI/CD: qualidade, SonarQube Cloud com Quality Gate, npm audit,
  Dependency Review, Gitleaks, CodeQL, artefato de build, deploy no GitHub Pages e
  release automática em tags.
- Monitoramento agendado da aplicação publicada, com abertura automática de issue.
- Imagem Docker (nginx sem root) testada, escaneada com Trivy e publicada no GHCR.
- Dependabot e política de segurança.

### Corrigido
- Dependências de desenvolvimento com vulnerabilidades crítica e altas.
- Open redirect, validação de tokens, regex com backtracking e outros problemas apontados pelo SonarQube.

## [0.1.0] - 2026-07-27

### Adicionado
- Primeira versão do jogo: mix por playlist da Deezer, por frase e por lista importada,
  etapas de áudio crescentes, pontuação, rank e PWA.
