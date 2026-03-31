'use strict';

/**
 * Punto de entrada del bot de WhatsApp de Confecciones Michel.
 * Inicializa Express, monta las rutas y arranca el servidor HTTP.
 */

// Cargar y validar variables de entorno PRIMERO (falla rapido si falta alguna)
const config = require('./config/env');
const logger = require('./utils/logger');

const express = require('express');
const webhookRouter = require('./routes/webhook');

const app = express();

// Parsear JSON del body (necesario para recibir webhooks de WhatsApp)
app.use(express.json());

/**
 * GET /
 * Health check raiz: verifica que el servidor esta vivo.
 * Util para servicios de monitoreo.
 */
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Confecciones Michel WhatsApp Bot',
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /health
 * Health check alternativo (Railway, Render, Fly.io lo usan para saber si el servicio esta saludable).
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Confecciones Michel WhatsApp Bot',
    timestamp: new Date().toISOString(),
  });
});

// Montar las rutas del webhook de WhatsApp en /webhook
app.use('/webhook', webhookRouter);

// Manejar rutas no encontradas
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// Iniciar servidor
const PORT = config.server.port;
app.listen(PORT, () => {
  logger.info('=====================================');
  logger.info(' Bot de Confecciones Michel ACTIVO  ');
  logger.info(' Puerto: ' + PORT);
  logger.info(' Webhook: POST /webhook');
  logger.info(' Health:  GET  /health');
  logger.info('=====================================');
});

module.exports = app;
