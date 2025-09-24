import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Copy, ThumbsUp, ThumbsDown, RotateCcw, Download, X, Check } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/lib/supabase'
import { ShiningText } from '@/components/ui/shining-text'
import { AnimatedTooltip } from '@/components/ui/animated-tooltip'
import { CodeBlock, InlineCode } from '@/components/ui/code-block'
import type { Message } from '@/hooks/useChat'
import { useAppStore } from '@/store/useAppStore'
import {
  Dialog,
  DialogContent,
  DialogClose,
  DialogTitle
} from '@/components/ui/dialog'

interface ChatMessageProps {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  created_at: string
  model?: string | null
  tokens_used?: number | null
  attachments?: Array<{
    id: string
    file_name: string
    file_type: string | null
    file_url: string
  }>
  avaliacao_resposta?: 'Gostei' | 'Não Gostei' | null // Adicionando avaliação
  isTyping?: boolean
  isWebSearching?: boolean
  isThinking?: boolean
  onRegenerate?: () => void
  className?: string // Adicionando className como prop opcional
}

export function ChatMessage({ 
  role = 'user', 
  content = '', 
  created_at, 
  model, 
  tokens_used, 
  attachments = [], 
  isTyping = false, 
  isWebSearching = false, 
  isThinking = false, 
  onRegenerate,
  className,
  avaliacao_resposta,
  id
}: ChatMessageProps) {
  // Debug: log dos anexos recebidos
  useEffect(() => {
    if (attachments && attachments.length > 0) {
      console.log('🖼️ ChatMessage renderizando com anexos:', {
        messageId: id,
        role,
        attachmentsCount: attachments.length,
        attachments: attachments.map(att => ({
          id: att.id,
          file_name: att.file_name,
          file_url: att.file_url
        }))
      })
    }
  }, [attachments, id, role])
  const isUser = role === 'user'
  const isAssistant = role === 'assistant'
  
  // Hook do store para atualizar mensagens
  const { updateMessage } = useAppStore()
  
  const [modelName, setModelName] = useState<string>('')
  const [providerLogo, setProviderLogo] = useState<string>('')
  const [imageModalOpen, setImageModalOpen] = useState<boolean>(false)
  const [selectedImage, setSelectedImage] = useState<{
    id: string
    file_name: string
    file_type: string | null
    file_url: string
  } | null>(null)
  const [favicons, setFavicons] = useState<Array<{
    id: number;
    name: string;
    designation: string;
    image: string;
    url?: string;
  }>>([]);
  const [currentAvaliacao, setCurrentAvaliacao] = useState<'Gostei' | 'Não Gostei' | null>(avaliacao_resposta || null)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [isCopied, setIsCopied] = useState(false)

  // Verificar se há favicons disponíveis para esta mensagem
  useEffect(() => {
    // Só mostrar favicons quando a resposta terminou (não está em typing/streaming)
    if (isAssistant && !isTyping && !isWebSearching && !isThinking && typeof window !== 'undefined') {
      const searchFavicons = (window as any).lastSearchFavicons
      if (searchFavicons && Array.isArray(searchFavicons)) {
        // Limitar a 7 favicons e usar imagem padrão para favicons null
        const processedFavicons = searchFavicons
          .slice(0, 7) // Limitar a 7 favicons
          .map((favicon, index) => ({
            ...favicon,
            image: favicon.image || 'https://png.pngtree.com/png-vector/20190331/ourmid/pngtree-browser-icon-with-glyph-style-icon-vector-illustration-png-image_876717.jpg'
          }))
        
        setFavicons(processedFavicons)
        // Limpar após usar para evitar mostrar em mensagens antigas
        delete (window as any).lastSearchFavicons
      }
    }
  }, [isAssistant, isTyping, isWebSearching, isThinking, content])

  // Buscar nome do modelo e logo do provedor baseado no model_id
  useEffect(() => {
    const fetchModelData = async () => {
      if (!model || isUser) {
        setModelName('')
        setProviderLogo('')
        return
      }

      try {
        const { data: modelData, error } = await supabase
          .from('models')
          .select(`
            name,
            providers!inner(
              name,
              logo_url
            )
          `)
          .eq('model_id', model)
          .eq('active', true)
          .eq('deleted', false)
          .order('order', { ascending: true })
          .single()

        if (error) {
          console.error('Erro ao buscar dados do modelo:', error)
          setModelName(model) // Fallback para model_id
          setProviderLogo('')
          return
        }

        setModelName(modelData?.name || model)
        setProviderLogo(modelData?.providers?.logo_url || '')
      } catch (error) {
        console.error('Erro ao buscar modelo:', error)
        setModelName(model) // Fallback para model_id
        setProviderLogo('')
      }
    }

    fetchModelData()
  }, [model, isUser])

  // Função para copiar conteúdo para a área de transferência
  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(content || '')
      setIsCopied(true)
      
      // Resetar o estado após 2 segundos
      setTimeout(() => {
        setIsCopied(false)
      }, 2000)
    } catch (error) {
      console.error('Erro ao copiar para a área de transferência:', error)
    }
  }

  // Função para avaliar a resposta
  const handleEvaluation = async (avaliacao: 'Gostei' | 'Não Gostei') => {
    if (!id) {
      console.error('❌ ID da mensagem não encontrado')
      return
    }
    
    if (currentAvaliacao) {
      return
    }
    
    if (isEvaluating) {
      return
    }

    setIsEvaluating(true)
    
    try {
      const { error } = await supabase
        .from('messages')
        .update({ avaliacao_resposta: avaliacao })
        .eq('id', id)

      if (error) {
        console.error('❌ Erro ao salvar avaliação:', error)
        return
      }

      // Atualizar o estado local
      setCurrentAvaliacao(avaliacao)
      
      // Atualizar o estado global no store
      updateMessage(id, { avaliacao_resposta: avaliacao })
    } catch (err) {
      console.error('❌ Erro ao avaliar mensagem:', err)
    } finally {
      setIsEvaluating(false)
    }
  }

  // Determinar o texto de loading baseado no contexto
  const getLoadingText = () => {
    if (isWebSearching) {
      return "Buscando na Web"
    }
    if (isThinking) {
      return "Pensando"
    }
    return "Analisando"
  }

  return (
    <div
      className={cn(
        'group relative flex gap-3 px-2 sm:px-4 py-3 w-full max-w-full overflow-hidden',
        // Mensagens do usuário à direita, IA à esquerda, sem background para IA
        isUser ? 'flex-row-reverse bg-background' : 'flex-row bg-background',
        className
      )}
    >
      {/* Avatar */}
      <div className="flex-shrink-0">
        <Avatar className="h-8 w-8">
          {isUser ? (
            <>
              <AvatarImage src="/user-avatar.png" alt="Usuário" />
              <AvatarFallback className="bg-primary text-primary-foreground">
                U
              </AvatarFallback>
            </>
          ) : (
            <>
              {providerLogo ? (
                <AvatarImage src={providerLogo} alt={modelName || 'IA'} className="object-contain" />
              ) : (
                <AvatarImage src="/ai-avatar.png" alt="IA" />
              )}
              <AvatarFallback className="bg-gradient-to-br from-purple-500 to-blue-500 text-white">
                IA
              </AvatarFallback>
            </>
          )}
        </Avatar>
      </div>

      {/* Conteúdo da mensagem */}
      <div className={cn(
        'flex-1 min-w-0 space-y-1 max-w-full overflow-hidden',
        // Alinhar conteúdo baseado no tipo de usuário
        isUser ? 'text-right' : 'text-left'
      )}>
        {/* Nome do remetente */}
        <div className={cn(
          'flex items-center gap-2',
          isUser ? 'justify-end' : 'justify-start'
        )}>
          <span className="text-sm font-semibold">
            {isUser ? 'Você' : modelName || 'Assistente'}
          </span>
          {created_at && (
            <span className="text-xs text-muted-foreground">
              {new Date(created_at).toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          )}
        </div>

        {/* Attachments */}
        {attachments && attachments.length > 0 && (
          <div className={cn(
            'flex flex-wrap gap-4 mb-5 max-w-full',
            isUser ? 'justify-end' : 'justify-start'
          )}>
            {attachments.map((attachment) => {
              // Verificar se é um arquivo da OpenRouter (base64) ou uma imagem do Supabase
              const isOpenRouterFile = attachment.file_url.startsWith('openrouter:')
              const isImageFile = attachment.file_type === 'image' || attachment.file_url.includes('image')
              
              // Para arquivos da OpenRouter, extrair os dados base64
              let displayUrl = attachment.file_url
              if (isOpenRouterFile) {
                const base64Data = attachment.file_url.replace('openrouter:', '')
                // Verificar se já tem o prefixo data:
                if (base64Data.startsWith('data:')) {
                  displayUrl = base64Data
                } else {
                  // Se não tem prefixo, não é uma imagem válida para exibição
                  displayUrl = ''
                }
              }
              
              // Só renderizar como imagem se for realmente uma imagem e tiver URL válida
              if (isImageFile && displayUrl && (displayUrl.startsWith('data:') || displayUrl.startsWith('http'))) {
                return (
                  <div key={attachment.id} className="relative group flex-shrink-0">
                    <img
                      src={displayUrl}
                      alt={attachment.file_name}
                      className="w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48 object-cover rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer shadow-md"
                      onClick={() => {
                        setSelectedImage({
                          ...attachment,
                          file_url: displayUrl // Usar a URL corrigida
                        })
                        setImageModalOpen(true)
                      }}
                      title={`Clique para visualizar ${attachment.file_name}`}
                      onLoad={() => {
                        // Disparar evento customizado quando a imagem carregar
                        window.dispatchEvent(new CustomEvent('imageLoaded'))
                      }}
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-white text-xs p-1 rounded-b-lg opacity-0 group-hover:opacity-100 transition-opacity truncate">
                      {attachment.file_name}
                    </div>
                  </div>
                )
              } else {
                // Para arquivos não-imagem, mostrar um ícone de arquivo
                return (
                  <div key={attachment.id} className="relative group flex-shrink-0">
                    <div className="w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48 flex flex-col items-center justify-center rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer shadow-md bg-muted/50">
                      <div className="text-4xl mb-2">📄</div>
                      <div className="text-xs text-center px-2 text-muted-foreground truncate w-full">
                        {attachment.file_name}
                      </div>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-white text-xs p-1 rounded-b-lg opacity-0 group-hover:opacity-100 transition-opacity truncate">
                      {attachment.file_name}
                    </div>
                  </div>
                )
              }
            })}
          </div>
        )}

        {/* Conteúdo */}
        <div className={cn(
          'text-sm min-w-0 w-full',
          isUser ? 'text-right' : 'text-left'
        )}>
          {content ? (
            isUser ? (
              // Para mensagens do usuário, manter texto simples
              <div className="whitespace-pre-wrap break-words text-foreground overflow-wrap-anywhere">
                {content}
              </div>
            ) : (
              // Para mensagens da IA, renderizar markdown
              <div className="markdown-content text-foreground min-w-0 w-full overflow-hidden">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code: ({ node, inline, className, children, ...props }) => {
                      const match = /language-(\w+)/.exec(className || '')
                      const language = match ? match[1] : undefined
                      
                      // Tentar detectar filename no código
                      const codeContent = String(children).replace(/\n$/, '')
                      let filename: string | undefined
                      
                      // Detectar padrões comuns de filename
                      if (language) {
                        const firstLine = codeContent.split('\n')[0]
                        
                        // Detectar comentários com filename
                        if (firstLine.includes('//') && (firstLine.includes('.') || firstLine.includes('/'))) {
                          const filenameMatch = firstLine.match(/\/\/\s*(.+\.[a-zA-Z0-9]+)/)
                          if (filenameMatch) filename = filenameMatch[1]
                        }
                        
                        // Detectar imports/exports que indicam filename
                        if (firstLine.includes('import') || firstLine.includes('export')) {
                          if (language === 'jsx' || language === 'tsx') {
                            filename = `Component.${language}`
                          } else if (language === 'js' || language === 'ts') {
                            filename = `index.${language}`
                          }
                        }
                        
                        // Detectar HTML
                        if (language === 'html' && codeContent.includes('<!DOCTYPE')) {
                          filename = 'index.html'
                        }
                        
                        // Detectar CSS
                        if (language === 'css' && (codeContent.includes('@') || codeContent.includes('{'))) {
                          filename = 'styles.css'
                        }
                        
                        // Detectar Python
                        if (language === 'python' && (codeContent.includes('def ') || codeContent.includes('import '))) {
                          filename = 'script.py'
                        }
                      }
                      
                      return inline ? (
                        <InlineCode {...props}>
                          {children}
                        </InlineCode>
                      ) : (
                        <CodeBlock 
                          language={language} 
                          filename={filename}
                          {...props}
                        >
                          {codeContent}
                        </CodeBlock>
                      )
                    }
                  }}
                >
                  {content}
                </ReactMarkdown>
              </div>
            )
          ) : (
            isTyping && isAssistant ? (
              <div className={cn(
                'flex items-center gap-2',
                isUser ? 'justify-end' : 'justify-start'
              )}>
                <ShiningText text={getLoadingText()} />
              </div>
            ) : (
              'Mensagem vazia'
            )
          )}
        </div>

        {/* Ações da mensagem (apenas para IA) */}
        {isAssistant && content && (
          <div className="flex items-center justify-between mt-4 pt-2 border-t border-border/50">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={copyToClipboard}
                className={cn(
                  "h-8 px-2 transition-all duration-200",
                  isCopied 
                    ? "text-green-600 hover:text-green-700" 
                    : "text-muted-foreground hover:text-foreground"
                )}
                title={isCopied ? "Copiado!" : "Copiar resposta"}
              >
                {isCopied ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleEvaluation('Gostei')}
                disabled={!!currentAvaliacao || isEvaluating}
                className={cn(
                  "h-8 px-2 transition-all",
                  currentAvaliacao === 'Gostei' 
                    ? "bg-white text-black hover:bg-white/90" 
                    : "text-muted-foreground hover:text-foreground",
                  (currentAvaliacao && currentAvaliacao !== 'Gostei') && "opacity-50"
                )}
                title={currentAvaliacao ? "Já avaliado" : "Gostei da resposta"}
              >
                <ThumbsUp className="h-4 w-4" />
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleEvaluation('Não Gostei')}
                disabled={!!currentAvaliacao || isEvaluating}
                className={cn(
                  "h-8 px-2 transition-all",
                  currentAvaliacao === 'Não Gostei' 
                    ? "bg-white text-black hover:bg-white/90" 
                    : "text-muted-foreground hover:text-foreground",
                  (currentAvaliacao && currentAvaliacao !== 'Não Gostei') && "opacity-50"
                )}
                title={currentAvaliacao ? "Já avaliado" : "Não gostei da resposta"}
              >
                <ThumbsDown className="h-4 w-4" />
              </Button>
              
              {/* Exibir favicons dos sites pesquisados logo ao lado do dislike */}
              {favicons.length > 0 && !isTyping && !isWebSearching && !isThinking && (
                <div className="flex items-center gap-2 ml-2 pl-2 border-l border-border/30">
                  <span className="text-xs text-muted-foreground">Fontes:</span>
                  <AnimatedTooltip items={favicons} className="flex items-center gap-1" />
                </div>
              )}
              
              {onRegenerate && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onRegenerate}
                  className="h-8 px-2 text-muted-foreground hover:text-foreground"
                  title="Regenerar resposta"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Informações adicionais */}
        {tokens_used && (
          <div className={cn(
            'text-xs text-muted-foreground',
            isUser ? 'text-right' : 'text-left'
          )}>
            {tokens_used} tokens utilizados
          </div>
        )}
      </div>

      {/* Modal de visualização de imagem */}
      <Dialog open={imageModalOpen} onOpenChange={setImageModalOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-auto p-1 sm:p-2 md:p-4">
          <DialogTitle className="sr-only">
            {selectedImage ? `Visualizar ${selectedImage.file_name}` : 'Visualizar imagem'}
          </DialogTitle>
          <div className="relative w-full h-full flex flex-col">
            {/* Imagem */}
            {selectedImage && (
              <div className="flex flex-col items-center gap-4 w-full h-full">
                <div className="relative w-full h-full flex items-center justify-center overflow-hidden rounded-lg">
                  <img 
                    src={selectedImage.file_url} 
                    alt={selectedImage.file_name}
                    className="max-w-full max-h-[70vh] object-contain rounded-lg" 
                  />
                </div>
                
                {/* Informações e botão de download */}
                <div className="w-full flex items-center justify-between p-2 bg-background rounded-lg">
                  <div className="text-sm truncate max-w-[70%]">
                    {selectedImage.file_name}
                  </div>
                  {/* Só mostrar botão de download para imagens válidas */}
                  {selectedImage.file_url && (selectedImage.file_url.startsWith('data:') || selectedImage.file_url.startsWith('http')) && (
                    <a 
                      href={selectedImage.file_url} 
                      download={selectedImage.file_name}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 px-3 py-2 rounded-md text-sm font-medium transition-colors"
                      onClick={(e) => {
                        // Prevenir que o clique feche o modal
                        e.stopPropagation();
                      }}
                    >
                      <Download className="h-4 w-4" />
                      Download
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface ChatMessagesProps {
  messages: Message[]
  isTyping?: boolean
  isWebSearching?: boolean
  isThinking?: boolean
  className?: string
}

export function ChatMessages({ messages, isTyping = false, isWebSearching = false, isThinking = false, className }: ChatMessagesProps) {
  return (
    <div className={cn('space-y-2', className)}>
      {messages.map((message, index) => (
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
          isTyping={index === messages.length - 1 && isTyping}
          isWebSearching={index === messages.length - 1 && isWebSearching}
          isThinking={index === messages.length - 1 && isThinking}
        />
      ))}
    </div>
    )
  }