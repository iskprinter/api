FROM node:26 AS install
WORKDIR /app
COPY ./package.json ./package-lock.json ./
RUN npm ci
COPY . ./

FROM install AS test
RUN npm test

FROM test AS build
RUN npm run build

FROM node:26 AS package
WORKDIR /app
ENV NODE_ENV=production
COPY ./package.json ./package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
EXPOSE 3000
CMD ["node", "--enable-source-maps", "dist/app.js"]
