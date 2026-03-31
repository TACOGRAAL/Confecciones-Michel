-- ============================================================
-- Script de configuración de Supabase para Confecciones Michel
-- Ejecutar este SQL en el SQL Editor de tu proyecto Supabase
-- ============================================================

-- -------------------------------------------------------
-- TABLA: conversations
-- Guarda el historial completo de conversaciones por número
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS conversations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    phone_number VARCHAR(20) NOT NULL,
    message_role VARCHAR(10) NOT NULL CHECK (message_role IN ('user', 'assistant')),
    message_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índice para búsquedas rápidas por número de teléfono
CREATE INDEX IF NOT EXISTS idx_conversations_phone ON conversations(phone_number);

-- Índice para ordenar por fecha (más reciente primero)
CREATE INDEX IF NOT EXISTS idx_conversations_created ON conversations(created_at DESC);

-- -------------------------------------------------------
-- TABLA: pending_contacts
-- Registra clientes que necesitan seguimiento humano
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS pending_contacts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    phone_number VARCHAR(20) NOT NULL,
    reason TEXT NOT NULL,
    resolved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índice para filtrar por estado de resolución
CREATE INDEX IF NOT EXISTS idx_pending_resolved ON pending_contacts(resolved);

-- -------------------------------------------------------
-- SEGURIDAD: Row Level Security (RLS)
-- -------------------------------------------------------

-- Habilitar RLS en ambas tablas
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE pending_contacts ENABLE ROW LEVEL SECURITY;

-- Política para service_role: acceso total desde el backend
-- (el backend usa SUPABASE_SERVICE_ROLE_KEY, no la anon key)
CREATE POLICY "Service role full access conversations"
    ON conversations FOR ALL
    USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access pending_contacts"
    ON pending_contacts FOR ALL
    USING (true) WITH CHECK (true);

-- -------------------------------------------------------
-- VERIFICACIÓN: Confirmar que las tablas se crearon bien
-- -------------------------------------------------------
SELECT 
    table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name IN ('conversations', 'pending_contacts')
ORDER BY table_name, ordinal_position;
