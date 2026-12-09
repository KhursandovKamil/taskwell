# Stage 1: build the SPA with rspack.
FROM node:26-alpine AS builder
RUN npm install -g pnpm@12.15.0

WORKDIR /workspace

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages packages
RUN pnpm install --frozen-lockfile --prefer-offline

COPY . .

ARG BASE_API_URL=http://localhost:8080
ENV BASE_API_URL=$BASE_API_URL

RUN pnpm --filter @taskwell/app build

# Stage 2: serve the static SPA with nginx.
FROM nginx:alpine
COPY --from=builder /workspace/packages/app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
