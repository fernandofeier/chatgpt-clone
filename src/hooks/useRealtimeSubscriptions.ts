import { useEffect, useRef } from 'react'
import { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { useAppStore } from '@/store/useAppStore'
import { toast } from 'sonner'

export function useRealtimeSubscriptions() {
  const channelsRef = useRef<RealtimeChannel[]>([])
  const {
    user,
    setUser,
    updateUserBalance,
    conversations,
    setConversations,
    addConversation,
    updateConversation,
    deleteConversation,
    currentConversationId,
    messages,
    setMessages,
    addMessage
  } = useAppStore()

  useEffect(() => {
    if (!user) return

    // Limpar canais existentes
    channelsRef.current.forEach(channel => {
      supabase.removeChannel(channel)
    })
    channelsRef.current = []

    // 1. Subscription para mudanças no usuário (créditos, plano, etc.)
    const userChannel = supabase
      .channel(`user-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'users',
          filter: `id=eq.${user.id}`
        },
        (payload) => {
          if (payload.eventType === 'UPDATE' && payload.new) {
            const updatedUser = payload.new as typeof user
            setUser(updatedUser)
          }
        }
      )
      .subscribe()

    // 2. Subscription para conversas do usuário
    const conversationsChannel = supabase
      .channel(`conversations-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          switch (payload.eventType) {
            case 'INSERT':
              if (payload.new) {
                const newConversation = payload.new as any
                addConversation(newConversation)
              }
              break
              
            case 'UPDATE':
              if (payload.new) {
                const updatedConversation = payload.new as any
                updateConversation(updatedConversation.id, updatedConversation)
              }
              break
              
            case 'DELETE':
              if (payload.old) {
                deleteConversation(payload.old.id)
                toast.info('Conversa removida')
              }
              break
          }
        }
      )
      .subscribe()

    // 3. Subscription para mensagens da conversa atual
    let messagesChannel: RealtimeChannel | null = null
    
    if (currentConversationId) {
      messagesChannel = supabase
        .channel(`messages-${currentConversationId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'messages',
            filter: `conversation_id=eq.${currentConversationId}`
          },
          (payload) => {
            switch (payload.eventType) {
              case 'INSERT':
                if (payload.new) {
                  const newMessage = payload.new as any
                  // Só adicionar se não for uma mensagem nossa (evitar duplicatas)
                  const messageExists = messages.some(msg => msg.id === newMessage.id)
                  if (!messageExists) {
                    addMessage(newMessage)
                  }
                }
                break
                
              case 'UPDATE':
                if (payload.new) {
                  const updatedMessage = payload.new as any
                  setMessages(messages.map(msg => 
                    msg.id === updatedMessage.id ? updatedMessage : msg
                  ))
                }
                break
            }
          }
        )
        .subscribe()
    }

    // 4. Subscription para modelos (para detectar ativação/desativação)
    const modelsChannel = supabase
      .channel('models-global')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'models'
        },
        (payload) => {
          if (payload.eventType === 'UPDATE' && payload.new && payload.old) {
            const newModel = payload.new as any
            const oldModel = payload.old as any
            
            // Notificar sobre mudanças de status
            if (oldModel.active !== newModel.active) {
              if (newModel.active) {
                toast.success(`Modelo ${newModel.name} foi ativado`)
              } else {
                toast.warning(`Modelo ${newModel.name} foi desativado`)
              }
            }
          }
        }
      )
      .subscribe()

    // 5. Subscription para providers (para detectar mudanças de status)
    const providersChannel = supabase
      .channel('providers-global')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'providers'
        },
        (payload) => {
          if (payload.eventType === 'UPDATE' && payload.new && payload.old) {
            const newProvider = payload.new as any
            const oldProvider = payload.old as any
            
            // Notificar sobre mudanças de status
            if (oldProvider.active !== newProvider.active) {
              if (newProvider.active) {
                toast.success(`Provider ${newProvider.name} foi ativado`)
              } else {
                toast.warning(`Provider ${newProvider.name} foi desativado`)
              }
            }
          }
        }
      )
      .subscribe()

    // Armazenar referências dos canais
    channelsRef.current = [
      userChannel,
      conversationsChannel,
      modelsChannel,
      providersChannel
    ]

    if (messagesChannel) {
      channelsRef.current.push(messagesChannel)
    }

    // Cleanup function
    return () => {
      channelsRef.current.forEach(channel => {
        supabase.removeChannel(channel)
      })
      channelsRef.current = []
    }
  }, [user?.id, currentConversationId])

  // Função para forçar refresh de dados específicos
  const refreshData = {
    user: async () => {
      if (!user) return
      
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single()
        
      if (data && !error) {
        setUser(data)
      }
    },
    
    conversations: async () => {
      if (!user) return
      
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })
        
      if (data && !error) {
        setConversations(data)
      }
    },
    
    messages: async () => {
      if (!currentConversationId) return
      
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', currentConversationId)
        .order('created_at', { ascending: true })
        
      if (data && !error) {
        setMessages(data)
      }
    }
  }

  return {
    refreshData
  }
}