FROM node:22-alpine

WORKDIR /app

COPY package.json ./
COPY src ./src

RUN addgroup -S app && adduser -S app -G app && chown -R app:app /app
USER app

ENTRYPOINT ["node", "/app/src/bin.js"]
