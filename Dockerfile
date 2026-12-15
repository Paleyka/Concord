# syntax=docker/dockerfile:1
# Многоступенчатая сборка: сайт собирается в CI/Docker, а не вручную на сервере.
# Перед production закрепите базовые образы по digest (@sha256:…) — см. SECURITY_CHECKLIST.md.

FROM node:26-alpine@sha256:86e5f875d14818ce8131f24a3e8936c20694140045b8f03b645e60534852424e AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY build ./build
COPY src ./src
RUN CONCORD_API=/api node build/build.mjs \
 && mkdir -p /data/uploads && chown -R 65532:65532 /data && chmod -R 700 /data

# Минимальный образ без shell и пакетного менеджера, пользователь nonroot (uid 65532).
FROM gcr.io/distroless/nodejs22-debian13:nonroot@sha256:985b7a195968208e02e7af9713e0941b395b71a0cc861f218991076a73a28533
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build --chown=65532:65532 /data /data
COPY build/data.mjs build/catalog-extra.mjs build/csp.mjs ./build/
COPY server ./server
COPY package.json ./
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080 \
    STATIC_DIR=/app/dist \
    DATA_DIR=/data
USER 65532:65532
EXPOSE 8080
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD ["/nodejs/bin/node", "server/healthcheck.mjs"]
CMD ["--disable-warning=ExperimentalWarning", "server/index.mjs"]
