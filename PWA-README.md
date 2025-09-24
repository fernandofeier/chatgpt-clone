# PWA (Progressive Web App) - ImperiusAI

## 📱 Sobre o PWA

O ImperiusAI agora é um **Progressive Web App (PWA)**, o que significa que você pode instalá-lo em seu dispositivo como um aplicativo nativo, proporcionando uma experiência mais rápida e conveniente.

## ✨ Benefícios do PWA

- **🚀 Acesso Rápido**: Ícone na tela inicial/desktop
- **⚡ Performance**: Carregamento mais rápido com cache inteligente
- **📱 Experiência Nativa**: Interface otimizada para dispositivos móveis
- **🔄 Atualizações Automáticas**: Sempre a versão mais recente
- **🌐 Funciona Offline**: Cache de recursos essenciais

## 📲 Como Instalar

### 🖥️ Desktop (Chrome, Edge, Firefox)

1. **Chrome/Edge**:
   - Clique no ícone de instalação (⬇️) na barra de endereços
   - Ou vá em Menu (⋮) → "Instalar ImperiusAI"
   - Confirme a instalação

2. **Firefox**:
   - Clique no ícone de menu (☰)
   - Selecione "Instalar esta página como app"
   - Confirme a instalação

### 📱 Mobile

#### Android (Chrome)
1. Abra o site no Chrome
2. Toque no menu (⋮) no canto superior direito
3. Selecione "Instalar app" ou "Adicionar à tela inicial"
4. Confirme a instalação

#### iOS (Safari)
1. Abra o site no Safari
2. Toque no botão de compartilhar (□↗)
3. Selecione "Adicionar à Tela de Início"
4. Toque em "Adicionar"

## 🔧 Recursos Técnicos

### Manifest
- **Nome**: ImperiusAI - Chat com IA
- **Tema**: Escuro (#1e293b)
- **Orientação**: Portrait
- **Categorias**: Produtividade, Utilitários, Educação

### Service Worker
- Cache automático de recursos estáticos
- Atualizações em segundo plano
- Estratégia de cache otimizada

### Ícones
- Ícone SVG responsivo
- Suporte a diferentes tamanhos
- Compatível com todos os dispositivos

## 🎯 Prompt de Instalação

O app inclui um sistema inteligente de prompt de instalação que:

- Aparece automaticamente após 10 segundos (apenas uma vez)
- Detecta se o PWA já está instalado
- Fornece instruções específicas para cada navegador
- Pode ser dispensado pelo usuário
- Respeita a escolha do usuário (não aparece novamente se rejeitado)

## 🛠️ Desenvolvimento

### Configuração
O PWA é configurado através do `vite-plugin-pwa` no arquivo `vite.config.ts`:

```typescript
VitePWA({
  registerType: 'autoUpdate',
  includeAssets: ['icon.svg'],
  manifest: {
    name: 'ImperiusAI - Chat com IA',
    short_name: 'ImperiusAI',
    // ... outras configurações
  },
  workbox: {
    globPatterns: ['**/*.{js,css,html,ico,png,svg}']
  }
})
```

### Componentes
- `PWAInstallPrompt.tsx`: Componente de prompt de instalação
- `usePWA.ts`: Hook personalizado para gerenciar estado PWA

### Build
Para gerar a versão de produção com PWA:

```bash
npm run build
```

Os arquivos do service worker e manifest serão gerados automaticamente.

## 🔍 Verificação

Para verificar se o PWA está funcionando:

1. **DevTools**: Abra F12 → Application → Manifest
2. **Lighthouse**: Execute auditoria PWA
3. **Instalação**: Teste o prompt de instalação
4. **Offline**: Teste funcionalidade offline (recursos em cache)

## 📋 Checklist PWA

- ✅ Manifest configurado
- ✅ Service Worker ativo
- ✅ Ícones responsivos
- ✅ HTTPS (produção)
- ✅ Meta tags PWA
- ✅ Prompt de instalação
- ✅ Cache estratégico
- ✅ Atualizações automáticas

## 🚀 Próximos Passos

- [ ] Notificações push
- [ ] Sincronização em background
- [ ] Compartilhamento nativo
- [ ] Atalhos de app
- [ ] Cache de dados offline