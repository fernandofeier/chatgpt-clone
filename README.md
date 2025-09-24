# 🤖 Inner AI - Clone ChatGPT Avançado

<div align="center">

![Inner AI Logo](public/icon.svg)

**Um clone avançado do ChatGPT com múltiplos modelos de IA, autenticação completa e funcionalidades modernas**

[![React](https://img.shields.io/badge/React-18.3.1-blue?logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6.2-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4.10-purple?logo=vite)](https://vitejs.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Latest-green?logo=supabase)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4.14-blue?logo=tailwindcss)](https://tailwindcss.com/)
[![PWA](https://img.shields.io/badge/PWA-Ready-orange?logo=pwa)](https://web.dev/progressive-web-apps/)

[🚀 Demo](#) • [📖 Documentação](#documentação) • [🛠️ Instalação](#instalação) • [🤝 Contribuir](#contribuindo)

</div>

---

## ✨ Funcionalidades

### 🤖 **Múltiplos Modelos de IA**
- **OpenRouter Integration**: Acesso a GPT-4, Claude, Gemini e mais
- **Capacidades Avançadas**: Vision, Reasoning, Web Search, Audio
- **Seleção Dinâmica**: Troque entre modelos em tempo real

### 💬 **Interface de Chat Moderna**
- **UI/UX Intuitiva**: Design inspirado no ChatGPT com melhorias
- **Conversas Persistentes**: Histórico completo salvo no Supabase
- **Organização Inteligente**: Sidebar com busca e favoritos
- **Modo Escuro/Claro**: Tema adaptável às preferências

### 📎 **Sistema de Anexos Avançado**
- **Imagens**: PNG, JPEG, WebP, GIF
- **Documentos**: PDFs com análise completa
- **Paste Direto**: Cole imagens da área de transferência (Ctrl+V)
- **Preview Inteligente**: Visualização antes do envio

### 🌐 **Pesquisa Web Integrada**
- **Tavily API**: Pesquisa em tempo real na internet
- **Contexto Atualizado**: Informações sempre atuais
- **Fontes Citadas**: Links e referências incluídas

### 🔐 **Autenticação Completa**
- **Supabase Auth**: Login seguro e confiável
- **Múltiplos Provedores**: Email, Google, GitHub
- **Perfis de Usuário**: Avatares e configurações personalizadas
- **Segurança RLS**: Row Level Security implementada

### 📱 **Progressive Web App (PWA)**
- **Instalação**: Funciona como app nativo
- **Offline Ready**: Cache inteligente para funcionalidade offline
- **Notificações**: Push notifications (em desenvolvimento)
- **Responsivo**: Perfeito em desktop, tablet e mobile

### 💳 **Sistema de Planos e Créditos**
- **Planos Flexíveis**: Gratuito, Premium, Enterprise
- **Controle de Uso**: Sistema de créditos por modelo
- **Billing Transparente**: Acompanhe seus gastos

---

## 🛠️ Stack Tecnológica

### **Frontend**
- **React 18.3.1** - Biblioteca principal
- **TypeScript 5.6.2** - Tipagem estática
- **Vite 5.4.10** - Build tool moderna
- **Tailwind CSS 3.4.14** - Styling utilitário
- **Framer Motion** - Animações fluidas
- **Radix UI** - Componentes acessíveis

### **Backend & Database**
- **Supabase** - Backend as a Service
  - PostgreSQL Database
  - Real-time subscriptions
  - Authentication
  - Storage para arquivos
  - Row Level Security (RLS)

### **APIs Externas**
- **OpenRouter** - Múltiplos modelos de IA
- **Tavily** - Pesquisa web em tempo real

### **DevOps & Deploy**
- **Vercel** - Deploy e hosting
- **PWA Workbox** - Service Worker
- **ESLint + Prettier** - Code quality

---

## 🚀 Instalação

### **Pré-requisitos**
- Node.js 18+ 
- npm ou yarn
- Conta no Supabase
- Chaves de API (OpenRouter, Tavily)

### **1. Clone o repositório**
```bash
git clone https://github.com/fernandofeier/inner-ai.git
cd inner-ai
```

### **2. Instale as dependências**
```bash
npm install
```

### **3. Configure as variáveis de ambiente**
```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas credenciais:
```env
VITE_SUPABASE_URL=sua_url_do_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_anonima_do_supabase
VITE_OPENROUTER_API_KEY=sua_chave_do_openrouter
VITE_TAVILY_API_KEY=sua_chave_do_tavily
```

### **4. Configure o banco de dados**
Execute as migrações SQL no Supabase Dashboard ou use o arquivo `Supabase.md` como referência.

### **5. Execute o projeto**
```bash
npm run dev
```

Acesse `http://localhost:5173` no seu navegador.

---

## 📖 Documentação

### **Arquivos de Documentação**
- [`Supabase.md`](./Supabase.md) - Estrutura completa do banco de dados
- [`PWA-README.md`](./PWA-README.md) - Configuração e funcionalidades PWA
- [`openRouter.md`](./openRouter.md) - Integração com OpenRouter API

### **Estrutura do Projeto**
```
src/
├── components/          # Componentes React
│   ├── ui/             # Componentes de UI reutilizáveis
│   ├── ChatArea.tsx    # Área principal do chat
│   ├── sidebar.tsx     # Barra lateral com conversas
│   └── ...
├── hooks/              # Custom hooks
├── lib/                # Utilitários e configurações
│   ├── supabase.ts     # Cliente Supabase
│   ├── openrouter.ts   # Integração OpenRouter
│   └── ...
├── store/              # Estado global (Zustand)
└── ...
```

---

## 🎯 Roadmap

### **🚧 Em Desenvolvimento**
- [ ] **Modo Voz**: Conversas por áudio
- [ ] **Plugins**: Sistema extensível de plugins
- [ ] **Colaboração**: Conversas compartilhadas
- [ ] **Analytics**: Dashboard de uso detalhado

### **🔮 Futuro**
- [ ] **Mobile App**: Versão nativa React Native
- [ ] **API Própria**: Backend independente
- [ ] **Marketplace**: Loja de prompts e templates
- [ ] **Integração Slack/Discord**: Bots para equipes

---

## 🤝 Contribuindo

Contribuições são sempre bem-vindas! Veja como você pode ajudar:

### **1. Fork o projeto**
```bash
git fork https://github.com/fernandofeier/inner-ai.git
```

### **2. Crie uma branch para sua feature**
```bash
git checkout -b feature/nova-funcionalidade
```

### **3. Commit suas mudanças**
```bash
git commit -m "✨ Adiciona nova funcionalidade"
```

### **4. Push para a branch**
```bash
git push origin feature/nova-funcionalidade
```

### **5. Abra um Pull Request**

### **Diretrizes de Contribuição**
- Use commits semânticos (feat, fix, docs, style, refactor, test, chore)
- Mantenha o código limpo e bem documentado
- Teste suas mudanças antes de enviar
- Siga os padrões de código existentes

---

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

## 👨‍💻 Autor

**Fernando Feier**
- GitHub: [@fernandofeier](https://github.com/fernandofeier)
- Email: fern.feier@gmail.com
- LinkedIn: [Fernando Feier](https://linkedin.com/in/fernandofeier)

---

## 🙏 Agradecimentos

- **OpenRouter** - Por democratizar o acesso a múltiplos modelos de IA
- **Supabase** - Por fornecer uma plataforma backend incrível
- **Vercel** - Por hosting e deploy simplificados
- **Comunidade Open Source** - Por todas as bibliotecas e ferramentas

---

## 📊 Status do Projeto

![GitHub last commit](https://img.shields.io/github/last-commit/fernandofeier/inner-ai)
![GitHub issues](https://img.shields.io/github/issues/fernandofeier/inner-ai)
![GitHub pull requests](https://img.shields.io/github/issues-pr/fernandofeier/inner-ai)
![GitHub stars](https://img.shields.io/github/stars/fernandofeier/inner-ai)

---

<div align="center">

**⭐ Se este projeto te ajudou, considere dar uma estrela!**

**🚀 Feito com ❤️ e muito ☕ por [Fernando Feier](https://github.com/fernandofeier)**

</div>