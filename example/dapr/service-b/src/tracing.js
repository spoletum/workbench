const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-grpc');
const { Resource } = require('@opentelemetry/resources');
const { SemanticResourceAttributes } = require('@opentelemetry/semantic-conventions');
const grpc = require('@grpc/grpc-js');

// Get OTLP endpoint from environment or use default
const otlpEndpoint = process.env.OTEL_ENDPOINT || 'tempo:4317';

console.log(`[OpenTelemetry] Service B - Initializing with endpoint: ${otlpEndpoint}`);

// Configure the OTLP exporter with insecure credentials for local development
const traceExporter = new OTLPTraceExporter({
  url: `${otlpEndpoint}`,
  credentials: grpc.credentials.createInsecure(),
});

// Create OpenTelemetry SDK
const sdk = new NodeSDK({
  resource: new Resource({
    [SemanticResourceAttributes.SERVICE_NAME]: 'service-b',
    [SemanticResourceAttributes.SERVICE_VERSION]: '1.0.0',
    'service.namespace': 'dapr-example',
  }),
  traceExporter,
  instrumentations: [
    getNodeAutoInstrumentations({
      // Customize instrumentation settings
      '@opentelemetry/instrumentation-http': {
        enabled: true,
      },
      '@opentelemetry/instrumentation-express': {
        enabled: true,
      },
    }),
  ],
});

// Start the SDK
sdk.start();

console.log('[OpenTelemetry] Service B SDK started successfully');

// Graceful shutdown
process.on('SIGTERM', () => {
  sdk
    .shutdown()
    .then(() => console.log('[OpenTelemetry] Service B SDK shut down successfully'))
    .catch((error) => console.log('[OpenTelemetry] Error shutting down SDK', error))
    .finally(() => process.exit(0));
});
