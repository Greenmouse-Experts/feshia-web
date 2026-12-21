# ---- Build stage ----
FROM oven/bun:1 AS build
WORKDIR /app

# Install dependencies first (better layer caching).
# The committed bun.lock was written by a newer Bun than some images ship,
# so fall back to a plain install if --frozen-lockfile rejects it.
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile || bun install

COPY . .

# Vite env vars are baked into the bundle at build time, so this must be a
# build argument (Dokploy: set it as a build-time variable, not just runtime).
ARG VITE_API_BASE_URL=https://feshia-api.onrender.com/api/v1
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN bun run build

# ---- Production stage: serve the prerendered SPA (dist/client) ----
FROM nginx:alpine AS production

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/client /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]
