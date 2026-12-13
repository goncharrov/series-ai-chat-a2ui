# =============================================================================
# Stage 1: builder — все зависимости и сборка Next.js
# =============================================================================
FROM node:24-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

RUN npm run build

# =============================================================================
# Stage 2: production — только prod-зависимости и собранный код
# =============================================================================
FROM node:24-alpine AS production

WORKDIR /app

ENV NODE_ENV=production APP_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/.next ./.next
COPY next.config.ts ./
# src нужен для локальной базы сериалов и скрипта users
COPY src ./src
COPY scripts ./scripts

# Папка базы пользователей, сюда подключается том
RUN mkdir /data && chown node:node /data
USER node

EXPOSE 3000

CMD ["npm", "start"]