FROM node:22-bookworm-slim AS build

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm run build:server

FROM node:22-bookworm-slim AS runtime

WORKDIR /app
ENV NODE_ENV=production \
    PORT=3001 \
    DB_PATH=/data/plazma.sqlite \
    STATIC_ROOT=/app/dist \
    INVOICE_PATH=/app/server/data/invoice-demo.pdf \
    SEED_ORDER_PATH=/app/server/data/order.json

RUN groupadd --system app && useradd --system --gid app app && mkdir -p /data && chown -R app:app /app /data
COPY --from=build /app/dist ./dist
COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/server/schema.sql ./server/schema.sql
COPY --from=build /app/src/data/order.json ./server/data/order.json
COPY --from=build /app/public/invoice-demo.pdf ./server/data/invoice-demo.pdf

USER app
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 CMD node -e "fetch('http://127.0.0.1:3001/health').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "server/dist/server/src/server.js"]
