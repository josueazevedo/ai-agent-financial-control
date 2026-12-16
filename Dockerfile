FROM node:24-bookworm-slim AS base

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

FROM base AS build

COPY package.json package-lock.json ./
RUN chown node:node /app

USER node
RUN npm ci --include=dev

COPY --chown=node:node tsconfig.json prisma.config.ts ./
COPY --chown=node:node prisma/schema.prisma prisma/seed.ts ./prisma/
COPY --chown=node:node prisma/migrations ./prisma/migrations
COPY --chown=node:node src ./src
COPY --chown=node:node test ./test
RUN npm run build

FROM build AS test
COPY --chown=node:node jest.config.js ./
RUN npm test

FROM base AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    DEFAULT_DATABASE_URL=file:/app/data/dev.db
ENV DATABASE_URL=${DEFAULT_DATABASE_URL}

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma.config.ts ./prisma.config.ts
COPY --from=build /app/src/infrastructure/database/database-url.ts ./src/infrastructure/database/
COPY --from=build /app/prisma/schema.prisma /app/prisma/seed.ts ./prisma/
COPY --from=build /app/prisma/migrations ./prisma/migrations
RUN mkdir -p /app/data && chown node:node /app/data

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD curl -fsS "http://127.0.0.1:${PORT}/health" > /dev/null || exit 1
CMD ["sh", "-c", "npm run prisma:migrate:deploy && exec npm start"]
