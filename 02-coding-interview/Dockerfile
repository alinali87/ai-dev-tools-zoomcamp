# Build stage for frontend
FROM node:18-alpine AS frontend-build

WORKDIR /app/client

# Copy client package files
COPY client/package*.json ./

# Install client dependencies
RUN npm ci

# Copy client source
COPY client/ ./

# Build frontend
RUN npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app

# Copy backend package files
COPY package*.json ./

# Install production dependencies only
RUN npm ci --only=production

# Copy backend source
COPY server.js ./

# Copy built frontend from build stage
COPY --from=frontend-build /app/client/dist ./client/dist

# Expose port
EXPOSE 3000

# Set environment variable
ENV NODE_ENV=production

# Start the server
CMD ["node", "server.js"]
