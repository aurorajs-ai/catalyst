# syntax=docker/dockerfile:1
# Build context: the repository root.
#   docker build -f frontend/Dockerfile --build-arg CONFIGURATION=prod .
FROM node:26-bookworm-slim@sha256:bc0a2afd3b74ce12222fc8bab99271e66257f021078f5f4a5d687a77d280c1d9 AS build
# The Angular configuration, from <ENV>_FRONT_ENV_CONFIGURATION: it fixes the backend URL at build time.
ARG CONFIGURATION=prod
WORKDIR /repo
# Node 25+ no longer bundles corepack, which reads the pnpm version from packageManager.
RUN npm install -g corepack@0.36.0 && corepack enable
COPY . .
# The prebuild step generates the GraphQL types from the backend schema in this same context.
RUN pnpm install --frozen-lockfile --filter aurora-front...
RUN pnpm --filter aurora-front build --configuration=${CONFIGURATION}

FROM nginx:1.27-alpine@sha256:65645c7bb6a0661892a8b03b89d0743208a18dd2f3f17a54ef4b76fb8e2f2a10 AS runtime
# i18n JSON keeps the same name across builds: without no-cache the browser reuses a stale copy
RUN printf '%s\n' \
  'server {' \
  '  listen 80;' \
  '  root /usr/share/nginx/html;' \
  '  location / { try_files $uri $uri/ /index.html; }' \
  '  location = /index.html { add_header Cache-Control "no-cache"; }' \
  '  location ~* \.json$ { add_header Cache-Control "no-cache"; }' \
  '  location ~* \.(?:js|css|woff2?|svg|png|jpg|webp|ico)$ { expires 1y; add_header Cache-Control "public, immutable"; }' \
  '  location ~* \.mjs$ { default_type text/javascript; expires 1y; add_header Cache-Control "public, immutable"; }' \
  '}' > /etc/nginx/conf.d/default.conf
COPY --from=build /repo/frontend/dist/frontend/browser /usr/share/nginx/html
EXPOSE 80
