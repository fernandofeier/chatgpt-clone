# 📘 Projeto: ImperiusAI - Clone de Chat com IA (ChatGPT / Claude / Gemini)

## 🎯 **Objetivo do Projeto**

Este projeto é um **clone funcional da plataforma ImperiusAI**, com interface de chat e suporte a múltiplos modelos (como GPT-4, Claude, Gemini). O objetivo é criar um frontend completo que se conecte a um backend Supabase **já configurado e com todas as tabelas prontas**.

---

## 🛠️ Infraestrutura e Recursos Disponíveis

### ✅ Supabase

As tabelas, extensões e políticas de segurança (RLS) **já estão criadas e ativas**. Não é necessário criar estrutura de banco de dados.

#### Tabelas disponíveis:
- `users`
- `conversations`
- `messages`
- `attachments`

#### Recursos ativados:
- `uuid-ossp` (para UUIDs automáticos)
- Triggers `updated_at`
- Políticas RLS com `auth.uid()`
- Funções SQL:
  - `get_user_stats(user_uuid)`
  - `cleanup_old_conversations()`

---

### ✅ MCPs Disponíveis

Este projeto já possui os seguintes **MCPs ativos**:

- **PostgreSQL** – acesso direto ao banco via SQL
- **PostgREST** – API RESTful gerada automaticamente
- **Shadcn UI** – biblioteca de componentes com Tailwind
- **Magic UI** – componentes estilizados prontos
- **21st-dev** – utilitários adicionais para produtividade

---

## 💻 Tecnologias Recomendadas

| Camada     | Tecnologias                      |
|------------|----------------------------------|
| Frontend   | React, TypeScript, Vite          |
| UI         | Shadcn UI, Magic UI, TailwindCSS |
| Backend    | Supabase (MCP PostgreSQL/PostgREST) |
| Auth       | Supabase Auth (email/password)   |
| Storage    | Supabase Storage (para anexos)   |

---

## 🧩 Funcionalidades

### 1. 🧱 **Layout Geral**
- Tema escuro padrão (cinza escuro e azul escuro)
- Estrutura: sidebar fixa (200–250px) e área de chat principal
- Responsivo: sidebar colapsa em mobile

---

### 2. 📚 **Sidebar**
- **Topo:** Logo "ImperiusAI"
- **Navegação:**
  - Início
  - Cursos
  - Ferramentas
  - Biblioteca
- **Seção "Chats"**
  - Dropdown funcional "Todos"
  - Histórico de conversas agrupado por período:
    - Esta Semana: "Resultado d...", "Bom Dia!"
    - Últimos 30 Dias: "E-chá GPT", "Boa Noite!"
  - Cada conversa é clicável e abre na área principal
- **Rodapé:**
  - Plano atual (ex: "Gratuito – Limitações")
  - Botão "Fazer upgrade" (ícone roxo)
  - Seção de suporte
  - Perfil de usuário "Fernando Feier" com avatar e dropdown

---

### 3. 💬 **Área Principal de Chat**
- **Header:** dropdown central funcional "ImperiusAI Assistant"
- **Sem conversa ativa:**
  - "Olá Fernando" (grande, branco)
  - "Como posso ajudar hoje?" (menor, cinza claro)
  - Ícone "+" central para iniciar nova conversa
- **Campo de input fixo:**
  - Placeholder: "Pergunte para ImperiusAI"
  - Expansível com múltiplas linhas
  - Botões abaixo:
    - 📎 "Adicionar" (anexos)
    - 🔍 "Pesquisa na web"
    - 🧠 "Conhecimento"
  - Botão de envio com ícone de seta

---

### 4. ⚙️ **Funcionalidades Interativas**
- Hover com transições suaves
- Histórico de conversas funcional:
  - Criar nova
  - Renomear
  - Deletar
- Dropdown de modelo funcional: troca entre inner-ai, gpt-4, claude, gemini
- Simulação de resposta automática após envio de mensagem

---

## 🔐 Banco de Dados (já pronto)

As tabelas foram criadas com o seguinte schema (resumo):

```sql
users(id, email, username, full_name, avatar_url, plan_type, message_limit, messages_used, created_at, ...)
conversations(id, user_id, title, model, is_archived, is_favorite, created_at, ...)
messages(id, conversation_id, role, content, model, tokens_used, has_attachments, ...)
attachments(id, message_id, file_name, file_type, file_url, ...)
```

> Todas as tabelas usam `UUID`, têm triggers automáticos e RLS ativado com políticas por `auth.uid()`.

---

## 🧠 Observações Finais

- **Banco Supabase já configurado** (não precisa criar tabelas ou endpoints)
- O foco está **100% na construção do app e frontend**
- Utilize os MCPs e ferramentas disponíveis para acelerar o desenvolvimento

---

## ✅ Checklist do Agente

- [ ] Clonar o projeto base (se existir)
- [ ] Implementar layout com Shadcn + Tailwind
- [ ] Conectar via MCP (PostgreSQL ou PostgREST)
- [ ] Usar Supabase Auth para login
- [ ] Consumir dados das tabelas com segurança
- [ ] Adicionar responsividade e interações
- [ ] Testar comportamento dos modelos e histórico

---

**Responsável:** Fernando Feier  
**Projeto Supabase:** `ChatGPT Clone`  
**Data de Geração:** 22/07/2025
