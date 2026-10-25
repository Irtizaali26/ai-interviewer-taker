# SmartPrep web app: build the Vite SPA, serve it with nginx (docker compose).
# Vite inlines VITE_* variables at build time, so they are build args.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=http://localhost:5000/api
ARG VITE_VAPI_PUBLIC_KEY=
ENV VITE_API_URL=$VITE_API_URL VITE_VAPI_PUBLIC_KEY=$VITE_VAPI_PUBLIC_KEY
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
