'use strict';

const axios = require('axios');
const config = require('../config/env');
const logger = require('../utils/logger');

/**
 * URL base de la Graph API de Meta para WhatsApp Cloud.
 * v21.0 es la versión estable actual.
 */
const WA_API_URL = `https://graph.facebook.com/v21.0/${config.whatsapp.phoneNumberId}/messages`;

/**
 * Headers comunes para todas las peticiones a la API de WhatsApp.
 */
const WA_HEADERS = {
  Authorization: `Bearer ${config.whatsapp.accessToken}`,
  'Content-Type': 'application/json',
};

/**
 * Espera un número determinado de milisegundos.
 * @param {number} ms - Milisegundos a esperar
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Envía un mensaje de texto simple a un número de WhatsApp.
 * @param {string} to - Número de teléfono destino en formato internacional (ej: "521234567890")
 * @param {string} text - Texto del mensaje a enviar
 * @returns {Promise<object|null>} Respuesta de la API o null si hubo error
 */
async function sendTextMessage(to, text) {
  try {
    const payload = {
      messaging_product: 'whatsapp',
      to: to,
      type: 'text',
      text: { body: text },
    };

    const response = await axios.post(WA_API_URL, payload, {
      headers: WA_HEADERS,
      timeout: 15000, // 15 segundos de timeout
    });

    logger.info(`[WhatsApp] Mensaje enviado | Tel: ${to} | ID: ${response.data?.messages?.[0]?.id}`);
    return response.data;
  } catch (err) {
    // Log detallado del error para facilitar el debugging
    if (err.response) {
      logger.error(
        `[WhatsApp] Error al enviar mensaje a ${to} | Status: ${err.response.status}`,
        err.response.data
      );
    } else {
      logger.error(`[WhatsApp] Error de red al enviar mensaje a ${to}`, err);
    }
    return null;
  }
}

/**
 * Envía múltiples mensajes a un número, uno por uno con delay entre ellos.
 * Esto evita que lleguen todos al mismo tiempo y se vea como spam.
 * @param {string} to - Número de teléfono destino
 * @param {string[]} messagesArray - Array de strings, cada uno es un mensaje
 * @returns {Promise<void>}
 */
async function sendMultipleMessages(to, messagesArray) {
  for (let i = 0; i < messagesArray.length; i++) {
    await sendTextMessage(to, messagesArray[i]);

    // Esperar 1.5 segundos entre mensajes para que lleguen en orden
    // y no activen filtros anti-spam de WhatsApp
    if (i < messagesArray.length - 1) {
      await sleep(1500);
    }
  }
}

/**
 * Marca un mensaje como leído (muestra doble check azul al cliente).
 * Se llama tan pronto como recibimos el mensaje del usuario.
 * @param {string} messageId - ID del mensaje a marcar como leído
 * @returns {Promise<void>}
 */
async function markAsRead(messageId) {
  try {
    const payload = {
      messaging_product: 'whatsapp',
      status: 'read',
      message_id: messageId,
    };

    await axios.post(WA_API_URL, payload, {
      headers: WA_HEADERS,
      timeout: 10000,
    });

    logger.info(`[WhatsApp] Mensaje marcado como leído | ID: ${messageId}`);
  } catch (err) {
    // No es crítico si falla, solo loggeamos
    logger.warn(`[WhatsApp] No se pudo marcar como leído el mensaje ${messageId}`, err.message);
  }
}

module.exports = {
  sendTextMessage,
  sendMultipleMessages,
  markAsRead,
};
