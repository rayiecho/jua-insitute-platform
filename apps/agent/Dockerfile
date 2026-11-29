# AI tutor worker, hosted on LiveKit Cloud (lk agent deploy).
FROM node:22-bookworm-slim

# The LiveKit WebRTC engine verifies TLS against the system CA store, which the slim image lacks.
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV NODE_ENV=production

COPY package.json ./
RUN npm install --omit=dev --legacy-peer-deps --no-audit --no-fund

COPY tsconfig.json ./
COPY src ./src

# Secrets (LiveKit, Deepgram, Groq, Supabase) come from `lk agent secrets`, never baked in.
CMD ["node_modules/.bin/tsx", "src/index.ts", "start"]
