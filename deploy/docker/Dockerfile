# syntax=docker/dockerfile:1
#
# Node.js server image from the `standalone` build: only the files and node_modules the
# server needs, run as a non-root user.
#
#   docker build -f deploy/docker/Dockerfile -t sandrone \
#     --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.example.com .
#   docker run -p 3000:3000 sandrone
#
# NEXT_PUBLIC_* values are inlined into the browser bundle at build time, so they are
# build arguments, not runtime variables: build one image per environment.

ARG NODE_VERSION=24

# --- Dependencies: cached until package*.json changes -------------------------
FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# --- Build ---------------------------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_AUTH_MODE
ARG NEXT_PUBLIC_ENABLE_MOCK_API
ARG NEXT_PUBLIC_MULTI_TENANT
ARG NEXT_PUBLIC_DEFAULT_TENANT_ID
ENV NEXT_TELEMETRY_DISABLED=1

# Builds .next/standalone and copies the static assets into it (scripts/build.mjs).
RUN npm run build:standalone

# --- Runtime -------------------------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

COPY --from=builder --chown=node:node /app/.next/standalone ./

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/login" || exit 1

CMD ["node", "server.js"]
