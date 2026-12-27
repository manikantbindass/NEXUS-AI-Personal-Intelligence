FROM node:24-bookworm-slim AS build
WORKDIR /srv
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG NEXT_PUBLIC_NEXUS_HOSTED=0
ENV NEXT_PUBLIC_NEXUS_HOSTED=$NEXT_PUBLIC_NEXUS_HOSTED
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
WORKDIR /srv
ENV NEXT_TELEMETRY_DISABLED=1 NODE_ENV=production
COPY --from=build --chown=node:node /srv/.next ./.next
COPY --from=build --chown=node:node /srv/public ./public
COPY --from=build /srv/node_modules ./node_modules
COPY package.json .
USER node
CMD ["node_modules/.bin/next", "start", "--hostname", "0.0.0.0"]
