import { supabase } from './supabase'
import type { Database } from './supabase'

export type Conversation = Database['public']['Tables']['conversations']['Row']
type ConversationInsert = Database['public']['Tables']['conversations']['Insert']
export type Message = Database['public']['Tables']['messages']['Row']
type MessageInsert = Database['public']['Tables']['messages']['Insert']

// Função para mapear nomes de modelos para valores válidos da constraint
function mapModelNameToValidValue(modelName: string): string {
  const lowerName = modelName.toLowerCase()
  
  if (lowerName.includes('claude')) {
    return 'claude'
  } else if (lowerName.includes('gpt')) {
    return 'gpt-4'
  } else if (lowerName.includes('gemini')) {
    return 'gemini'
  } else {
    return 'inner-ai' // valor padrão
  }
}

// Função para categorizar conversas por período
function categorizeConversationsByPeriod(conversations: Conversation[]) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const thisWeekStart = new Date(today)
  thisWeekStart.setDate(today.getDate() - today.getDay()) // Início da semana (domingo)
  const last30DaysStart = new Date(today)
  last30DaysStart.setDate(today.getDate() - 30)

  const categorized = {
    'Hoje': [] as Conversation[],
    'Esta Semana': [] as Conversation[],
    'Últimos 30 Dias': [] as Conversation[]
  }

  conversations.forEach(conversation => {
    const conversationDate = new Date(conversation.updated_at || conversation.created_at || '')
    const conversationDay = new Date(conversationDate.getFullYear(), conversationDate.getMonth(), conversationDate.getDate())

    if (conversationDay.getTime() === today.getTime()) {
      categorized['Hoje'].push(conversation)
    } else if (conversationDate >= thisWeekStart) {
      categorized['Esta Semana'].push(conversation)
    } else if (conversationDate >= last30DaysStart) {
      categorized['Últimos 30 Dias'].push(conversation)
    }
  })

  return categorized
}

export class ConversationService {
  async createConversation(
    userId: string,
    title: string,
    modelName: string
  ): Promise<Conversation> {
    // Mapear o nome do modelo para um valor válido da constraint
    const validModelValue = mapModelNameToValidValue(modelName)
    
    const conversationData: ConversationInsert = {
      user_id: userId,
      title,
      model: validModelValue,
    }

    const { data, error } = await supabase
      .from('conversations')
      .insert(conversationData)
      .select()
      .single()

    if (error) {
      console.error('Erro ao criar conversa:', error)
      throw new Error(`Erro ao criar conversa: ${error.message}`)
    }

    return data
  }

  async getConversation(conversationId: string): Promise<Conversation | null> {
    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .eq('id', conversationId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return null // Conversa não encontrada
      }
      console.error('Erro ao buscar conversa:', error)
      throw new Error(`Erro ao buscar conversa: ${error.message}`)
    }

    return data
  }

  async getUserConversations(userId: string): Promise<Conversation[]> {
    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })

    if (error) {
      console.error('Erro ao buscar conversas do usuário:', error)
      throw new Error(`Erro ao buscar conversas: ${error.message}`)
    }

    return data || []
  }

  async getUserConversationsCategorized(userId: string) {
    const conversations = await this.getUserConversations(userId)
    return categorizeConversationsByPeriod(conversations)
  }

  categorizeConversations(conversations: Conversation[]) {
    return categorizeConversationsByPeriod(conversations)
  }

  async updateConversationTitle(
    conversationId: string,
    title: string
  ): Promise<void> {
    const { error } = await supabase
      .from('conversations')
      .update({ title, updated_at: new Date().toISOString() })
      .eq('id', conversationId)

    if (error) {
      console.error('Erro ao atualizar título da conversa:', error)
      throw new Error(`Erro ao atualizar conversa: ${error.message}`)
    }
  }

  async createMessage(
    conversationId: string,
    role: 'user' | 'assistant' | 'system',
    content: string,
    model?: string,
    tokensUsed?: number,
    metadata?: any,
    websearchJson?: any
  ): Promise<Message> {
    const messageData: MessageInsert = {
      conversation_id: conversationId,
      role,
      content,
      model: model || null,
      tokens_used: tokensUsed || null,
      has_attachments: false,
      metadata: metadata || null,
      websearch_json: websearchJson || null,
    }

    const { data, error } = await supabase
      .from('messages')
      .insert(messageData)
      .select()
      .single()

    if (error) {
      console.error('Erro ao criar mensagem:', error)
      throw new Error(`Erro ao criar mensagem: ${error.message}`)
    }

    // Atualizar o timestamp da conversa
    await this.updateConversationTimestamp(conversationId)

    return data
  }

  async getConversationMessages(conversationId: string): Promise<Message[]> {
    const { data, error } = await supabase
      .from('messages')
      .select(`
        *,
        attachments (
          id,
          file_url,
          file_name,
          file_type,
          file_size
        )
      `)
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })

    if (error) {
      console.error('Erro ao buscar mensagens da conversa:', error)
      throw new Error(`Erro ao buscar mensagens: ${error.message}`)
    }

    return data || []
  }

  async getMessageWithAttachments(messageId: string): Promise<Message | null> {
    const { data, error } = await supabase
      .from('messages')
      .select(`
        *,
        attachments (
          id,
          file_url,
          file_name,
          file_type,
          file_size
        )
      `)
      .eq('id', messageId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return null // Mensagem não encontrada
      }
      console.error('Erro ao buscar mensagem com anexos:', error)
      throw new Error(`Erro ao buscar mensagem: ${error.message}`)
    }

    return data
  }

  private async updateConversationTimestamp(conversationId: string): Promise<void> {
    const { error } = await supabase
      .from('conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', conversationId)

    if (error) {
      console.error('Erro ao atualizar timestamp da conversa:', error)
    }
  }

  async generateConversationTitle(firstMessage: string): Promise<string> {
    // Gerar um título baseado na primeira mensagem
    const words = firstMessage.trim().split(' ')
    
    if (words.length <= 6) {
      return firstMessage.trim()
    }
    
    // Pegar as primeiras 6 palavras e adicionar "..."
    return words.slice(0, 6).join(' ') + '...'
  }

  async deleteConversation(conversationId: string): Promise<void> {
    // Primeiro, deletar todas as mensagens da conversa
    const { error: messagesError } = await supabase
      .from('messages')
      .delete()
      .eq('conversation_id', conversationId)

    if (messagesError) {
      console.error('Erro ao deletar mensagens:', messagesError)
      throw new Error(`Erro ao deletar mensagens: ${messagesError.message}`)
    }

    // Depois, deletar a conversa
    const { error: conversationError } = await supabase
      .from('conversations')
      .delete()
      .eq('id', conversationId)

    if (conversationError) {
      console.error('Erro ao deletar conversa:', conversationError)
      throw new Error(`Erro ao deletar conversa: ${conversationError.message}`)
    }
  }
}

export const conversationService = new ConversationService()