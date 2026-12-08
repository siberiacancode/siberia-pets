FROM node:22-alpine AS build

RUN corepack enable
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
RUN pnpm --filter @siberia-pets/web build

FROM nginx:1.27-alpine
COPY --from=build /app/apps/web/out/ /usr/share/nginx/html/
EXPOSE 80
