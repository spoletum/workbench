# Build stage
FROM node:22-alpine

LABEL \
    org.opencontainers.image.title="workbench-dapr-example" \
    org.opencontainers.image.description="Dapr Microservices Example with OpenTelemetry" \
    org.opencontainers.image.version="1.0.0"

# Set working directory
WORKDIR /app

# Install dumb-init for proper signal handling and wget for healthchecks
RUN apk add --no-cache dumb-init wget

# Create non-root user early
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app

# Switch to non-root user before installing dependencies
USER nodejs

# Build argument for service path
ARG SERVICE_PATH

# Copy source code and package files (will be owned by nodejs user)
COPY --chown=nodejs:nodejs ${SERVICE_PATH}/src ./src
COPY --chown=nodejs:nodejs ${SERVICE_PATH}/package*.json ./

# Install dependencies as nodejs user
RUN npm install --omit=dev

# Expose the application port
EXPOSE 8080 8081

# Set environment variables
ENV NODE_ENV=production

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the application with tracing enabled
CMD ["node", "-r", "./src/tracing.js", "src/index.js"]
