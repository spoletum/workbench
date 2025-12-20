// Initialize tracing first
require('./tracing');

const express = require('express');
const pino = require('pino');
const pinoHttp = require('pino-http');
const { DaprClient } = require('@dapr/dapr');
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

// Initialize Dapr client
const daprHost = process.env.DAPR_HOST || 'localhost';
const daprPort = process.env.DAPR_HTTP_PORT || '3500';
const daprClient = new DaprClient({ daprHost, daprPort });

// Initialize Express app
const app = express();
const port = process.env.PORT || 8080;

// Add request logging middleware
app.use(pinoHttp({ logger }));

// Middleware to parse JSON
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    service: 'service-a',
    status: 'healthy', 
    timestamp: new Date().toISOString() 
  });
});

// Root endpoint
app.get('/', (req, res) => {
  req.log.info({ service: 'service-a', endpoint: '/' }, 'Handling root request');
  
  res.json({
    service: 'service-a',
    message: 'Welcome to Service A',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      callServiceB: '/api/call-service-b',
      processOrder: '/api/process-order',
    },
  });
});

// Endpoint that calls Service B via Dapr service invocation
app.get('/api/call-service-b', async (req, res) => {
  const tracer = trace.getTracer('service-a');
  const span = tracer.startSpan('call-service-b');
  
  try {
    const message = req.query.message || 'Hello from Service A';
    
    req.log.info({ 
      message,
      targetService: 'service-b',
      method: 'dapr-sdk-invocation' 
    }, 'Calling Service B via Dapr SDK');

    span.setAttributes({
      'dapr.app_id': 'service-b',
      'dapr.method': 'api/process',
      'message': message,
    });

    // Call Service B using Dapr SDK
    const payload = {
      message,
      from: 'service-a',
      timestamp: new Date().toISOString(),
    };

    const response = await daprClient.invoker.invoke(
      'service-b',
      'api/process',
      'POST',
      payload
    );

    req.log.info({ 
      response,
    }, 'Received response from Service B');

    span.setAttributes({
      'response.processed_by': response.processedBy,
    });

    span.end();

    res.json({
      service: 'service-a',
      action: 'called-service-b',
      request: {
        message,
        sentAt: new Date().toISOString(),
      },
      response,
    });

  } catch (error) {
    req.log.error({ err: error }, 'Error calling Service B');
    
    span.recordException(error);
    span.setAttributes({
      'error': true,
      'error.message': error.message,
    });
    span.end();

    res.status(500).json({
      service: 'service-a',
      error: 'Failed to call Service B',
      details: error.message,
    });
  }
});

// More complex endpoint that demonstrates chained operations
app.post('/api/process-order', async (req, res) => {
  const tracer = trace.getTracer('service-a');
  const span = tracer.startSpan('process-order');
  
  try {
    const { orderId, items } = req.body;
    
    if (!orderId || !items) {
      span.setAttributes({ 'error': true, 'error.type': 'validation' });
      span.end();
      return res.status(400).json({
        service: 'service-a',
        error: 'Missing orderId or items',
      });
    }

    req.log.info({ 
      orderId,
      itemCount: items.length 
    }, 'Processing order');

    span.setAttributes({
      'order.id': orderId,
      'order.item_count': items.length,
    });

    // Step 1: Validate order with Service B
    const validateSpan = tracer.startSpan('validate-order', {
      parent: span,
    });

    const validateResponse = await daprClient.invoker.invoke(
      'service-b',
      'api/validate',
      'POST',
      {
        orderId,
        items,
        action: 'validate',
      }
    );

    validateSpan.setAttributes({
      'validation.result': validateResponse.valid,
    });
    validateSpan.end();

    if (!validateResponse.valid) {
      req.log.warn({ orderId }, 'Order validation failed');
      span.setAttributes({ 'order.valid': false });
      span.end();
      
      return res.status(400).json({
        service: 'service-a',
        action: 'process-order',
        status: 'rejected',
        reason: validateResponse.reason,
      });
    }

    // Step 2: Process order with Service B
    const processSpan = tracer.startSpan('send-for-processing', {
      parent: span,
    });

    const processResponse = await daprClient.invoker.invoke(
      'service-b',
      'api/process',
      'POST',
      {
        orderId,
        items,
        action: 'process',
        validatedAt: validateResponse.validatedAt,
      }
    );

    processSpan.setAttributes({
      'process.status': processResponse.status,
    });
    processSpan.end();

    req.log.info({ 
      orderId,
      status: processResponse.status 
    }, 'Order processed successfully');

    span.setAttributes({
      'order.status': processResponse.status,
      'order.valid': true,
    });
    span.end();

    res.json({
      service: 'service-a',
      action: 'process-order',
      orderId,
      status: 'completed',
      validation: validateResponse,
      processing: processResponse,
      completedAt: new Date().toISOString(),
    });

  } catch (error) {
    req.log.error({ err: error }, 'Error processing order');
    
    span.recordException(error);
    span.setAttributes({
      'error': true,
      'error.message': error.message,
    });
    span.end();

    res.status(500).json({
      service: 'service-a',
      error: 'Failed to process order',
      details: error.message,
    });
  }
});

// Start the server
app.listen(port, () => {
  logger.info({ port, service: 'service-a', daprHost, daprPort }, 'Service A started');
  console.log(`Service A listening on port ${port}`);
  console.log(`Dapr SDK configured for ${daprHost}:${daprPort}`);
});

// Graceful shutdown
const shutdown = (signal) => {
  logger.info({ signal }, 'Shutting down Service A');
  process.exit(0);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
