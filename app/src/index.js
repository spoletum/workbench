const express = require('express');
const pino = require('pino');
const pinoHttp = require('pino-http');
const redis = require('redis');
const { trace, context } = require('@opentelemetry/api');

// Initialize logger with JSON output for Loki
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  formatters: {
    level: (label) => {
      return { level: label };
    },
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

// Initialize Redis client
const redisClient = redis.createClient({
  url: 'redis://redis:6379',
});

redisClient.on('error', (err) => logger.error({ err }, 'Redis Client Error'));
redisClient.on('connect', () => logger.info('Connected to Redis'));

// Connect to Redis
redisClient.connect().catch((err) => {
  logger.error({ err }, 'Failed to connect to Redis');
});

// Initialize Express app
const app = express();
const port = process.env.PORT || 8080;

// Add request logging middleware
app.use(pinoHttp({ logger }));

// Middleware to parse JSON
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Ready check endpoint (checks Redis connection)
app.get('/ready', async (req, res) => {
  try {
    await redisClient.ping();
    res.json({
      status: 'ready',
      redis: 'connected',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    req.log.error({ err: error }, 'Redis ping failed');
    res.status(503).json({
      status: 'not ready',
      redis: 'disconnected',
      error: error.message
    });
  }
});

// Root endpoint
app.get('/', (req, res) => {
  const tracer = trace.getTracer('example-app');
  const span = tracer.startSpan('handle-root-request');

  req.log.info({ endpoint: '/', method: 'GET' }, 'Handling root request');

  span.setAttributes({
    'http.method': 'GET',
    'http.route': '/',
  });

  span.end();

  res.json({
    message: 'Welcome to the Workbench Example Application',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      ready: '/ready',
      hello: '/api/hello',
      counter: '/api/counter',
      slow: '/api/slow',
      error: '/api/error',
    },
  });
});

// Hello endpoint with custom span
app.get('/api/hello', (req, res) => {
  const tracer = trace.getTracer('example-app');
  const span = tracer.startSpan('handle-hello');

  const name = req.query.name || 'World';

  req.log.info({ name, endpoint: '/api/hello' }, 'Saying hello');

  span.setAttributes({
    'http.method': 'GET',
    'http.route': '/api/hello',
    'user.name': name,
  });

  span.end();

  res.json({
    message: `Hello, ${name}!`,
    timestamp: new Date().toISOString(),
  });
});

// Counter endpoint using Redis
app.post('/api/counter', async (req, res) => {
  const tracer = trace.getTracer('example-app');
  const span = tracer.startSpan('handle-counter');

  try {
    const counterKey = req.body.key || 'default';

    span.setAttributes({
      'http.method': 'POST',
      'http.route': '/api/counter',
      'counter.key': counterKey,
    });

    req.log.info({ counterKey }, 'Incrementing counter');

    // Increment counter in Redis (this will be traced automatically)
    const value = await redisClient.incr(`counter:${counterKey}`);

    req.log.info({ counterKey, value }, 'Counter incremented');

    span.setAttributes({
      'counter.value': value,
    });

    span.end();

    res.json({
      key: counterKey,
      value: value,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    req.log.error({ err: error }, 'Failed to increment counter');
    span.recordException(error);
    span.end();
    res.status(500).json({ error: error.message });
  }
});

// Slow endpoint to demonstrate trace timing
app.get('/api/slow', async (req, res) => {
  const tracer = trace.getTracer('example-app');
  const span = tracer.startSpan('handle-slow-request');

  const delay = parseInt(req.query.delay || '1000', 10);

  req.log.info({ delay, endpoint: '/api/slow' }, 'Starting slow operation');

  span.setAttributes({
    'http.method': 'GET',
    'http.route': '/api/slow',
    'delay.ms': delay,
  });

  // Simulate slow operation
  await new Promise(resolve => setTimeout(resolve, delay));

  req.log.info({ delay }, 'Slow operation completed');

  span.end();

  res.json({
    message: 'Operation completed',
    delay: delay,
    timestamp: new Date().toISOString(),
  });
});

// Error endpoint to demonstrate error tracking
app.get('/api/error', (req, res) => {
  const tracer = trace.getTracer('example-app');
  const span = tracer.startSpan('handle-error');

  req.log.warn({ endpoint: '/api/error' }, 'Deliberately throwing error');

  span.setAttributes({
    'http.method': 'GET',
    'http.route': '/api/error',
  });

  const error = new Error('This is a deliberate error for testing');

  req.log.error({ err: error }, 'Error thrown');

  span.recordException(error);
  span.end();

  res.status(500).json({
    error: error.message,
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  req.log.warn({ path: req.path }, 'Route not found');
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  req.log.error({ err }, 'Unhandled error');
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(port, '0.0.0.0', () => {
  logger.info({ port }, `Server listening on port ${port}`);
  logger.info('Observability endpoints configured:');
  logger.info('  - Traces: Sending to OTLP endpoint');
  logger.info('  - Logs: JSON output to stdout (collected by Alloy)');
  logger.info('  - Metrics: Via Redis exporter');
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await redisClient.disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  await redisClient.disconnect();
  process.exit(0);
});
