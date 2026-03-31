'use strict';

const Anthropic = require('@anthropic-ai/sdk');
const config = require('../config/env');
const logger = require('../utils/logger');
const systemPrompt = require('../prompts/systemPrompt');

/** Cliente de Anthropic */
const anthropic = new Anthropic({ apiKey: config.claude.apiKey });

// Verificacion de API key al iniciar el servicio
const apiKey = config.claude.apiKey;
console.log('[Claude] API Key cargada:', apiKey ? `${apiKey.slice(0, 10)}...${apiKey.slice(-4)} (longitud: ${apiKey.length})` : 'NO ENCONTRADA / UNDEFINED');

/** Modelo de Claude a usar */
const MODEL = 'claude-sonnet-4-20250514';

/**
 * Espera N milisegundos.
 * @param {number} ms
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Divide un texto largo en fragmentos de maximo maxLength caracteres.
 * Corta en puntos, saltos de linea o espacios (nunca a media palabra).
 * @param {string} text - Texto a dividir
 * @param {number} [maxLength=1500]
 * @returns {string[]}
 */
function splitIntoMessages(text, maxLength) {
  if (!maxLength) maxLength = 1500;
  if (text.length <= maxLength) return [text];

  const messages = [];
  let remaining = text;
  const NL = String.fromCharCode(10);

  while (remaining.length > maxLength) {
    let cutAt = maxLength;
    const candidates = [
      remaining.lastIndexOf('.', maxLength),
      remaining.lastIndexOf(NL, maxLength),
      remaining.lastIndexOf(' ', maxLength),
    ].filter((pos) => pos > 0);

    if (candidates.length > 0) {
      cutAt = Math.max.apply(null, candidates) + 1;
    }

    messages.push(remaining.slice(0, cutAt).trim());
    remaining = remaining.slice(cutAt).trim();
  }

  if (remaining.length > 0) messages.push(remaining);
  return messages;
}

/**
 * Obtiene una respuesta de Claude para un mensaje de WhatsApp.
 * Incluye logica de reintentos (max 2) y manejo de errores.
 *
 * @param {Array<{role: string, content: string}>} conversationHistory - Historial previo
 * @param {string} userMessage - Nuevo mensaje del usuario
 * @returns {Promise<string[]>} Array de strings (uno o mas mensajes)
 */
async function getResponse(conversationHistory, userMessage) {
  const FALLBACK = 'En este momento no puedo atenderle. Por favor, intente de nuevo en unos minutos o dejenos su numero para comunicarnos con usted.';
  const MAX_RETRIES = 2;

  const messages = [...conversationHistory, { role: 'user', content: userMessage }];
  const limitedMessages = messages.slice(-20);

  for (let attempt = 1; attempt <= MAX_RETRIES + 1; attempt++) {
    try {
      logger.info('[Claude] Solicitud | Intento: ' + attempt + ' | Mensajes: ' + limitedMessages.length);

      const response = await anthropic.messages.create({
        model: MODEL,
        max_tokens: 500,
        temperature: 0.3,
        system: systemPrompt,
        messages: limitedMessages,
      });

      const rawText = response.content[0] && response.content[0].text ? response.content[0].text : FALLBACK;
      logger.info('[Claude] Respuesta OK | Caracteres: ' + rawText.length);

      const parts = splitIntoMessages(rawText);
      if (parts.length > 1) {
        logger.info('[Claude] Respuesta dividida en ' + parts.length + ' mensajes');
      }
      return parts;

    } catch (err) {
      console.error('[Claude] ERROR COMPLETO intento ' + attempt + ':');
      console.error('  message:', err.message);
      console.error('  status:', err.status);
      console.error('  error type:', err.error && err.error.type);
      console.error('  error message:', err.error && err.error.message);
      console.error('  headers:', err.headers);
      console.error('  stack:', err.stack);
      logger.error('[Claude] Error en intento ' + attempt, err);
      if (attempt <= MAX_RETRIES) {
        logger.info('[Claude] Reintentando en 1 segundo...');
        await sleep(1000);
      }
    }
  }

  logger.error('[Claude] Todos los reintentos fallaron. Usando fallback.');
  return [FALLBACK];
}

module.exports = { getResponse };
