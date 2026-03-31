'use strict';

// Carga las variables de entorno desde el archivo .env
require('dotenv').config();

/**
 * Variables de entorno requeridas para que el bot funcione.
 * Si alguna falta, el servidor no arrancara.
 */
const REQUIRED_VARS = [
  'WHATSAPP_PHONE_NUMBER_ID',
  'WHATSAPP_ACCESS_TOKEN',
  'WHATSAPP_WEBHOOK_VERIFY_TOKEN',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'CLAUDE_API_KEY',
];

/**
 * Valida que todas las variables criticas esten definidas.
 * Lanza un error detallado si falta alguna.
 */
function validateEnv() {
  const missing = REQUIRED_VARS.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    const nl = String.fromCharCode(10);
    throw new Error(
      '[CONFIG] Variables de entorno faltantes:' + nl +
      missing.map((v) => '  - ' + v).join(nl) +
      nl + nl + 'Revisa tu archivo .env y agrega los valores correspondientes.'
    );
  }
}

// Ejecutar validacion al cargar el modulo
validateEnv();

/**
 * Objeto de configuracion centralizado.
 * Importa este modulo en lugar de usar process.env directamente.
 */
const config = {
  whatsapp: {
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
    webhookVerifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN,
  },
  supabase: {
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  },
  claude: {
    apiKey: process.env.CLAUDE_API_KEY,
  },
  server: {
    port: parseInt(process.env.PORT || '3000', 10),
  },
};

module.exports = config;
