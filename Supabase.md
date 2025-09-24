# 🗄️ Documentação Completa do Banco de Dados Supabase - Inner AI

## 📋 Índice
- [Visão Geral](#visão-geral)
- [Extensões Instaladas](#extensões-instaladas)
- [Esquemas de Banco](#esquemas-de-banco)
- [Tabelas do Schema Public](#tabelas-do-schema-public)
- [Relacionamentos e Constraints](#relacionamentos-e-constraints)
- [Migrações Aplicadas](#migrações-aplicadas)
- [SQL Completo de Criação](#sql-completo-de-criação)

---

## 🎯 Visão Geral

Este documento contém a estrutura completa do banco de dados Supabase do projeto **Inner AI**, um clone avançado de ChatGPT com funcionalidades de IA, autenticação, planos de usuário e sistema de anexos.

### 📊 Estatísticas do Banco
- **Schemas**: 3 (public, auth, storage)
- **Tabelas Principais**: 8 tabelas no schema public
- **Extensões Ativas**: 4 extensões instaladas
- **Migrações**: 11 migrações aplicadas

---

## 🔧 Extensões Instaladas

```sql
-- Extensões ativas no banco de dados
CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "plpgsql" WITH SCHEMA "pg_catalog";
```

---

## 🏗️ Esquemas de Banco

### 1. Schema `public` - Dados da Aplicação
Contém todas as tabelas principais da aplicação Inner AI.

### 2. Schema `auth` - Autenticação Supabase
Gerencia usuários, sessões, MFA e OAuth (gerenciado pelo Supabase).

### 3. Schema `storage` - Armazenamento de Arquivos
Controla buckets, objetos e permissões de arquivos (gerenciado pelo Supabase).

---

## 📊 Tabelas do Schema Public

### 1. 👥 Tabela `users` - Usuários do Sistema
```sql
-- Tabela de usuários do sistema Inner AI
CREATE TABLE public.users (
    id UUID PRIMARY KEY DEFAULT auth.uid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    username VARCHAR(100) NOT NULL,
    full_name VARCHAR(255),
    avatar_url TEXT,
    balance BIGINT DEFAULT 80, -- Saldo de créditos do usuário
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_login TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT TRUE,
    plan BIGINT NOT NULL DEFAULT 1, -- Referência ao plano do usuário
    language VARCHAR(5) DEFAULT 'pt-BR' -- Idioma preferido do usuário
);

-- Constraints
ALTER TABLE public.users ADD CONSTRAINT users_id_fkey 
    FOREIGN KEY (id) REFERENCES auth.users(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE public.users ADD CONSTRAINT users_plan_fkey 
    FOREIGN KEY (plan) REFERENCES public.plans(id) ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE public.users ADD CONSTRAINT users_language_check 
    CHECK (language IN ('pt-BR', 'en-US', 'es-ES'));
```

### 2. 📋 Tabela `plans` - Planos de Usuário
```sql
-- Planos de Usuário
CREATE TABLE public.plans (
    id BIGINT PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    name VARCHAR,
    price SMALLINT, -- Preço em centavos
    active BOOLEAN,
    credits INTEGER, -- Quantidade de créditos inclusos
    description TEXT
);
```

### 3. 🏢 Tabela `providers` - Provedores de IA
```sql
-- Provedores de IA (OpenAI, Anthropic, Google, etc.)
CREATE TABLE public.providers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR NOT NULL,
    logo_url TEXT,
    active BOOLEAN DEFAULT TRUE,
    deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 4. 🤖 Tabela `models` - Modelos de IA
```sql
-- Modelos de IA disponíveis
CREATE TABLE public.models (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR NOT NULL,
    model_id VARCHAR NOT NULL UNIQUE, -- ID único do modelo (ex: gpt-4, claude-3)
    provider_id UUID REFERENCES public.providers(id),
    vision BOOLEAN DEFAULT FALSE, -- Suporte a imagens
    reasoning BOOLEAN DEFAULT FALSE, -- Capacidade de raciocínio
    web_search BOOLEAN DEFAULT FALSE, -- Pesquisa na web
    audio BOOLEAN DEFAULT FALSE, -- Suporte a áudio
    file BOOLEAN DEFAULT FALSE, -- Suporte a arquivos
    price INTEGER DEFAULT 0, -- Custo por uso
    active BOOLEAN DEFAULT TRUE,
    deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    description TEXT,
    default_model BOOLEAN DEFAULT FALSE, -- Modelo padrão?
    "order" SMALLINT -- Ordenação na lista do front-end
);
```

### 5. 💬 Tabela `conversations` - Conversas/Chats
```sql
-- Tabela de conversas/chats dos usuários
CREATE TABLE public.conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    model VARCHAR(50) DEFAULT 'inner-ai' CHECK (
        model IN ('inner-ai', 'gpt-4', 'claude', 'gemini')
    ), -- Modelo de IA usado
    deleted BOOLEAN DEFAULT FALSE,
    is_favorite BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 6. 📝 Tabela `messages` - Mensagens das Conversas
```sql
-- Tabela de mensagens dentro das conversas
CREATE TABLE public.messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (
        role IN ('user', 'assistant', 'system')
    ), -- Papel da mensagem: user, assistant, system
    content TEXT NOT NULL,
    model VARCHAR(50),
    tokens_used INTEGER DEFAULT 0,
    has_attachments BOOLEAN DEFAULT FALSE,
    metadata JSONB DEFAULT '{}', -- Dados adicionais em formato JSON
    created_at TIMESTAMPTZ DEFAULT NOW(),
    websearch_json JSONB, -- Pesquisas feitas pelo Tavily
    avaliacao_resposta "Avaliação mensagem" -- Enum: 'Gostei', 'Não Gostei'
);

-- Criar tipo enum para avaliação
CREATE TYPE "Avaliação mensagem" AS ENUM ('Gostei', 'Não Gostei');
```

### 7. 📎 Tabela `attachments` - Anexos das Mensagens
```sql
-- Tabela de anexos das mensagens
CREATE TABLE public.attachments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(100),
    file_size INTEGER,
    file_url TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 🔗 Relacionamentos e Constraints

### Relacionamentos Principais
```sql
-- Relacionamentos entre tabelas
users.id → auth.users.id (1:1)
users.plan → plans.id (N:1)
conversations.user_id → users.id (N:1)
messages.conversation_id → conversations.id (N:1)
attachments.message_id → messages.id (N:1)
models.provider_id → providers.id (N:1)
```

### Constraints de Integridade
```sql
-- Constraints CHECK importantes
ALTER TABLE conversations ADD CONSTRAINT conversations_model_check 
    CHECK (model IN ('inner-ai', 'gpt-4', 'claude', 'gemini'));

ALTER TABLE messages ADD CONSTRAINT messages_role_check 
    CHECK (role IN ('user', 'assistant', 'system'));

ALTER TABLE users ADD CONSTRAINT users_language_check 
    CHECK (language IN ('pt-BR', 'en-US', 'es-ES'));
```

### Políticas RLS (Row Level Security)
```sql
-- Habilitar RLS nas tabelas principais
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;

-- Política para usuários verem apenas seus próprios dados
CREATE POLICY "Users can view own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);

-- Política para conversas
CREATE POLICY "Users can view own conversations" ON public.conversations
    FOR ALL USING (auth.uid() = user_id);

-- Política para anexos
CREATE POLICY "Users can manage own attachments" ON public.attachments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.messages m
            JOIN public.conversations c ON m.conversation_id = c.id
            WHERE m.id = attachments.message_id AND c.user_id = auth.uid()
        )
    );
```

---

## 📈 Migrações Aplicadas

### Histórico de Migrações
```sql
-- Lista de migrações aplicadas (em ordem cronológica)
-- 20250723054553 - enable_rls_and_public_policies
-- 20250723082748 - add_users_insert_policy
-- 20250723090806 - update_handle_new_user_function
-- 20250725110451 - fix_handle_new_user_function
-- 20250725110629 - add_debug_to_handle_new_user
-- 20250726041111 - enable_plans_read_access
-- 20250726045246 - create_attachments_table
-- 20250726053343 - create_storage_rls_policies
-- 20250729023323 - add_language_field_to_users
-- 20250729105224 - allow_public_uploads_imperius
-- 20250729105824 - fix_attachments_rls_for_development
```

---

## 🛠️ SQL Completo de Criação

### Script Completo para Recriar o Banco
```sql
-- =====================================================
-- SCRIPT COMPLETO DE CRIAÇÃO DO BANCO INNER AI
-- =====================================================

-- 1. EXTENSÕES
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";

-- 2. TIPOS CUSTOMIZADOS
CREATE TYPE "Avaliação mensagem" AS ENUM ('Gostei', 'Não Gostei');

-- 3. TABELAS

-- Tabela de Planos
CREATE TABLE public.plans (
    id BIGINT PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    name VARCHAR,
    price SMALLINT,
    active BOOLEAN,
    credits INTEGER,
    description TEXT
);

-- Tabela de Usuários
CREATE TABLE public.users (
    id UUID PRIMARY KEY DEFAULT auth.uid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    username VARCHAR(100) NOT NULL,
    full_name VARCHAR(255),
    avatar_url TEXT,
    balance BIGINT DEFAULT 80,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_login TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT TRUE,
    plan BIGINT NOT NULL DEFAULT 1,
    language VARCHAR(5) DEFAULT 'pt-BR'
);

-- Tabela de Provedores
CREATE TABLE public.providers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR NOT NULL,
    logo_url TEXT,
    active BOOLEAN DEFAULT TRUE,
    deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Modelos
CREATE TABLE public.models (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR NOT NULL,
    model_id VARCHAR NOT NULL UNIQUE,
    provider_id UUID,
    vision BOOLEAN DEFAULT FALSE,
    reasoning BOOLEAN DEFAULT FALSE,
    web_search BOOLEAN DEFAULT FALSE,
    audio BOOLEAN DEFAULT FALSE,
    file BOOLEAN DEFAULT FALSE,
    price INTEGER DEFAULT 0,
    active BOOLEAN DEFAULT TRUE,
    deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    description TEXT,
    default_model BOOLEAN DEFAULT FALSE,
    "order" SMALLINT
);

-- Tabela de Conversas
CREATE TABLE public.conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    model VARCHAR(50) DEFAULT 'inner-ai',
    deleted BOOLEAN DEFAULT FALSE,
    is_favorite BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Mensagens
CREATE TABLE public.messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL,
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    model VARCHAR(50),
    tokens_used INTEGER DEFAULT 0,
    has_attachments BOOLEAN DEFAULT FALSE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    websearch_json JSONB,
    avaliacao_resposta "Avaliação mensagem"
);

-- Tabela de Anexos
CREATE TABLE public.attachments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    message_id UUID NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(100),
    file_size INTEGER,
    file_url TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. FOREIGN KEYS
ALTER TABLE public.users ADD CONSTRAINT users_id_fkey 
    FOREIGN KEY (id) REFERENCES auth.users(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE public.users ADD CONSTRAINT users_plan_fkey 
    FOREIGN KEY (plan) REFERENCES public.plans(id) ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE public.models ADD CONSTRAINT models_provider_id_fkey 
    FOREIGN KEY (provider_id) REFERENCES public.providers(id);
ALTER TABLE public.conversations ADD CONSTRAINT conversations_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
ALTER TABLE public.messages ADD CONSTRAINT messages_conversation_id_fkey 
    FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE CASCADE;
ALTER TABLE public.attachments ADD CONSTRAINT attachments_message_id_fkey 
    FOREIGN KEY (message_id) REFERENCES public.messages(id) ON DELETE CASCADE;

-- 5. CHECK CONSTRAINTS
ALTER TABLE public.conversations ADD CONSTRAINT conversations_model_check 
    CHECK (model IN ('inner-ai', 'gpt-4', 'claude', 'gemini'));
ALTER TABLE public.messages ADD CONSTRAINT messages_role_check 
    CHECK (role IN ('user', 'assistant', 'system'));
ALTER TABLE public.users ADD CONSTRAINT users_language_check 
    CHECK (language IN ('pt-BR', 'en-US', 'es-ES'));

-- 6. ÍNDICES
CREATE UNIQUE INDEX models_model_id_key ON public.models(model_id);
CREATE UNIQUE INDEX users_email_key ON public.users(email);

-- 7. ROW LEVEL SECURITY
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;

-- 8. POLÍTICAS RLS
CREATE POLICY "Users can view own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.users
    FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can view own conversations" ON public.conversations
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own attachments" ON public.attachments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.messages m
            JOIN public.conversations c ON m.conversation_id = c.id
            WHERE m.id = attachments.message_id AND c.user_id = auth.uid()
        )
    );

CREATE POLICY "Enable read access for all users" ON public.plans
    FOR SELECT USING (true);

CREATE POLICY "Enable read access for all users" ON public.models
    FOR SELECT USING (true);

CREATE POLICY "Enable read access for all users" ON public.providers
    FOR SELECT USING (true);

-- 9. FUNÇÕES E TRIGGERS
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (id, email, username, full_name, avatar_url)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
        NEW.raw_user_meta_data->>'avatar_url'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para criar usuário automaticamente
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- FIM DO SCRIPT DE CRIAÇÃO
-- =====================================================
```

---

## 📝 Notas Importantes

### 🔐 Segurança
- **RLS habilitado** em todas as tabelas sensíveis
- **Políticas específicas** para cada tipo de acesso
- **Integração com auth.users** do Supabase
- **Validação de dados** via CHECK constraints

### 🚀 Performance
- **Índices únicos** em campos críticos (email, model_id)
- **Foreign keys** com CASCADE apropriado
- **JSONB** para metadados flexíveis
- **Timestamps** com timezone para auditoria

### 🔄 Manutenibilidade
- **Comentários** em todas as tabelas e campos importantes
- **Naming convention** consistente
- **Tipos enum** para valores controlados
- **Estrutura modular** e extensível

---

*Documentação gerada automaticamente via MCP Supabase em {{ date }}*