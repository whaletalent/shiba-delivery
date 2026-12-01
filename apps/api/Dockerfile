# Build from the repository root (the lockfile lives there):
#   docker build -f apps/api/Dockerfile -t shiba-api .

FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN npm ci --workspace=@shiba/api
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build -w @shiba/api

FROM node:26-alpine
ENV NODE_ENV=production
ENV PORT=8080
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN npm ci --omit=dev --workspace=@shiba/api && npm cache clean --force
COPY --from=build /app/apps/api/dist apps/api/dist
COPY --from=build /app/apps/api/drizzle apps/api/drizzle
USER node
EXPOSE 8080
CMD ["node", "apps/api/dist/server.js"]
