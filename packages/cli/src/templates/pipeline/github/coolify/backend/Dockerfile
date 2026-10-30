# syntax=docker/dockerfile:1
# Build context: the repository root.   docker build -f backend/Dockerfile .
ARG NODE_IMAGE=node:26-bookworm-slim@sha256:bc0a2afd3b74ce12222fc8bab99271e66257f021078f5f4a5d687a77d280c1d9

FROM ${NODE_IMAGE} AS build
WORKDIR /repo
# Node 25+ no longer bundles corepack, which reads the pnpm version from packageManager.
RUN npm install -g corepack@0.36.0 && corepack enable
COPY . .
RUN pnpm install --frozen-lockfile --filter aurora-back...
RUN pnpm --filter aurora-back build
RUN pnpm --filter aurora-back deploy --prod /out
# The GraphQL typePaths ('./**/*.graphql') resolve against the working directory at runtime.
RUN cd backend && find src -name '*.graphql' | tar -cf /out/graphql.tar -T -

FROM ${NODE_IMAGE} AS runtime
# Coolify runs the health check inside the container through /bin/sh with curl or wget, and the
# slim base has neither. curl is pinned: if Debian retires this version the build fails here,
# visibly, and the fix is to bump it.
ARG CURL_VERSION=7.88.1-10+deb12u15
RUN apt-get update \
  && apt-get install -y --no-install-recommends curl=${CURL_VERSION} \
  && rm -rf /var/lib/apt/lists/* \
  && npm install -g pm2@7.0.4 \
  && npm cache clean --force
WORKDIR /app/backend
COPY --from=build --chown=node:node /out/package.json ./package.json
COPY --from=build --chown=node:node /out/node_modules ./node_modules
COPY --from=build --chown=node:node /repo/backend/dist ./dist
COPY --from=build /out/graphql.tar /tmp/graphql.tar
# logs/ is where the logger paths of the runtime configuration point: the backend does not boot
# without them, and it cannot create them under the root-owned WORKDIR.
RUN tar -xf /tmp/graphql.tar && rm /tmp/graphql.tar \
  && mkdir -p .keys logs public private \
  && chown node:node .keys logs public private
# Writes the OAuth key files (0600) from the variables Coolify provides, then removes the
# variables from the environment, so the backend process never receives the key contents.
RUN printf '%s\n' '#!/bin/sh' 'set -eu' 'umask 077' \
  ': "${OAUTH_PRIVATE_KEY_PATH:=/app/backend/.keys/oauth-private.key}"' \
  ': "${OAUTH_PUBLIC_KEY_PATH:=/app/backend/.keys/oauth-public.key}"' \
  'export OAUTH_PRIVATE_KEY_PATH OAUTH_PUBLIC_KEY_PATH' \
  'if [ -n "${OAUTH_PRIVATE_KEY-}" ]; then printf "%s\n" "$OAUTH_PRIVATE_KEY" > "$OAUTH_PRIVATE_KEY_PATH"; fi' \
  'if [ -n "${OAUTH_PUBLIC_KEY-}" ]; then printf "%s\n" "$OAUTH_PUBLIC_KEY" > "$OAUTH_PUBLIC_KEY_PATH"; fi' \
  'unset OAUTH_PRIVATE_KEY OAUTH_PUBLIC_KEY' \
  'exec "$@"' > /usr/local/bin/catalyst-entrypoint \
  && chmod 0755 /usr/local/bin/catalyst-entrypoint
ENV NODE_ENV=production APP_PORT=3000 \
  OAUTH_PRIVATE_KEY_PATH=/app/backend/.keys/oauth-private.key \
  OAUTH_PUBLIC_KEY_PATH=/app/backend/.keys/oauth-public.key
USER node
EXPOSE 3000
ENTRYPOINT ["/usr/local/bin/catalyst-entrypoint"]
# pm2-runtime is PM2's foreground mode for containers: `pm2 start` daemonizes and PID 1 would exit.
CMD ["pm2-runtime", "start", "dist/src/main.js"]
