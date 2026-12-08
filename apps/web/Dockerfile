FROM node:22-alpine AS base
LABEL org.opencontainers.image.source https://github.com/siberiacancode/siberia-pets
RUN corepack enable

FROM base AS builder

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/package.json
COPY packages/core/package.json packages/core/package.json
COPY packages/assets/package.json packages/assets/package.json

RUN pnpm install --frozen-lockfile --filter @siberia-pets/web...

COPY apps/web apps/web
COPY packages/core packages/core
COPY packages/assets packages/assets
COPY tsconfig.base.json ./

ENV NEXT_TELEMETRY_DISABLED=1
ARG SITE_URL=https://siberiacancode.dev
ENV SITE_URL=$SITE_URL

RUN pnpm --filter @siberia-pets/web build
RUN test -s /app/apps/web/out/index.html && test -s /app/apps/web/out/widget/index.html

FROM nginx:1.27-alpine AS runner
LABEL org.opencontainers.image.source https://github.com/siberiacancode/siberia-pets

RUN rm -rf /usr/share/nginx/html/*

COPY --from=builder /app/apps/web/out/ /usr/share/nginx/html/

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
