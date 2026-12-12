# Build
FROM node:26-alpine3.25 AS build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build

# Deploy
FROM node:26-alpine3.25 AS deploy

WORKDIR /app

ARG XYTER_VERSION
ENV XYTER_VERSION=$XYTER_VERSION

RUN apk add --no-cache postgresql-client
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

COPY package.json package-lock.json ./
COPY prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci --omit=dev && npx prisma generate

COPY --from=build /app/dist ./dist

ENV NODE_ENV=production

ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["npm", "run", "start:migrate:prod"]
