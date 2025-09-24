import { useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAppStore } from '@/store/useAppStore'
import { conversationService } from '@/lib/conversation'

export function useConversationRouter() {
  const { conversationId } = useParams<{ conversationId?: string }>()
  const navigate = useNavigate()
  const { 
    currentConversationId, 
    setCurrentConversationId, 
    user 
  } = useAppStore()

  // Função para navegar para uma conversa específica
  const navigateToConversation = useCallback((id: string | null) => {
    if (id) {
      navigate(`/c/${id}`)
    } else {
      navigate('/')
    }
  }, [navigate])

  // Função para verificar se uma conversa existe e não está deletada
  const validateConversation = useCallback(async (id: string): Promise<boolean> => {
    if (!user?.id) return false
    
    try {
      const conversation = await conversationService.getConversation(id)
      // Verificar se a conversa existe, pertence ao usuário e não está deletada
      return conversation !== null && 
             conversation.user_id === user.id && 
             !conversation.deleted
    } catch (error) {
      console.error('Erro ao validar conversa:', error)
      return false
    }
  }, [user?.id])

  // Sincronizar URL com estado da aplicação (apenas quando a URL muda)
  useEffect(() => {
    const syncFromURL = async () => {
      if (!user?.id) return

      // Se há um ID na URL
      if (conversationId) {
        // Se é diferente do estado atual, validar e atualizar
        if (conversationId !== currentConversationId) {
          const isValid = await validateConversation(conversationId)
          
          if (isValid) {
            setCurrentConversationId(conversationId)
          } else {
            navigate('/', { replace: true })
          }
        }
      } else {
        // Se não há ID na URL, limpar o estado
        if (currentConversationId) {
          setCurrentConversationId(null)
        }
      }
    }

    syncFromURL()
  }, [conversationId, user?.id, validateConversation]) // Adicionado validateConversation mas é estável devido ao useCallback

  // Efeito separado para navegar quando o estado muda (apenas para novas conversas)
  useEffect(() => {
    // Se o estado mudou para uma nova conversa mas a URL não reflete isso
    if (currentConversationId && !conversationId) {
      navigate(`/c/${currentConversationId}`, { replace: true })
    }
  }, [currentConversationId, conversationId, navigate])

  return {
    conversationId,
    navigateToConversation,
    validateConversation
  }
}