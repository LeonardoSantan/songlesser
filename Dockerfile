# syntax=docker/dockerfile:1

# ---- Etapa 1: build da SPA ----
FROM node:22-alpine AS build
WORKDIR /app

# instala dependências primeiro para aproveitar o cache de camadas
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

COPY . .
# no container a aplicação é servida na raiz (no Pages fica em /songlesser/)
ENV DEPLOY_BASE=/
RUN npm run build

# ---- Etapa 2: imagem final, só com os arquivos estáticos ----
# nginx sem root, escutando na porta 8080
FROM nginxinc/nginx-unprivileged:stable-alpine

# a imagem base pode sair com pacotes defasados: aplica as correções de segurança
# do Alpine (o Trivy barrou CVEs críticas no nginx e no brotli) e volta ao usuário sem root
USER root
RUN apk upgrade --no-cache
USER 101

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1:8080/ || exit 1
