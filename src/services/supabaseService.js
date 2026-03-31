'use strict';

const { createClient } = require('@supabase/supabase-js');
const config = require('../config/env');
const logger = require('../utils/logger');

/**
 * Cliente de Supabase inicializado con service_role key.
 * Esto le da acceso completo sin restricciones de RLS,
 * lo cual es correcto para un backend de servidor.
 */
const supabase = createClient(
  config.supabase.url,
  config.supabase.serviceRoleKey
);

/**
 * Guarda un mensaje (del usuario o del asistente) en la tabla conversations.
 * @param {string} phoneNumber - Número de teléfono del cliente (ej: "521234567890")
 * @param {string} role - Rol del mensaje: 'user' o 'assistant'
 * @param {string} text - Contenido del mensaje
 * @returns {Promise<object|null>} El registro guardado o null si hubo error
 */
async function saveMessage(phoneNumber, role, text) {
  try {
    const { data, error } = await supabase
      .from('conversations')
      .insert([
        {
          phone_number: phoneNumber,
          message_role: role,
          message_text: text,
        },
      ])
      .select()
      .single();

    if (error) {
      logger.error(`[Supabase] Error al guardar mensaje de ${phoneNumber}`, error);
      return null;
    }

    logger.info(`[Supabase] Mensaje guardado | Tel: ${phoneNumber} | Rol: ${role}`);
    return data;
  } catch (err) {
    logger.error('[Supabase] Error inesperado en saveMessage', err);
    return null;
  }
}

/**
 * Recupera el historial de conversación de un número telefónico.
 * Devuelve los mensajes ordenados del más antiguo al más reciente,
 * en el formato que espera la API de Claude: [{role, content}]
 * @param {string} phoneNumber - Número de teléfono del cliente
 * @param {number} [limit=20] - Cantidad máxima de mensajes a recuperar
 * @returns {Promise<Array<{role: string, content: string}>>} Historial formateado
 */
async function getConversationHistory(phoneNumber, limit = 20) {
  try {
    // Obtenemos los últimos N mensajes ordenados por fecha descendente
    const { data, error } = await supabase
      .from('conversations')
      .select('message_role, message_text, created_at')
      .eq('phone_number', phoneNumber)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      logger.error(`[Supabase] Error al recuperar historial de ${phoneNumber}`, error);
      return [];
    }

    if (!data || data.length === 0) {
      return [];
    }

    // Invertimos el orden para que quede cronológico (más antiguo primero)
    // y convertimos al formato {role, content} que espera Claude
    const history = data
      .reverse()
      .map((row) => ({
        role: row.message_role,
        content: row.message_text,
      }));

    logger.info(`[Supabase] Historial recuperado | Tel: ${phoneNumber} | ${history.length} mensajes`);
    return history;
  } catch (err) {
    logger.error('[Supabase] Error inesperado en getConversationHistory', err);
    return [];
  }
}

/**
 * Guarda un cliente en la tabla pending_contacts para seguimiento humano.
 * Se llama cuando el bot detecta que no puede resolver la consulta.
 * @param {string} phoneNumber - Número de teléfono del cliente
 * @param {string} reason - Motivo por el que necesita seguimiento humano
 * @returns {Promise<object|null>} El registro guardado o null si hubo error
 */
async function savePendingContact(phoneNumber, reason) {
  try {
    const { data, error } = await supabase
      .from('pending_contacts')
      .insert([
        {
          phone_number: phoneNumber,
          reason: reason,
          resolved: false,
        },
      ])
      .select()
      .single();

    if (error) {
      logger.error(`[Supabase] Error al guardar contacto pendiente ${phoneNumber}`, error);
      return null;
    }

    logger.warn(`[Supabase] Contacto pendiente registrado | Tel: ${phoneNumber} | Motivo: ${reason}`);
    return data;
  } catch (err) {
    logger.error('[Supabase] Error inesperado en savePendingContact', err);
    return null;
  }
}

/**
 * Elimina conversaciones antiguas para mantenimiento de la base de datos.
 * Útil para ejecutar periódicamente y evitar que la BD crezca indefinidamente.
 * @param {number} [daysOld=30] - Eliminar conversaciones de más de N días
 * @returns {Promise<number>} Cantidad de registros eliminados
 */
async function cleanOldConversations(daysOld = 30) {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const { data, error } = await supabase
      .from('conversations')
      .delete()
      .lt('created_at', cutoffDate.toISOString())
      .select();

    if (error) {
      logger.error('[Supabase] Error al limpiar conversaciones antiguas', error);
      return 0;
    }

    const count = data ? data.length : 0;
    logger.info(`[Supabase] Limpieza completada | Eliminados: ${count} mensajes con más de ${daysOld} días`);
    return count;
  } catch (err) {
    logger.error('[Supabase] Error inesperado en cleanOldConversations', err);
    return 0;
  }
}

module.exports = {
  saveMessage,
  getConversationHistory,
  savePendingContact,
  cleanOldConversations,
};
