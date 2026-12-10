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
# Alpine com o nginx do repositório oficial do Alpine, que recebe as correções de
# segurança (a imagem nginx-unprivileged trazia nginx 1.30.6 com CVEs críticas).
FROM alpine:3.25

RUN apk upgrade --no-cache \
    && apk add --no-cache nginx \
    && rm -f /etc/nginx/http.d/default.conf \
    && chown -R nginx:nginx /var/lib/nginx /var/log/nginx

COPY nginx-main.conf /etc/nginx/nginx.conf
COPY nginx.conf /etc/nginx/http.d/songlesser.conf
COPY --from=build /app/dist /usr/share/nginx/html

# roda sem root, na porta 8080
USER nginx
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
