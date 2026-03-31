# Confecciones Michel - Bot de WhatsApp con IA

Agente de inteligencia artificial para WhatsApp Business de **Confecciones Michel**, negocio de uniformes escolares en Teoman, Colima.

## Tecnologias

- **Node.js** (v18+) + **Express** - Servidor HTTP
- **WhatsApp Cloud API (Meta)** - Mensajeria
- **Claude API (Anthropic)** - Motor de IA (modelo: claude-sonnet-4-20250514)
- **Supabase** - Base de datos (historial de conversaciones)
- **Axios** - Peticiones HTTP a la API de WhatsApp

## Requisitos Previos

1. **Node.js 18 o superior** instalado
2. **Cuenta de Meta for Developers** con una app de WhatsApp Business configurada
3. **Proyecto en Supabase** (tier gratuito funciona)
4. **API Key de Anthropic** (console.anthropic.com)
5. **URL publica HTTPS** para el webhook (Railway, Render, Fly.io, VPS)

---

## Instalacion

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar variables de entorno

```bash
cp .env.example .env
# Edita .env con tus credenciales
```

### 3. Configurar la base de datos en Supabase

1. Ve a tu proyecto en supabase.com
2. Abre el **SQL Editor**
3. Copia y ejecuta el contenido de `scripts/setup-supabase.sql`
4. Verifica que se crearon las tablas `conversations` y `pending_contacts`

---

## Configurar el Webhook en Meta

### Paso 1: Exponer el servidor publicamente

Necesitas una URL HTTPS publica:
- **Railway/Render/Fly.io**: URL automatica al desplegar
- **Desarrollo local**: usa ngrok -> `ngrok http 3000`

### Paso 2: Configurar en Meta Developer Portal

1. Ve a developers.facebook.com > tu app > **WhatsApp** > **Configuration**
2. En **Webhook**, haz clic en **Edit**
3. Ingresa tu Callback URL: `https://tu-dominio.com/webhook`
4. Verify Token: el mismo valor que `WHATSAPP_WEBHOOK_VERIFY_TOKEN` en .env
5. Haz clic en **Verify and Save**
6. Suscribete al evento **messages** en Webhook Fields

---

## Ejecutar el Bot

```bash
# Desarrollo (auto-reload)
npm run dev

# Produccion
npm start
```

---

## Estructura del Proyecto

```
confecciones-michel-bot/
├── .env                          # Variables de entorno (NO subir a git)
├── .env.example                  # Plantilla de variables
├── package.json
├── src/
│   ├── index.js                  # Servidor Express
│   ├── config/env.js             # Carga variables de entorno
│   ├── routes/webhook.js         # GET y POST /webhook
│   ├── controllers/
│   │   └── messageController.js  # Logica principal
│   ├── services/
│   │   ├── whatsappService.js    # Enviar mensajes
│   │   ├── claudeService.js      # Llamadas a Claude
│   │   └── supabaseService.js    # Base de datos
│   ├── prompts/systemPrompt.js   # Conocimiento del negocio
│   └── utils/logger.js           # Logger con timestamps
└── scripts/setup-supabase.sql    # Migracion de BD
```

---

## Despliegue en Produccion

### Opcion A: Railway (recomendado)

```bash
# 1. Sube el codigo a GitHub
# 2. En railway.app: New Project > Deploy from GitHub repo
# 3. Agrega las variables de entorno en Settings > Variables
# 4. Railway genera URL: https://tu-app.up.railway.app
# 5. Configura webhook en Meta: https://tu-app.up.railway.app/webhook
```

### Opcion B: Render

```bash
# 1. Sube el codigo a GitHub
# 2. En render.com: New > Web Service > conecta tu repo
# 3. Build Command: npm install | Start Command: npm start
# 4. Agrega las variables de entorno
# 5. Configura webhook en Meta con tu URL de Render
```

### Opcion C: VPS (Ubuntu/Debian)

```bash
# Instalar Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Clonar y configurar
git clone <tu-repo> /var/www/confecciones-bot
cd /var/www/confecciones-bot && npm install
cp .env.example .env && nano .env

# Usar PM2 para mantener el proceso vivo
npm install -g pm2
pm2 start src/index.js --name "confecciones-bot"
pm2 save && pm2 startup

# Configurar Nginx como reverse proxy
sudo apt install nginx
# (Crear config en /etc/nginx/sites-available/)

# SSL gratuito con Let's Encrypt
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d tu-dominio.com
```

---

## Solucion de Problemas

**El webhook no verifica**: Verifica que el token en .env sea identico al de Meta Developer Portal.

**Los mensajes no llegan**: Verifica que este suscrito al evento `messages` en Webhook Fields.

**Error de Supabase**: Asegurate de usar `SUPABASE_SERVICE_ROLE_KEY` (no la anon key).

**Error de Claude**: Verifica la API key en console.anthropic.com y que tengas creditos.

**Respuestas lentas**: Normal (3-8 seg). Si supera 30s, el bot envia mensaje de error automaticamente.

---

## Mantenimiento

### Ver contactos pendientes de seguimiento

```sql
-- Ver pendientes
SELECT * FROM pending_contacts WHERE resolved = FALSE ORDER BY created_at DESC;

-- Marcar como resuelto
UPDATE pending_contacts SET resolved = TRUE WHERE id = 'uuid-aqui';
```

---

Desarrollado con Claude Code para Confecciones Michel, Teoman, Colima.
