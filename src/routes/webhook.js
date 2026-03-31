'use strict';

/**
 * Rutas del webhook de WhatsApp.
 * GET /webhook  - Verificacion del webhook por Meta (configuracion inicial)
 * POST /webhook - Mensajes entrantes de clientes en tiempo real
 */

const express = require('express');
const router = express.Router();
const { handleIncomingMessage } = require('../controllers/messageController');
const config = require('../config/env');
const logger = require('../utils/logger');

/**
 * GET /webhook
 * Meta llama a esta ruta UNA SOLA VEZ al configurar el webhook para verificarlo.
 * Compara hub.verify_token con WHATSAPP_WEBHOOK_VERIFY_TOKEN y responde con hub.challenge.
 */
router.get('/', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  logger.info('[Webhook] Verificacion recibida | Mode: ' + mode);

  if (mode === 'subscribe' && token === config.whatsapp.webhookVerifyToken) {
    logger.info('[Webhook] Verificacion exitosa');
    return res.status(200).send(challenge);
  }

  logger.warn('[Webhook] Verificacion fallida: token incorrecto');
  return res.sendStatus(403);
});

/**
 * POST /webhook
 * Meta envia aqui todos los mensajes y eventos de WhatsApp.
 * SIEMPRE debe responder 200 rapidamente (lo hace el controlador internamente).
 */
router.post('/', handleIncomingMessage);

module.exports = router;
