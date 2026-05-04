FROM mcr.microsoft.com/playwright:v1.48.0-jammy
WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY src ./src
ENV PORT=9001
EXPOSE 9001
CMD ["node", "src/index.js"]
