# Gourmet Gatherings: build the web app
FROM node:24-alpine AS web
WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
RUN npm run build

# Runtime: the server has no npm dependencies
FROM node:24-alpine
RUN apk add --no-cache su-exec
ENV NODE_ENV=production DATA_DIR=/data WEB_DIR=/app/web/dist ART_DIR=/app/print/art PORT=8787 NODE_OPTIONS=--max-old-space-size=128
WORKDIR /app
COPY package.json ./
COPY server/ ./server/
COPY print/data/ ./print/data/
COPY print/art/ ./print/art/
COPY --from=web /app/web/dist ./web/dist
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh
EXPOSE 8787
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "server/main.ts"]
