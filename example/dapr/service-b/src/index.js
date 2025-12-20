// Initialize tracing first
require('./tracing');

const express = require('express');
const pino = require('pino');
const pinoHttp = require('pino-http');
const { trace } = require('@opentelemetry/api');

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

// Initialize Express app
const app = express();
const port = process.env.PORT || 8081;

// Add request logging middleware
app.use(pinoHttp({ logger }));

// Middleware to parse JSON
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    service: 'service-b',
    status: 'healthy', 
    timestamp: new Date().toISOString() 
  });
});

// Root endpoint
app.get('/', (req, res) => {
  req.log.info({ service: 'service-b', endpoint: '/' }, 'Handling root request');
  
  res.json({
    service: 'service-b',
    message: 'Welcome to Service B',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      process: '/api/process',
      validate: '/api/validate',
    },
  });
});

// Process endpoint - called by Service A via Dapr
app.post('/api/process', async (req, res) => {
  const tracer = trace.getTracer('service-b');
  const span = tracer.startSpan('process-request');
  
  try {
    const { message, from, timestamp, orderId, items, action } = req.body;
    
    req.log.info({ 
      from,
      message,
      orderId,
      action,
      receivedAt: new Date().toISOString(),
      originalTimestamp: timestamp 
    }, 'Processing request from Service A');

    span.setAttributes({
      'request.from': from || 'unknown',
      'request.message': message || 'none',
      'request.action': action || 'process',
    });

    if (orderId) {
      span.setAttributes({
        'order.id': orderId,
        'order.item_count': items ? items.length : 0,
      });
    }

    // Simulate some processing work
    const processingSpan = tracer.startSpan('business-logic', {
      parent: span,
    });

    await new Promise(resolve => setTimeout(resolve, Math.random() * 100 + 50));

    processingSpan.setAttributes({
      'processing.duration_ms': Math.floor(Math.random() * 100 + 50),
    });
    processingSpan.end();

    const response = {
      service: 'service-b',
      processedBy: 'service-b',
      status: 'success',
      receivedMessage: message,
      receivedFrom: from,
      processedAt: new Date().toISOString(),
    };

    if (orderId) {
      response.orderId = orderId;
      response.itemsProcessed = items ? items.length : 0;
    }

    req.log.info({ 
      response,
      processingCompleted: true 
    }, 'Request processed successfully');

    span.setAttributes({
      'response.status': 'success',
    });
    span.end();

    res.json(response);

  } catch (error) {
    req.log.error({ err: error }, 'Error processing request');
    
    span.recordException(error);
    span.setAttributes({
      'error': true,
      'error.message': error.message,
    });
    span.end();

    res.status(500).json({
      service: 'service-b',
      error: 'Processing failed',
      details: error.message,
    });
  }
});

// Validate endpoint - validates orders
app.post('/api/validate', async (req, res) => {
  const tracer = trace.getTracer('service-b');
  const span = tracer.startSpan('validate-order');
  
  try {
    const { orderId, items, action } = req.body;
    
    req.log.info({ 
      orderId,
      itemCount: items ? items.length : 0,
      action 
    }, 'Validating order');

    span.setAttributes({
      'order.id': orderId,
      'order.item_count': items ? items.length : 0,
      'validation.action': action || 'validate',
    });

    // Simulate validation logic
    const validationSpan = tracer.startSpan('run-validation-rules', {
      parent: span,
    });

    await new Promise(resolve => setTimeout(resolve, Math.random() * 50 + 25));

    // Simple validation: reject if more than 100 items
    const isValid = items && items.length > 0 && items.length <= 100;
    const reason = !isValid ? 
      (items.length === 0 ? 'No items in order' : 'Too many items (max 100)') : 
      'Valid';

    validationSpan.setAttributes({
      'validation.result': isValid,
      'validation.reason': reason,
    });
    validationSpan.end();

    req.log.info({ 
      orderId,
      valid: isValid,
      reason 
    }, 'Validation completed');

    span.setAttributes({
      'validation.result': isValid,
    });
    span.end();

    res.json({
      service: 'service-b',
      action: 'validate',
      orderId,
      valid: isValid,
      reason,
      validatedAt: new Date().toISOString(),
    });

  } catch (error) {
    req.log.error({ err: error }, 'Error validating order');
    
    span.recordException(error);
    span.setAttributes({
      'error': true,
      'error.message': error.message,
    });
    span.end();

    res.status(500).json({
      service: 'service-b',
      error: 'Validation failed',
      details: error.message,
    });
  }
});

// Start the server
app.listen(port, () => {
  logger.info({ port, service: 'service-b' }, 'Service B started');
  console.log(`Service B listening on port ${port}`);
});

// Graceful shutdown
const shutdown = (signal) => {
  logger.info({ signal }, 'Shutting down Service B');
  process.exit(0);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
