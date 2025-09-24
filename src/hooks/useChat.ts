import { useState, useCallback, useEffect } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { conversationService } from '@/lib/conversation'
import { openRouterService } from '@/lib/openrouter'
import { userService } from '@/lib/user'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'
import type { Database } from '@/lib/supabase'

type BaseMessage = Database['public']['Tables']['messages']['Row']
type Attachment = Database['public']['Tables']['attachments']['Row']
type Conversation = Database['public']['Tables']['conversations']['Row']

// Tipo estendido para Message que inclui anexos
export interface Message extends BaseMessage {
  attachments?: Attachment[]
}

interface ChatState {
  messages: Message[]
  isLoading: boolean
  error: string | null
}

interface SendMessageOptions {
  reasoning?: boolean
  webSearch?: boolean
  attachments?: string[]
  fileInfos?: {[key: string]: {name: string, type: string}}
}

export function useChat() {
  const { 
    user, 
    currentConversationId, 
    setCurrentConversationId, 
    selectedModelData, 
    addConversation,
    updateUserBalance,
    isTyping,
    setIsTyping
  } = useAppStore()

  const [chatState, setChatState] = useState<ChatState>({
    messages: [],
    isLoading: false,
    error: null,
  })

  const [isWebSearching, setIsWebSearching] = useState(false)
  const [isThinking, setIsThinking] = useState(false)
  const [abortController, setAbortController] = useState<AbortController | null>(null)

  // Limpar mensagens temporárias quando o componente for desmontado ou conversa mudar
  useEffect(() => {
    return () => {
      setChatState(prev => ({
        ...prev,
        messages: prev.messages.filter(msg => !msg.id.startsWith('temp-'))
      }))
    }
  }, [currentConversationId])

  // Limpar mensagens quando currentConversationId se torna null (volta para home)
  useEffect(() => {
    if (currentConversationId === null) {
      console.log('🏠 Limpando mensagens - voltando para home')
      setChatState({
        messages: [],
        isLoading: false,
        error: null,
      })
      setIsTyping(false)
      setIsWebSearching(false)
      setIsThinking(false)
    }
  }, [currentConversationId, setIsTyping])

  const loadConversationMessages = useCallback(async (conversationId: string) => {
    try {
      setChatState(prev => ({ ...prev, isLoading: true, error: null }))
      
      const messages = await conversationService.getConversationMessages(conversationId)
      
      setChatState(prev => ({
        ...prev,
        messages,
        isLoading: false,
      }))
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error)
      setChatState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        isLoading: false,
      }))
    }
  }, [])

  const stopGeneration = useCallback(() => {
    console.log('🛑 Parando geração de resposta...')
    if (abortController) {
      abortController.abort()
      setAbortController(null)
      setIsTyping(false)
      setIsWebSearching(false)
      setIsThinking(false)
      
      // Remover mensagem temporária
      setChatState(prev => ({
        ...prev,
        messages: prev.messages.filter(msg => !msg.id.startsWith('temp-'))
      }))
      
      console.log('✅ Geração de resposta interrompida')
    }
  }, [abortController])

  const sendMessage = useCallback(async (
    content: string,
    options: SendMessageOptions = {}
  ) => {
    console.log('🎯 sendMessage chamado:', { content: content.substring(0, 50), options })
    
    if (!user || !selectedModelData) {
      console.error('❌ Usuário ou modelo não selecionado:', { user, selectedModelData })
      throw new Error('Usuário ou modelo não selecionado')
    }

    if (!content.trim()) {
      console.log('❌ Mensagem rejeitada: conteúdo vazio')
      return
    }

    // Verificar se o usuário tem saldo suficiente
    const hasBalance = await userService.hasEnoughBalance(user.id, selectedModelData.price)
    if (!hasBalance) {
      const errorMessage = `Saldo insuficiente. Você precisa de ${selectedModelData.price} créditos para usar este modelo.`
      console.error('❌ Saldo insuficiente:', errorMessage)
      setChatState(prev => ({
        ...prev,
        error: errorMessage
      }))
      throw new Error(errorMessage)
    }

    // Etapa 1: Processar anexos para upload ANTES de criar a mensagem
    const processedAttachmentsForApi: any[] = [];
    if (options.attachments && options.attachments.length > 0) {
      if (!selectedModelData.file) {
        const errorMessage = `O modelo "${selectedModelData.name}" não suporta upload de arquivos.`;
        toast.error(errorMessage);
        throw new Error(errorMessage);
      }

      console.log('📎 Processando anexos para API...');
      for (const attachmentUrl of options.attachments) {
        if (attachmentUrl.startsWith('openrouter:data:application/pdf')) {
          const base64Data = attachmentUrl.replace('openrouter:', '');
          // Obter o nome original do arquivo das fileInfos
          const originalFileName = options.fileInfos?.[attachmentUrl]?.name || 'document.pdf';
          // Formato correto conforme documentação OpenRouter
          processedAttachmentsForApi.push({ 
            type: 'file', 
            file: {
              filename: originalFileName,
              file_data: base64Data
            }
          });
          console.log('✅ PDF processado com formato correto da OpenRouter:', originalFileName);
        } else if (attachmentUrl.startsWith('openrouter:data:image')) {
            const base64Data = attachmentUrl.replace('openrouter:', '');
            processedAttachmentsForApi.push({ type: 'image_url', image_url: { url: base64Data } });
        } else {
          // Para URLs de imagem do Supabase Storage
          processedAttachmentsForApi.push({ type: 'image_url', image_url: { url: attachmentUrl } });
        }
      }
      console.log('✅ Anexos processados para a API:', processedAttachmentsForApi);
    }

    console.log('📤 Iniciando envio de mensagem:', { content, options, modelPrice: selectedModelData.price })

    try {
      console.log('🚀 Iniciando sendMessage...')
      
      // Criar AbortController para permitir cancelamento
      const controller = new AbortController()
      setAbortController(controller)
      
      setIsTyping(true)
      setIsWebSearching(options.webSearch || false)
      setIsThinking(options.reasoning || false)
      setChatState(prev => ({ ...prev, error: null }))

      let conversationId = currentConversationId
      let conversation: Conversation | null = null

      // Se não há conversa atual, criar uma nova
      if (!conversationId) {
        console.log('🆕 Criando nova conversa...')
        const title = await conversationService.generateConversationTitle(content)
        conversation = await conversationService.createConversation(
          user.id,
          title,
          selectedModelData.name
        )
        conversationId = conversation.id
        setCurrentConversationId(conversationId)
        addConversation(conversation)
        console.log('✅ Nova conversa criada:', conversation)
      } else {
        console.log('📝 Usando conversa existente:', conversationId)
      }

      // Criar mensagem do usuário
      console.log('💬 Criando mensagem do usuário no Supabase...')
      const userMessage = await conversationService.createMessage(
        conversationId,
        'user',
        content,
        selectedModelData.model_id, // Usar selectedModelData.model_id
        0, // tokens_used para mensagem do usuário
        { userInput: true, timestamp: new Date().toISOString() }, // metadata básico
        null // websearch_json não aplicável para mensagem do usuário
      )
      console.log('✅ Mensagem do usuário criada:', userMessage)

      // Salvar anexos se existirem
      let userMessageWithAttachments = userMessage
      if (options.attachments && options.attachments.length > 0) {
        console.log('📎 Salvando anexos da mensagem...')
        const attachments = []
        
        // Salvar todos os anexos primeiro
        for (const attachmentUrl of options.attachments) {
          try {
            // Determinar tipo e nome do arquivo
            let fileName: string
            let fileType: string
            
            if (attachmentUrl.startsWith('openrouter:')) {
              // É um arquivo da OpenRouter (base64)
              const base64Data = attachmentUrl.replace('openrouter:', '')
              let mimeType = ''
              
              if (base64Data.startsWith('data:')) {
                mimeType = base64Data.split(';')[0].split(':')[1]
              }
              
              console.log('🔍 Detectando tipo de arquivo OpenRouter:', {
                mimeType,
                base64Preview: base64Data.substring(0, 50) + '...'
              })
              
              // Determinar fileType baseado no MIME type (apenas PDF e imagens)
              if (mimeType?.includes('pdf')) {
                fileType = 'pdf'
                // Usar o nome original do arquivo das fileInfos
                fileName = options.fileInfos?.[attachmentUrl]?.name || 'document.pdf'
              } else if (mimeType?.startsWith('image/')) {
                fileType = 'image'
                // Usar o nome original do arquivo das fileInfos ou gerar um baseado na extensão
                const originalName = options.fileInfos?.[attachmentUrl]?.name
                if (originalName) {
                  fileName = originalName
                } else {
                  const extension = mimeType.split('/')[1] || 'jpg'
                  fileName = `image.${extension}`
                }
              } else {
                // Tipo não suportado
                console.warn('⚠️ Tipo de arquivo não suportado:', mimeType)
                fileType = 'unsupported'
                fileName = 'unsupported.file'
              }
            } else {
              // É uma imagem do Supabase Storage
              fileName = attachmentUrl.split('/').pop() || 'image.jpg'
              fileType = 'image'
            }
            
            console.log('📁 Tipo de arquivo determinado:', {
              fileName,
              fileType,
              attachmentUrl: attachmentUrl.substring(0, 100) + '...'
            })
            
            const { data: attachmentData, error: attachmentError } = await supabase
              .from('attachments')
              .insert({
                message_id: userMessage.id,
                file_url: attachmentUrl,
                file_name: fileName,
                file_type: fileType,
                file_size: null // Não temos o tamanho aqui, mas podemos adicionar depois se necessário
              })
              .select()
              .single()
            
            if (attachmentError) {
              console.error('❌ Erro ao salvar anexo:', attachmentError)
            } else {
              console.log('✅ Anexo salvo:', fileName)
              attachments.push(attachmentData)
            }
          } catch (error) {
            console.error('❌ Erro ao processar anexo:', error)
          }
        }
        
        // Atualizar has_attachments na mensagem apenas se anexos foram salvos
        if (attachments.length > 0) {
          await supabase
            .from('messages')
            .update({ has_attachments: true })
            .eq('id', userMessage.id)
          
          // Buscar a mensagem completa com anexos do banco
          console.log('🔍 Buscando mensagem com anexos do banco de dados...')
          const messageWithAttachments = await conversationService.getMessageWithAttachments(userMessage.id)
          if (messageWithAttachments) {
            userMessageWithAttachments = messageWithAttachments
            console.log('✅ Mensagem com anexos carregada do banco:', {
              messageId: userMessageWithAttachments.id,
              hasAttachments: userMessageWithAttachments.has_attachments,
              attachmentsCount: userMessageWithAttachments.attachments?.length || 0,
              attachments: userMessageWithAttachments.attachments
            })
          } else {
            // Fallback: adicionar anexos manualmente
            console.log('⚠️ Não foi possível carregar mensagem do banco, usando fallback')
            userMessageWithAttachments = {
              ...userMessage,
              attachments,
              has_attachments: true
            }
            console.log('📎 Mensagem com anexos (fallback):', {
              messageId: userMessageWithAttachments.id,
              hasAttachments: userMessageWithAttachments.has_attachments,
              attachmentsCount: userMessageWithAttachments.attachments?.length || 0,
              attachments: userMessageWithAttachments.attachments
            })
          }
        }
        
        console.log('✅ Anexos salvos e mensagem atualizada')
      }

      // Preparar mensagens para a API (incluindo a nova mensagem do usuário)
      const currentMessages = [...chatState.messages, userMessageWithAttachments]
      
      // Atualizar estado local com a mensagem do usuário (com anexos se existirem)
      console.log('📱 Adicionando mensagem do usuário ao estado local...')
      setChatState(prev => {
        // Verificar se a mensagem já existe para evitar duplicação
        const messageExists = prev.messages.some(msg => msg.id === userMessage.id)
        if (messageExists) {
          console.log('⚠️ Mensagem já existe no estado, atualizando com anexos')
          // Atualizar a mensagem existente com os anexos
          return {
            ...prev,
            messages: prev.messages.map(msg => 
              msg.id === userMessage.id ? userMessageWithAttachments : msg
            )
          }
        }
        
        const newMessages = [...prev.messages, userMessageWithAttachments]
        console.log('📋 Estado de mensagens atualizado:', {
          totalMessages: newMessages.length,
          lastMessage: {
            id: userMessageWithAttachments.id,
            hasAttachments: userMessageWithAttachments.has_attachments,
            attachmentsCount: userMessageWithAttachments.attachments?.length || 0
          }
        })
        return {
          ...prev,
          messages: newMessages,
        }
      })

      // Mapear mensagens do histórico para a API
      const historyMessages = currentMessages
        .filter(msg => msg.id !== userMessage.id) // Excluir a mensagem atual do histórico
        .map(msg => {
          // Lógica de mapeamento para mensagens antigas (pode ser simplificada se não tiverem anexos)
          return {
            role: msg.role as 'user' | 'assistant' | 'system',
            content: msg.content || ''
          }
        });

      // Construir a mensagem atual do usuário com o texto e os anexos processados
      const currentUserMessageForApi = {
        role: 'user' as const,
        content: [
          { type: 'text' as const, text: content },
          ...processedAttachmentsForApi
        ]
      };

      // Combinar histórico com a mensagem atual
      const apiMessages = [...historyMessages, currentUserMessageForApi];

      console.log('🔄 Mensagens preparadas para API:', {
        totalMessages: apiMessages.length,
        model: selectedModelData.model_id,
        messages: apiMessages.map(msg => ({
          role: msg.role,
          contentType: typeof msg.content,
          hasAttachments: Array.isArray(msg.content) && msg.content.some(c => c.type === 'file' || c.type === 'image_url'),
          content: Array.isArray(msg.content) ? 
            msg.content.map(c => ({
              type: c.type,
              hasData: c.type === 'file' ? !!c.file?.file_data : c.type === 'image_url' ? !!c.image_url?.url : false,
              dataPreview: c.type === 'file' ? c.file?.file_data?.substring(0, 100) + '...' : 
                          c.type === 'image_url' ? c.image_url?.url?.substring(0, 100) + '...' : 
                          c.type === 'text' ? c.text : 'N/A'
            })) : 
            typeof msg.content === 'string' ? msg.content.substring(0, 50) + '...' : msg.content
        })),
        options
      })

      // Log completo da última mensagem se tiver anexos
      const lastMessage = apiMessages[apiMessages.length - 1]
      if (Array.isArray(lastMessage?.content)) {
        console.log('📎 Detalhes da última mensagem com anexos:', {
          role: lastMessage.role,
          contentParts: lastMessage.content.map(part => ({
            type: part.type,
            textContent: part.type === 'text' ? part.text : undefined,
            fileData: part.type === 'file' ? part.file : undefined,
            imageUrl: part.type === 'image_url' ? part.image_url : undefined
          }))
        })
      }

      // Criar mensagem da IA temporária para mostrar o streaming
      const tempAssistantId = `temp-${Date.now()}`
      const tempAssistantMessage: Message = {
        id: tempAssistantId,
        conversation_id: conversationId,
        role: 'assistant',
        content: '',
        model: selectedModelData.model_id, // Corrigido: usar model (campo do Supabase)
        tokens_used: null,
        has_attachments: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      console.log('🤖 Criando mensagem temporária da IA:', tempAssistantId)
      // Atualizar estado local com a mensagem da IA temporária
      setChatState(prev => {
        // Remover qualquer mensagem temporária existente antes de adicionar a nova
        const filteredMessages = prev.messages.filter(msg => !msg.id.startsWith('temp-'))
        const newMessages = [...filteredMessages, tempAssistantMessage]
        console.log('📋 Estado com mensagem temporária:', newMessages.length, 'mensagens')
        return {
          ...prev,
          messages: newMessages,
        }
      })

      let fullResponse = ''
      let chunkCount = 0
      let totalTokensUsed = 0
      let requestMetadata: any = null
      let responseMetadata: any = null
      let websearchData: any = null

      // Fazer chamada streaming para a OpenRouter
      console.log('🚀 Iniciando streaming com OpenRouter...')
      console.log('📡 Parâmetros do streaming:', {
        modelId: selectedModelData.model_id,
        messagesCount: apiMessages.length,
        options
      })
      
      try {
        const stream = openRouterService.streamChatCompletion(
          selectedModelData.model_id,
          apiMessages,
          {
            reasoning: options.reasoning,
            webSearch: options.webSearch,
            signal: controller.signal,
          }
        )

        console.log('📡 Stream criado, iniciando processamento...')

        // Processar stream
        for await (const chunk of stream) {
          chunkCount++
          
          // Extrair conteúdo e metadata do chunk
          const content = typeof chunk === 'string' ? chunk : chunk.content
          const metadata = typeof chunk === 'object' ? chunk.metadata : null
          const websearchChunk = typeof chunk === 'object' ? chunk.websearchData : null
          const tokensFromChunk = typeof chunk === 'object' ? chunk.tokensUsed : null
          
          fullResponse += content
          
          // Capturar tokens se disponível no chunk
          if (tokensFromChunk) {
            totalTokensUsed = tokensFromChunk
            console.log('📊 Tokens capturados do chunk:', totalTokensUsed)
          }
          
          // Capturar metadata se disponível
          if (metadata) {
            if (metadata.requestBody || metadata.requestMetadata) {
              requestMetadata = metadata.requestBody || metadata.requestMetadata
            }
            if (metadata.chunk) {
              responseMetadata = metadata.chunk
            }
          }
          
          // Capturar dados de websearch se disponível
          if (websearchChunk) {
            websearchData = websearchChunk
            console.log('🔍 Dados de websearch capturados:', websearchChunk.substring(0, 100) + '...')
          }
          
          console.log(`📝 Chunk ${chunkCount} recebido:`, {
            chunkLength: content.length,
            totalLength: fullResponse.length,
            hasMetadata: !!metadata,
            hasWebsearch: !!websearchChunk,
            hasTokens: !!tokensFromChunk,
            preview: content.substring(0, 30) + (content.length > 30 ? '...' : '')
          })
          
          // Atualizar mensagem da IA em tempo real
          setChatState(prev => ({
            ...prev,
            messages: prev.messages.map(msg =>
              msg.id === tempAssistantId
                ? { ...msg, content: fullResponse }
                : msg
            ),
          }))
        }

        // Capturar dados finais do stream - método mais direto
        console.log('🔍 Tentando capturar dados finais do stream...')
        try {
          // O stream já foi consumido, mas vamos tentar obter o valor de retorno
          const streamIterator = stream as any
          if (streamIterator.return) {
            const finalResult = await streamIterator.return(undefined)
            if (finalResult?.value) {
              console.log('📊 Dados finais do stream capturados:', finalResult.value)
              
              if (finalResult.value.tokensUsed) {
                totalTokensUsed = finalResult.value.tokensUsed
                console.log('📊 Tokens finais capturados:', totalTokensUsed)
              }
              if (finalResult.value.requestMetadata) {
                requestMetadata = finalResult.value.requestMetadata
                console.log('📋 Request metadata capturado')
              }
              if (finalResult.value.responseMetadata) {
                responseMetadata = finalResult.value.responseMetadata
                console.log('📋 Response metadata capturado')
              }
              if (finalResult.value.websearchJson) {
                websearchData = finalResult.value.websearchJson
                console.log('🔍 Websearch JSON capturado:', finalResult.value.websearchJson.substring(0, 100) + '...')
              }
            }
          }
        } catch (finalDataError) {
          console.warn('⚠️ Erro ao capturar dados finais do stream:', finalDataError)
        }
      } catch (streamError) {
        console.error('💥 Erro durante o streaming:', streamError)
        throw streamError
      }

      console.log('✅ Streaming concluído:', {
        totalChunks: chunkCount,
        totalLength: fullResponse.length,
        totalTokens: totalTokensUsed,
        hasMetadata: !!requestMetadata,
        hasWebsearch: !!websearchData,
        preview: fullResponse.substring(0, 100) + (fullResponse.length > 100 ? '...' : '')
      })

      // Salvar mensagem final da IA no Supabase
      if (fullResponse) {
        console.log('💾 Salvando mensagem da IA no Supabase...')
        
        // Preparar metadata completo
        const completeMetadata = {
          request: requestMetadata,
          response: responseMetadata,
          streamChunks: chunkCount,
          timestamp: new Date().toISOString()
        }
        
        const finalAssistantMessage = await conversationService.createMessage(
          conversationId,
          'assistant',
          fullResponse,
          selectedModelData.model_id, // Corrigido: usar selectedModelData.model_id
          totalTokensUsed,
          completeMetadata,
          websearchData
        )
        console.log('✅ Mensagem da IA salva no Supabase:', finalAssistantMessage)

        // Descontar créditos do usuário após resposta bem-sucedida
        console.log('💰 Descontando créditos do usuário...')
        const deductionSuccess = await userService.deductBalance(user.id, selectedModelData.price)
        if (!deductionSuccess) {
          console.error('⚠️ Falha ao descontar créditos, mas mensagem foi enviada')
        } else {
          console.log('✅ Créditos descontados com sucesso')
          // Atualizar o saldo no store
          const newBalance = (user.balance || 0) - selectedModelData.price
          updateUserBalance(newBalance)
        }

        // Substituir a mensagem temporária pela mensagem real
        console.log('🔄 Substituindo mensagem temporária pela final...')
        setChatState(prev => {
          // Verificar se a mensagem final já existe
          const finalMessageExists = prev.messages.some(msg => msg.id === finalAssistantMessage.id)
          if (finalMessageExists) {
            console.log('⚠️ Mensagem final já existe, apenas removendo temporária')
            return {
              ...prev,
              messages: prev.messages.filter(msg => msg.id !== tempAssistantId)
            }
          }
          
          const updatedMessages = prev.messages.filter(msg => msg.id !== tempAssistantId)
          updatedMessages.push(finalAssistantMessage)
          console.log('📋 Estado final de mensagens:', updatedMessages.length, 'mensagens')
          return {
            ...prev,
            messages: updatedMessages,
          }
        })
      }

      console.log('🎉 Envio de mensagem concluído com sucesso!')

    } catch (error) {
      console.error('❌ Erro ao enviar mensagem:', error)
      
      // Remover mensagem temporária em caso de erro
      console.log('🧹 Removendo mensagem temporária devido ao erro...')
      setChatState(prev => {
        const filteredMessages = prev.messages.filter(msg => !msg.id.startsWith('temp-'))
        console.log('📋 Mensagens após limpeza:', filteredMessages.length, 'mensagens')
        return {
          ...prev,
          error: error instanceof Error ? error.message : 'Erro ao enviar mensagem',
          messages: filteredMessages,
        }
      })
      
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido'
      console.error('🚨 Erro detalhado:', {
        message: errorMessage,
        stack: error instanceof Error ? error.stack : undefined,
        error
      })
      
      throw error
    } finally {
      console.log('🏁 Finalizando sendMessage...')
      setAbortController(null)
      setIsTyping(false)
      setIsWebSearching(false)
      setIsThinking(false)
    }
  }, [
    user,
    selectedModelData,
    currentConversationId,
    setCurrentConversationId,
    addConversation,
    chatState.messages,
    setIsTyping,
    updateUserBalance,
  ])

  const startNewConversation = useCallback(() => {
    setCurrentConversationId(null)
    setChatState({
      messages: [],
      isLoading: false,
      error: null,
    })
    // Garantir que isTyping seja resetado
    setIsTyping(false)
    setIsWebSearching(false)
    setIsThinking(false)
  }, [setCurrentConversationId, setIsTyping])

  const switchConversation = useCallback(async (conversationId: string) => {
    setCurrentConversationId(conversationId)
    await loadConversationMessages(conversationId)
  }, [setCurrentConversationId, loadConversationMessages])

  return {
    messages: chatState.messages,
    isLoading: chatState.isLoading,
    error: chatState.error,
    isTyping,
    isWebSearching,
    isThinking,
    sendMessage,
    stopGeneration,
    startNewConversation,
    switchConversation,
    loadConversationMessages,
  }
}