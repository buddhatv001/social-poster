# --- build stage --------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# --- runtime stage ------------------------------------------------------------
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY --from=build /app/dist ./dist
RUN mkdir -p /app/uploads
EXPOSE 8080
# Entry chooses worker vs api based on WORKER_MODE env
CMD ["sh", "-c", "if [ \"$WORKER_MODE\" = \"true\" ]; then node dist/worker.js; else node dist/index.js; fi"]
