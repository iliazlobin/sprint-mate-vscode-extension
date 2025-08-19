FROM node:18-alpine
WORKDIR /app
COPY package.json package-lock.json* ./
# Install production dependencies. Use npm ci when lockfile exists for reproducible builds,
# otherwise fall back to npm install. Fail the build if install fails so container won't crash at runtime.
RUN if [ -f package-lock.json ]; then npm ci --only=production; else npm install --only=production; fi
COPY . .
EXPOSE 8080
CMD ["node","server.js"]
