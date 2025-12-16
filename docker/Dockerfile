# Build stage
FROM node:22-alpine

LABEL \
    org.opencontainers.image.title="workbench-example-app" \
    org.opencontainers.image.description="Example Express Application with OpenTelemetry" \
    org.opencontainers.image.version="1.0.0"

# Set working directory
WORKDIR /app

# Copy source code and package files
COPY example/src ./src
COPY example/package*.json ./

# Install dependencies
RUN npm install --omit=dev

# Install dumb-init for proper signal handling and wget for healthchecks
RUN apk add --no-cache dumb-init wget

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app

# Use non-root nodejs user
USER nodejs

# Expose the application port
EXPOSE 8080

# Set environment variables
ENV NODE_ENV=production \
    PORT=8080

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the application with tracing enabled
CMD ["node", "-r", "./src/tracing.js", "src/index.js"]
