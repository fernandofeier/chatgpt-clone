import React, { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { ModelSelect } from '@/components/ui/model-select'
import { AIChatInput } from '@/components/ui/ai-chat-input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { SparklesText } from '@/components/ui/sparkles-text'
import { BlurFade } from '@/components/ui/blur-fade'
import { ChatMessage } from '@/components/ui/chat-message'
import { supabase } from '@/lib/supabase'
import { useChat } from '@/hooks/useChat'
import { useConversationRouter } from '@/hooks/useConversationRouter'

interface ChatAreaProps {
  className?: string
  isSidebarOpen?: boolean
  setIsSidebarOpen?: (isOpen: boolean) => void
  isMobile?: boolean
}

export function ChatArea({ className, isSidebarOpen, setIsSidebarOpen, isMobile }: ChatAreaProps) {
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const { 
    selectedModel, 
    setSelectedModel, 
    selectedModelData, 
    setSelectedModelData,
    currentConversationId,
    isTyping,
    user
  } = useAppStore()

  const [isModelSelectOpen, setIsModelSelectOpen] = useState(false)
  
  // Log para debug do estado de visibilidade
  useEffect(() => {
    console.log('Estado do ModelSelect:', isModelSelectOpen ? 'Aberto' : 'Fechado')
  }, [isModelSelectOpen])

  const {
    messages,
    isLoading,
    error,
    sendMessage,
    stopGeneration,
    loadConversationMessages,
    isWebSearching,
    isThinking
  } = useChat()

  // Hook para gerenciar roteamento de conversas
  useConversationRouter()

  // Função para scroll suave até o final
  const scrollToBottom = (smooth = true) => {
    if (scrollAreaRef.current) {
      // Primeiro tenta encontrar o viewport pelo data-slot
      let viewport = scrollAreaRef.current.querySelector('[data-slot="scroll-area-viewport"]')
      
      // Fallback: tenta encontrar por outros seletores comuns do Radix
      if (!viewport) {
        viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      }
      
      // Fallback: usa o próprio elemento se não encontrar o viewport
      if (!viewport) {
        viewport = scrollAreaRef.current
      }
      
      if (viewport) {
        viewport.scrollTo({
          top: viewport.scrollHeight,
          behavior: smooth ? 'smooth' : 'auto'
        })
      }
    }
  }

  // Scroll automático quando mensagens mudam
  useEffect(() => {
    if (messages.length > 0) {
      // Pequeno delay para garantir que o DOM foi atualizado
      const timeoutId = setTimeout(() => {
        scrollToBottom(true)
      }, 50)
      
      return () => clearTimeout(timeoutId)
    }
  }, [messages.length, messages[messages.length - 1]?.content])

  // Scroll automático quando anexos são adicionados ou carregados
  useEffect(() => {
    if (messages.length > 0) {
      // Verifica se alguma mensagem tem anexos
      const hasAttachments = messages.some(msg => msg.attachments && msg.attachments.length > 0)
      
      if (hasAttachments) {
        // Delay maior para garantir que as imagens foram carregadas
        const timeoutId = setTimeout(() => {
          scrollToBottom(true)
        }, 500) // Aumentado para 500ms para dar mais tempo para as imagens carregarem
        
        return () => clearTimeout(timeoutId)
      }
    }
  }, [messages.map(msg => msg.attachments?.length || 0).join(',')])

  // Listener para carregamento de imagens
  useEffect(() => {
    const handleImageLoad = () => {
      // Delay maior para garantir que o layout foi recalculado completamente
      setTimeout(() => {
        scrollToBottom(true)
      }, 300)
    }

    window.addEventListener('imageLoaded', handleImageLoad)
    
    return () => {
      window.removeEventListener('imageLoaded', handleImageLoad)
    }
  }, [])

  // Scroll automático durante o typing (streaming)
  useEffect(() => {
    if (isTyping) {
      const intervalId = setInterval(() => {
        scrollToBottom(true)
      }, 300) // Scroll a cada 300ms durante o streaming
      
      return () => clearInterval(intervalId)
    }
  }, [isTyping])

  // Carregar conversa quando o ID mudar
  useEffect(() => {
    if (currentConversationId) {
      loadConversationMessages(currentConversationId)
    }
  }, [currentConversationId, loadConversationMessages])

  // Buscar dados completos do modelo selecionado
  useEffect(() => {
    const fetchModelData = async () => {
      if (!selectedModel) return;

      try {
        // Buscar modelo pelo nome formatado
        const { data: modelsData, error } = await supabase
          .from('models')
          .select('*')
          .eq('active', true)
          .eq('deleted', false)
          .order('order', { ascending: true });

        if (error) {
          console.error('Erro ao buscar dados do modelo:', error);
          return;
        }

        // Encontrar o modelo correspondente
        const modelData = modelsData?.find(m => {
          const formattedName = m.name.toLowerCase().replace(/\s+/g, "-").replace(/\./g, "");
          return formattedName === selectedModel;
        });

        if (modelData) {
          console.log('📊 Dados do modelo selecionado:', modelData);
          setSelectedModelData(modelData);
        }
      } catch (err) {
        console.error('Erro ao buscar modelo:', err);
      }
    };

    fetchModelData();
  }, [selectedModel, setSelectedModelData]);

  const handleModelChange = (value: string) => {
    setSelectedModel(value)
  }

  const handleSendMessage = async (message: string, options?: { 
    reasoning?: boolean; 
    webSearch?: boolean; 
    attachments?: string[];
    fileInfos?: {[key: string]: {name: string, type: string}};
  }) => {
    if (!message.trim()) return

    try {
      // Scroll para o final antes de enviar a mensagem
      scrollToBottom(true)
      
      await sendMessage(message, options)
      
      // Scroll adicional após envio (caso necessário)
      setTimeout(() => {
        scrollToBottom(true)
      }, 200)
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error)
    }
  }

  const hasMessages = messages.length > 0

  return (
    <div className={cn("flex-1 flex flex-col bg-background transition-all duration-300 ease-in-out", className)}>
      {/* Header - apenas para mobile quando sidebar fechada */}
      {!isSidebarOpen && isMobile && (
        <div className="px-3 md:px-4 py-3">
          <div className="flex items-center justify-start mx-auto max-w-3xl w-full">
            <button 
              className="p-2 bg-card rounded-md shadow-md border border-border flex-shrink-0"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Abrir menu"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                <line x1="4" x2="20" y1="12" y2="12"/>
                <line x1="4" x2="20" y1="6" y2="6"/>
                <line x1="4" x2="20" y1="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Chat Content */}
      <div className="flex-1 flex flex-col min-h-0">
        {!hasMessages ? (
          /* Empty State */
          <div className="flex-1 flex flex-col p-3 md:p-8 overflow-hidden">
            <div className="mx-auto max-w-3xl w-full space-y-6">
              {/* Seletor de modelos primeiro */}
              <BlurFade delay={0.25} inView>
                <ModelSelect
                  defaultValue={selectedModel || undefined}
                  onChange={handleModelChange}
                  onOpenChange={setIsModelSelectOpen}
                  placeholder="Escolher Modelo"
                  className="w-auto min-w-[280px] max-w-[450px]"
                />
              </BlurFade>
              
              {/* Texto de boas-vindas abaixo */}
              <div className={cn("space-y-2 transition-all duration-300", 
                isModelSelectOpen ? "opacity-0 pointer-events-none" : "opacity-100")}>
                <BlurFade delay={0.25 * 2} inView>
                  <SparklesText 
                    className="text-4xl font-bold text-foreground"
                    colors={{ first: "#9E7AFF", second: "#FE8BBB" }}
                    sparklesCount={15}
                  >
                    <span style={{ fontWeight: 100 }}>Olá</span> {user?.full_name?.split(' ')[0] || 'Usuário'}
                  </SparklesText>
                </BlurFade>
                <BlurFade delay={0.25 * 3} inView>
                  <p className="text-lg text-muted-foreground">
                    Como posso ajudar hoje?
                  </p>
                </BlurFade>
              </div>
            </div>
          </div>
        ) : (
          /* Messages */
          <div className="flex-1 overflow-hidden relative">
            {/* Seletor de modelos posicionado de forma absoluta para ficar sempre visível */}
            <div className="absolute top-3 left-3 md:left-3 z-10">
              <BlurFade delay={0.25} inView>
                <ModelSelect
                  defaultValue={selectedModel || undefined}
                  onChange={handleModelChange}
                  onOpenChange={setIsModelSelectOpen}
                  placeholder="Escolher Modelo"
                  className="w-auto min-w-[280px] max-w-[450px]"
                />
              </BlurFade>
            </div>
            <ScrollArea ref={scrollAreaRef} className="h-full p-3 md:p-4">
              <div className="max-w-3xl mx-auto space-y-6 pb-10 pt-16">
                {messages.map((message) => (
                  <ChatMessage
                    key={message.id}
                    id={message.id}
                    role={message.role}
                    content={message.content}
                    created_at={message.created_at}
                    model={message.model}
                    tokens_used={message.tokens_used}
                    attachments={message.attachments}
                    avaliacao_resposta={message.avaliacao_resposta}
                    isTyping={message.id.startsWith('temp-') && isTyping}
                    isWebSearching={message.id.startsWith('temp-') && isWebSearching}
                    isThinking={message.id.startsWith('temp-') && isThinking}
                  />
                ))}

                {error && (
                  <div className="flex justify-center">
                    <div className="bg-destructive/10 text-destructive rounded-lg p-4 max-w-md">
                      <p className="text-sm">Erro ao enviar mensagem: {error}</p>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        )}

        {/* Input Area - Sempre fixo na parte inferior */}
        <div className="flex-shrink-0 p-3 md:p-4 border-t border-border/50">
          <AIChatInput
            onSendMessage={handleSendMessage}
            onStopGeneration={stopGeneration}
            isLoading={isLoading || isTyping}
            reasoning={selectedModelData?.reasoning || false}
            webSearch={selectedModelData?.web_search || false}
            audio={selectedModelData?.audio || false}
            vision={selectedModelData?.vision || false}
            file={selectedModelData?.file || false}
          />
        </div>
      </div>
    </div>
  )
}