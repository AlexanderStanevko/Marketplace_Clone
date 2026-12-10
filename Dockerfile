FROM node:24.23.0-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/index.html frontend/tsconfig.json frontend/vite.config.ts ./
COPY frontend/src ./src
COPY frontend/public ./public
RUN npm run build

FROM golang:1.26-bookworm AS backend
WORKDIR /app/backend
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/cmd/server ./cmd/server
COPY backend/internal ./internal
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /marketplace ./cmd/server

FROM debian:bookworm-slim
COPY --from=backend /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
COPY --from=backend /marketplace /usr/local/bin/marketplace
COPY --from=frontend /app/frontend/dist /opt/marketplace/web
ENV APP_MODE=production PORT=10000 WEB_ROOT=/opt/marketplace/web
EXPOSE 10000
USER 65532:65532
ENTRYPOINT ["/usr/local/bin/marketplace"]
