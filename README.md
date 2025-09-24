# ImperiusAI Clone

Um clone funcional da plataforma ImperiusAI construído com React, TypeScript, Vite e Supabase.

## 🚀 Tecnologias

- **Frontend**: React 18, TypeScript, Vite
- **UI**: Shadcn UI, TailwindCSS (tema escuro)
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **Estado**: Zustand
- **Roteamento**: React Router DOM

## 📦 Instalação

1. Clone o repositório
2. Instale as dependências:
   ```bash
   npm install
   ```

3. Configure as variáveis de ambiente:
   - Copie `.env.example` para `.env`
   - Adicione suas credenciais do Supabase

4. Execute o projeto:
   ```bash
   npm run dev
   ```

## 🎯 Funcionalidades

- ✅ Interface de chat com tema escuro
- ✅ Sidebar com navegação e histórico
- ✅ Suporte a múltiplos modelos de IA
- ✅ Sistema de mensagens em tempo real
- ✅ Gerenciamento de conversas
- ✅ Interface responsiva

## 🏗️ Estrutura do Projeto

```
src/
├── components/
│   ├── ui/           # Componentes Shadcn UI
│   ├── Sidebar.tsx   # Barra lateral
│   └── ChatArea.tsx  # Área principal de chat
├── lib/
│   ├── utils.ts      # Utilitários
│   └── supabase.ts   # Cliente Supabase
├── store/
│   └── useAppStore.ts # Estado global (Zustand)
└── App.tsx           # Componente principal
```

## 👨‍💻 Desenvolvido por

**Fernando Feier**