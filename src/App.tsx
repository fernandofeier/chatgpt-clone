import { useEffect, useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import { Sidebar } from '@/components/sidebar'
import { ChatArea } from '@/components/ChatArea'
import LoginPage from '@/components/LoginPage'
import { ProtectedRoute } from '@/components/protectedroute'
import { PWAInstallPrompt } from '@/components/PWAInstallPrompt'
import { useAppStore } from '@/store/useAppStore'
import { useRealtimeSubscriptions } from '@/hooks/useRealtimeSubscriptions'
import { supabase } from '@/lib/supabase'
import { authService } from '@/lib/auth'

function ChatApp() {
  // Estado para controlar se é dispositivo móvel
  const [isMobile, setIsMobile] = useState(false)
  // Inicializar o sidebar como aberto apenas em desktop
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const { setSelectedModelData, setSelectedModel, user } = useAppStore()
  
  // Verificar o tamanho da tela e ajustar os estados
  useEffect(() => {
    // Função para verificar se é dispositivo móvel
    const checkMobile = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      // Em dispositivos móveis, o sidebar deve estar fechado por padrão
      // Em desktop, o sidebar deve estar aberto por padrão
      setIsSidebarOpen(!mobile)
    }
    
    // Verificar inicialmente
    checkMobile()
    
    // Adicionar listener para redimensionamento
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])
  
  // Inicializar subscriptions do realtime quando o usuário estiver logado
  useRealtimeSubscriptions()

  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Carregar modelo padrão
        const { data: defaultModel } = await supabase
          .from('models')
          .select('*')
          .eq('active', true)
          .eq('deleted', false)
          .eq('default_model', true)
          .order('order', { ascending: true })
          .single()

        if (defaultModel) {
          setSelectedModelData(defaultModel)
          // Definir também o selectedModel para o ModelSelect
          const formattedName = defaultModel.name.toLowerCase().replace(/\s+/g, "-").replace(/\./g, "")
          setSelectedModel(formattedName)
          console.log('✅ Modelo padrão carregado:', defaultModel.name, 'formatted:', formattedName)
        } else {
          // Se não encontrar modelo padrão, pegar o primeiro modelo ativo
          const { data: firstModel } = await supabase
            .from('models')
            .select('*')
            .eq('active', true)
            .eq('deleted', false)
            .order('order', { ascending: true })
            .limit(1)
            .single()

          if (firstModel) {
            setSelectedModelData(firstModel)
            // Definir também o selectedModel para o ModelSelect
            const formattedName = firstModel.name.toLowerCase().replace(/\s+/g, "-").replace(/\./g, "")
            setSelectedModel(formattedName)
            console.log('✅ Primeiro modelo ativo carregado:', firstModel.name, 'formatted:', formattedName)
          }
        }
      } catch (error) {
        console.error('Erro ao carregar modelo padrão:', error)
      }
    }

    // Só inicializar se o usuário estiver logado e apenas uma vez por sessão
    if (user?.id) {
      initializeApp()
    }
  }, [setSelectedModelData, setSelectedModel, user?.id])

  return (
    <div className="flex h-screen bg-background relative">
      {/* O botão de menu foi movido para o ChatArea */}
      
      <Sidebar 
        isOpen={isSidebarOpen} 
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
      />
      <ChatArea 
        className={!isSidebarOpen ? "w-full" : undefined} 
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
        isMobile={isMobile}
      />
    </div>
  )
}

function App() {
  const { setUser } = useAppStore()

  useEffect(() => {
    // Listener para mudanças no estado de autenticação
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('🔐 Auth state changed:', event, session?.user?.id)
        
        if (event === 'SIGNED_IN' && session?.user) {
          // Usuário logou - carregar dados completos
          try {
            const userData = await authService.getCurrentUserData()
            if (userData) {
              setUser(userData)
              console.log('✅ Usuário logado:', userData.email)
            }
          } catch (error) {
            console.error('Erro ao carregar dados do usuário:', error)
          }
        } else if (event === 'SIGNED_OUT') {
          // Usuário deslogou - limpar estado
          setUser(null)
          console.log('🚪 Usuário deslogado')
        } else if (event === 'TOKEN_REFRESHED' && session?.user) {
          // Token foi renovado - manter usuário logado
          console.log('🔄 Token renovado para:', session.user.id)
        }
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [setUser])

  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div className="relative">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <ChatApp />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/c/:conversationId" 
            element={
              <ProtectedRoute>
                <ChatApp />
              </ProtectedRoute>
            } 
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        
        {/* Toaster para notificações */}
        <Toaster 
          position="top-right"
          richColors
          closeButton
          duration={4000}
        />
        
        {/* PWA Install Prompt */}
        <PWAInstallPrompt />
      </div>
    </Router>
  )
}

export default App