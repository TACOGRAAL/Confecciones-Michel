'use strict';

/**
 * Controlador principal de mensajes de WhatsApp.
 * Logica: recibir mensaje, historial, Claude, responder al cliente.
 */

const whatsappService = require('../services/whatsappService');
const claudeService = require('../services/claudeService');
const supabaseService = require('../services/supabaseService');
const logger = require('../utils/logger');

const processedMessages = new Map();
const rateLimits = new Map();
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW = 60000;
const MESSAGE_TTL = 300000;
const CLAUDE_TIMEOUT = 30000;

function cleanExpiredMessages() {
  const now = Date.now();
  for (const [id, ts] of processedMessages.entries()) {
    if (now - ts > MESSAGE_TTL) processedMessages.delete(id);
  }
}
setInterval(cleanExpiredMessages, MESSAGE_TTL);

function isRateLimited(phoneNumber) {
  const now = Date.now();
  const r = rateLimits.get(phoneNumber);
  if (!r || now - r.windowStart > RATE_LIMIT_WINDOW) {
    rateLimits.set(phoneNumber, { count: 1, windowStart: now });
    return false;
  }
  r.count++;
  if (r.count > RATE_LIMIT_MAX) {
    logger.warn('[RateLimit] Limite excedido | Tel: ' + phoneNumber);
    return true;
  }
  return false;
}

function normalizeMexicanPhone(phone) {
  // 521XXXXXXXXXX (13 dígitos) → 52XXXXXXXXXX (12 dígitos)
  if (/^521\d{10}$/.test(phone)) {
    return '52' + phone.slice(3);
  }
  return phone;
}

function extractMessageData(body) {
  try {
    const value = body?.entry?.[0]?.changes?.[0]?.value;
    if (value?.statuses) return null;
    const message = value?.messages?.[0];
    if (!message) return null;
    const contact = value?.contacts?.[0];
    return {
      messageId: message.id,
      phoneNumber: normalizeMexicanPhone(message.from),
      messageType: message.type,
      messageText: message.text?.body || null,
      senderName: contact?.profile?.name || message.from,
    };
  } catch (err) {
    logger.error('[Controller] Error extrayendo datos', err);
    return null;
  }
}

function requiresHumanFollowUp(text) {
  const triggers = [
    'dejenos su nombre y numero',
    'dejen su nombre y numero',
    'comunicarnos con usted',
    'contactarlo lo antes',
    'comunico con nuestro equipo',
    'numero telefonico para contactarlo',
  ];
  return triggers.some((t) => text.toLowerCase().includes(t));
}

async function handleIncomingMessage(req, res) {
  res.sendStatus(200);
  try {
    const msgData = extractMessageData(req.body);
    if (!msgData) return;

    const { messageId, phoneNumber, messageType, messageText, senderName } = msgData;
    logger.info('[Controller] Recibido | Tel: ' + phoneNumber + ' | Tipo: ' + messageType);

    whatsappService.markAsRead(messageId).catch(() => {});

    if (processedMessages.has(messageId)) {
      logger.warn('[Controller] Duplicado ignorado | ID: ' + messageId);
      return;
    }
    processedMessages.set(messageId, Date.now());

    if (isRateLimited(phoneNumber)) {
      await whatsappService.sendTextMessage(
        phoneNumber,
        'Por favor espere un momento, estoy procesando sus mensajes anteriores. 😊'
      );
      return;
    }

    if (messageType !== 'text') {
      await whatsappService.sendTextMessage(
        phoneNumber,
        'Disculpe, por el momento solo puedo atender mensajes de texto. ¿En qué puedo ayudarle? 😊'
      );
      return;
    }

    if (!messageText || !messageText.trim()) return;

    logger.info('[Controller] Procesando de ' + senderName + ': ' + messageText.substring(0, 60));

    await supabaseService.saveMessage(phoneNumber, 'user', messageText);
    const history = await supabaseService.getConversationHistory(phoneNumber, 20);

    let claudeResponse;
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), CLAUDE_TIMEOUT)
    );
    try {
      claudeResponse = await Promise.race([claudeService.getResponse(history, messageText), timeoutPromise]);
    } catch (err) {
      logger.error('[Controller] Timeout/error Claude', err.message);
      claudeResponse = ['En este momento no puedo atenderle. Por favor intente de nuevo en unos minutos. 🙏'];
    }

    const fullText = claudeResponse.join(' ');
    await supabaseService.saveMessage(phoneNumber, 'assistant', fullText);

    if (requiresHumanFollowUp(fullText)) {
      await supabaseService.savePendingContact(phoneNumber, 'No resuelto: ' + messageText.substring(0, 100));
      logger.warn('[Controller] Contacto pendiente: ' + phoneNumber);
    }

    await whatsappService.sendMultipleMessages(phoneNumber, claudeResponse);
    logger.info('[Controller] Enviado a ' + phoneNumber + ' | ' + claudeResponse.length + ' partes');

  } catch (err) {
    logger.error('[Controller] Error fatal', err);
    try {
      const phone = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0]?.from;
      if (phone) {
        await whatsappService.sendTextMessage(phone, 'Disculpe, tuve un problema técnico. Por favor intente de nuevo. 🙏');
      }
    } catch (_) {}
  }
}

module.exports = { handleIncomingMessage };
