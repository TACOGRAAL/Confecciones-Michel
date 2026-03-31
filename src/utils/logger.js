'use strict';

/**
 * Logger simple con timestamps y niveles de severidad.
 * Imprime en formato: [YYYY-MM-DD HH:mm:ss] [NIVEL] mensaje
 * No requiere librerías externas.
 */

/**
 * Genera el timestamp actual en formato legible.
 * @returns {string} Timestamp formateado
 */
function getTimestamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');

  const year = now.getFullYear();
  const month = pad(now.getMonth() + 1);
  const day = pad(now.getDate());
  const hours = pad(now.getHours());
  const minutes = pad(now.getMinutes());
  const seconds = pad(now.getSeconds());

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

/**
 * Formatea y escribe un mensaje de log.
 * @param {string} level - Nivel del log (INFO, ERROR, WARN)
 * @param {string} message - Mensaje a registrar
 * @param {any} [data] - Datos adicionales opcionales
 */
function log(level, message, data) {
  const timestamp = getTimestamp();
  const prefix = `[${timestamp}] [${level}]`;

  if (data !== undefined) {
    // Si hay datos adicionales, imprimirlos en la siguiente línea
    console.log(`${prefix} ${message}`);
    if (data instanceof Error) {
      console.log(`${prefix} Error: ${data.message}`);
      if (data.stack) console.log(data.stack);
    } else {
      console.log(`${prefix}`, data);
    }
  } else {
    console.log(`${prefix} ${message}`);
  }
}

const logger = {
  /**
   * Registra información general del sistema.
   * @param {string} message
   * @param {any} [data]
   */
  info: (message, data) => log('INFO ', message, data),

  /**
   * Registra advertencias (situaciones inesperadas pero no fatales).
   * @param {string} message
   * @param {any} [data]
   */
  warn: (message, data) => log('WARN ', message, data),

  /**
   * Registra errores del sistema.
   * @param {string} message
   * @param {any} [data]
   */
  error: (message, data) => log('ERROR', message, data),
};

module.exports = logger;
