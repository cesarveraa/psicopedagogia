FROM node:24-alpine AS pagina
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321 BASE_DATOS=/datos/psicopedagogia.db
WORKDIR /app
COPY package.json ./
COPY --from=pagina /app/node_modules node_modules
COPY --from=pagina /app/dist dist
RUN mkdir /datos && chown node:node /datos
USER node
VOLUME /datos
EXPOSE 4321
HEALTHCHECK --interval=10s --start-period=20s CMD wget -qO- http://127.0.0.1:4321/salud || exit 1
CMD ["node", "dist/server/entry.mjs"]
