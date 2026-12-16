# Daily Feed threads API: one Node process, SQLite on a volume at /data.
FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server ./server
COPY src/shared ./src/shared
ENV NODE_ENV=production DB_PATH=/data/daily-feed.db PORT=8080
EXPOSE 8080
CMD ["node", "--experimental-strip-types", "server/index.ts"]
