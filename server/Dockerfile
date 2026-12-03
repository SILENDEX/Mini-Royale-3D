FROM node:22-alpine
WORKDIR /app
COPY package.json server.js store.js topup.js auth.js term.js friends.js google-auth.html ./
RUN mkdir -p /data && chown -R node:node /data /app
ENV NODE_ENV=production PORT=8080 DATA_DIR=/data TRUST_PROXY=1
USER node
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/health || exit 1
CMD ["node", "server.js"]
