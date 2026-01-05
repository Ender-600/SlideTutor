FROM node:20-alpine

WORKDIR /app

# Copy workspace files
COPY package.json package-lock.json* ./
COPY packages/shared ./packages/shared
COPY apps/web ./apps/web

# Install all dependencies
RUN npm install

WORKDIR /app/apps/web

EXPOSE 3000

ENV NEXT_TELEMETRY_DISABLED 1

CMD ["npm", "run", "dev"]

