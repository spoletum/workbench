# Build stage
FROM golang:1.25-alpine AS builder

# Install build dependencies
RUN apk add --no-cache ca-certificates tzdata

# Set working directory
WORKDIR /build

# Copy go mod files and download dependencies
COPY go.mod go.sum ./
RUN go mod download && go mod verify

# Copy source code
COPY cmd/ ./cmd/
COPY internal/ ./internal/

# Build the application
# - CGO_ENABLED=0: Build a statically-linked binary
# - -ldflags='-w -s': Strip debug information to reduce binary size
# - -trimpath: Remove file system paths from the binary
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build \
    -ldflags='-w -s -extldflags "-static"' \
    -trimpath \
    -o app \
    ./cmd/app.go

# Runtime stage
FROM scratch

LABEL \
    org.opencontainers.image.title="app" \
    org.opencontainers.image.description="Example Application" \
    org.opencontainers.image.version="0.1.0"

# Copy timezone data and CA certificates from builder
COPY --from=builder /usr/share/zoneinfo /usr/share/zoneinfo
COPY --from=builder /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/

# Create non-root user files
COPY --from=builder /etc/passwd /etc/passwd
COPY --from=builder /etc/group /etc/group

# Copy the binary
COPY --from=builder /build/app /app

# Use non-root user (nobody)
USER 65534:65534

# Expose the application port
EXPOSE 8080

# Set the entrypoint
ENTRYPOINT ["/app"]

# Default command arguments
CMD ["--bind", ":8080", "--log-level", "info"]
