# Política de segurança

## Versões suportadas

Apenas a versão publicada em https://leonardosantan.github.io/songlesser/ (branch `main`) recebe correções.

## Como reportar uma vulnerabilidade

Não abra issue pública. Use **Security → Report a vulnerability** neste repositório
(GitHub Private Vulnerability Reporting). A resposta inicial acontece em até 7 dias.

## Controles automatizados

| Controle | Ferramenta | Quando roda |
|---|---|---|
| Análise de dependências | `npm audit` (bloqueia em high/critical) e Dependency Review | todo push e PR |
| Atualização de dependências | Dependabot (npm, GitHub Actions, Docker) | semanal |
| SAST | CodeQL (`security-extended`) e SonarQube Cloud | todo push e PR |
| Secret scanning | Gitleaks no histórico completo + secret scanning do GitHub | todo push e PR |
| Imagem de container | Trivy (bloqueia em critical) | build da imagem |
| Cadeia de suprimentos | Actions fixadas por SHA completo e permissões mínimas do `GITHUB_TOKEN` | sempre |

Nenhuma credencial é versionada: o único segredo do pipeline (`SONAR_TOKEN`) fica em
**Settings → Secrets and variables → Actions**. O Client ID do Spotify em `src/config.ts`
é público por definição (OAuth PKCE não usa client secret).
