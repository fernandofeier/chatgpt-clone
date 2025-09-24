import { create } from 'zustand'
import { Database } from '@/lib/supabase'

type User = Database['public']['Tables']['users']['Row']
type Conversation = Database['public']['Tables']['conversations']['Row']
type Message = Database['public']['Tables']['messages']['Row']
type Model = Database['public']['Tables']['models']['Row']
type Provider = Database['public']['Tables']['providers']['Row']

interface AppState {
  // User state
  user: User | null
  setUser: (user: User | null) => void
  updateUserBalance: (newBalance: number) => void
  
  // Conversations state
  conversations: Conversation[]
  setConversations: (conversations: Conversation[]) => void
  addConversation: (conversation: Conversation) => void
  updateConversation: (id: string, updates: Partial<Conversation>) => void
  deleteConversation: (id: string) => void
  
  // Current conversation
  currentConversationId: string | null
  setCurrentConversationId: (id: string | null) => void
  
  // Messages state
  messages: Message[]
  setMessages: (messages: Message[]) => void
  addMessage: (message: Message) => void
  updateMessage: (id: string, updates: Partial<Message>) => void
  
  // Models state
  models: Model[]
  setModels: (models: Model[]) => void
  updateModel: (id: string, updates: Partial<Model>) => void
  
  // Providers state
  providers: Provider[]
  setProviders: (providers: Provider[]) => void
  updateProvider: (id: string, updates: Partial<Provider>) => void
  
  // UI state
  selectedModel: string
  setSelectedModel: (model: string) => void
  selectedModelData: Model | null
  setSelectedModelData: (modelData: Model | null) => void
  sidebarCollapsed: boolean
  setSidebarCollapsed: (collapsed: boolean) => void
  
  // Loading states
  isLoading: boolean
  setIsLoading: (loading: boolean) => void
  isTyping: boolean
  setIsTyping: (typing: boolean) => void
  
  // Realtime connection status
  isRealtimeConnected: boolean
  setIsRealtimeConnected: (connected: boolean) => void
}

export const useAppStore = create<AppState>((set) => ({
  // User state
  user: null,
  setUser: (user) => set({ user }),
  updateUserBalance: (newBalance) => 
    set((state) => ({
      user: state.user ? { ...state.user, balance: newBalance } : null
    })),
  
  // Conversations state
  conversations: [],
  setConversations: (conversations) => set({ conversations }),
  addConversation: (conversation) => 
    set((state) => ({ conversations: [conversation, ...state.conversations] })),
  updateConversation: (id, updates) =>
    set((state) => ({
      conversations: state.conversations.map((conv) =>
        conv.id === id ? { ...conv, ...updates } : conv
      ),
    })),
  deleteConversation: (id) =>
    set((state) => ({
      conversations: state.conversations.filter((conv) => conv.id !== id),
      currentConversationId: state.currentConversationId === id ? null : state.currentConversationId,
    })),
  
  // Current conversation
  currentConversationId: null,
  setCurrentConversationId: (id) => set({ currentConversationId: id }),
  
  // Messages state
  messages: [],
  setMessages: (messages) => set({ messages }),
  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),
  updateMessage: (id, updates) =>
    set((state) => ({
      messages: state.messages.map((msg) =>
        msg.id === id ? { ...msg, ...updates } : msg
      ),
    })),
  
  // Models state
  models: [],
  setModels: (models) => set({ models }),
  updateModel: (id, updates) =>
    set((state) => ({
      models: state.models.map((model) =>
        model.id === id ? { ...model, ...updates } : model
      ),
    })),
  
  // Providers state
  providers: [],
  setProviders: (providers) => set({ providers }),
  updateProvider: (id, updates) =>
    set((state) => ({
      providers: state.providers.map((provider) =>
        provider.id === id ? { ...provider, ...updates } : provider
      ),
    })),
  
  // UI state
  selectedModel: '', // Inicializar vazio para permitir seleção dinâmica
  setSelectedModel: (model) => set({ selectedModel: model }),
  selectedModelData: null,
  setSelectedModelData: (modelData) => set({ selectedModelData: modelData }),
  sidebarCollapsed: false,
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  
  // Loading states
  isLoading: false,
  setIsLoading: (loading) => set({ isLoading: loading }),
  isTyping: false,
  setIsTyping: (typing) => set({ isTyping: typing }),
  
  // Realtime connection status
  isRealtimeConnected: false,
  setIsRealtimeConnected: (connected) => set({ isRealtimeConnected: connected }),
}))