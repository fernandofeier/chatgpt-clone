import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { 
  Menu, 
  Home, 
  Library, 
  Trash2, 
  Crown, 
  HelpCircle, 
  Settings,
  LogOut,
  ChevronDown
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { useAppStore } from '@/store/useAppStore'
import { useChat } from '@/hooks/useChat'
import { usePlans } from '@/hooks/usePlans'
import { authService } from '@/lib/auth'
import { conversationService } from '@/lib/conversation'
import { Conversation } from '@/lib/conversation'
import VaporizeText from '@/components/ui/vaporize-text-effect'
import { RainbowButton } from '@/components/ui/rainbow-button'
import { SettingsModal } from '@/components/ui/settings-modal'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'

interface SidebarProps {
  isOpen: boolean
  onToggle: () => void
  className?: string
}

export function Sidebar({ isOpen, onToggle, className }: SidebarProps) {
  const { 
    currentConversationId, 
    setCurrentConversationId,
    user,
    setUser,
    conversations: storeConversations,
    setConversations: setStoreConversations
  } = useAppStore()
  

  
  const { startNewConversation } = useChat()
  const { getPlanById, isHighestPlan, plans, loading: plansLoading } = usePlans()
  useEffect(() => {
    console.log('User plan:', user?.plan)
    console.log('Plans:', plans)
    console.log('Current plan:', user?.plan ? getPlanById(user.plan) : null)
  }, [user, plans, getPlanById])
  
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [categorizedConversations, setCategorizedConversations] = useState<Record<string, Conversation[]>>({})
  const [isLoadingConversations, setIsLoadingConversations] = useState(false)
  const [deletingConversations, setDeletingConversations] = useState<Set<string>>(new Set())
  const [vaporizeTriggered, setVaporizeTriggered] = useState<Record<string, boolean>>({})
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  
  const navigate = useNavigate()

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768)
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Categorizar conversas sempre que o store de conversas mudar
  useEffect(() => {
    if (storeConversations.length > 0) {
      const categorized = conversationService.categorizeConversations(storeConversations)
      setCategorizedConversations(categorized)
    } else {
      setCategorizedConversations({})
    }
  }, [storeConversations])

  // Carregar conversas do usuário
  useEffect(() => {
    const loadConversations = async () => {
      if (!user?.id) return

      setIsLoadingConversations(true)
      try {
        const conversations = await conversationService.getUserConversations(user.id)
        setStoreConversations(conversations)
      } catch (error) {
        console.error('Erro ao carregar conversas:', error)
      } finally {
        setIsLoadingConversations(false)
      }
    }

    loadConversations()
  }, [user?.id, setStoreConversations])

  const handleConversationClick = (conversationId: string) => {
    // Navegar para a URL da conversa em vez de apenas atualizar o estado
    navigate(`/c/${conversationId}`)
    // Fechar sidebar em mobile após selecionar conversa
    if (isMobile) {
      onToggle()
    }
  }

  const handleNewChat = () => {
    // Limpar o estado do chat
    startNewConversation()
    // Navegar para a home para limpar o ID da URL
    navigate('/')
    // Fechar sidebar em mobile após iniciar nova conversa
    if (isMobile) {
      onToggle()
    }
  }

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await authService.signOut()
      setUser(null)
      navigate('/login')
    } catch (error) {
      console.error('Erro ao fazer logout:', error)
    } finally {
      setIsLoggingOut(false)
    }
  }

  const handleDeleteConversation = async (conversationId: string, event: React.MouseEvent) => {
    event.stopPropagation() // Evitar que o clique propague para o item da conversa
    
    // Marcar como sendo deletada e iniciar animação de vaporização
    setDeletingConversations(prev => new Set(prev).add(conversationId))
    setVaporizeTriggered(prev => ({ ...prev, [conversationId]: true }))
  }

  const handleVaporizeComplete = async (conversationId: string) => {
    try {
      // Deletar a conversa do banco de dados
      await conversationService.deleteConversation(conversationId)
      
      // Se a conversa deletada é a atual, navegar para home
      if (currentConversationId === conversationId) {
        navigate('/')
      }
      
      // Recarregar as conversas no store global
      if (user?.id) {
        const conversations = await conversationService.getUserConversations(user.id)
        setStoreConversations(conversations)
      }
    } catch (error) {
      console.error('Erro ao deletar conversa:', error)
    } finally {
      // Limpar estados de deleção
      setDeletingConversations(prev => {
        const newSet = new Set(prev)
        newSet.delete(conversationId)
        return newSet
      })
      setVaporizeTriggered(prev => {
        const newState = { ...prev }
        delete newState[conversationId]
        return newState
      })
    }
  }

  // Versão colapsada/mobile
  if (!isOpen) {
    // Em dispositivos móveis, não mostrar nada quando fechado
    if (isMobile) {
      return null;
    }
    
    // Em desktop, mostrar versão colapsada
    return (
      <div className={cn(
        "bg-card border-r border-border flex flex-col transition-all duration-300 ease-in-out",
        "w-16", // Largura fixa para versão colapsada em desktop
        className
      )}>
        <div className="px-4 py-3 border-b border-border">
          <Button 
            variant="ghost" 
            size="icon" 
            className="w-8 h-8"
            onClick={onToggle}
          >
            <Menu className="h-4 w-4" />
          </Button>
        </div>
        
        <div className="p-2 space-y-2">
          <Button 
            variant="ghost" 
            size="icon" 
            className="w-full h-10" 
            title="Home"
            onClick={handleNewChat}
          >
            <Home className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="w-full h-10" title="Library">
            <Library className="h-4 w-4" />
          </Button>
        </div>
        
        <Separator className="mx-2" />
        
        {/* Espaço para futuras funcionalidades */}
      </div>
    )
  }

  // Versão expandida
  return (
    <>
      {/* Overlay para mobile apenas */}
      {isMobile && isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40"
          onClick={onToggle}
        />
      )}
      
      {/* Sidebar expandida */}
      <div className={cn(
        "bg-card border-r border-border flex flex-col transition-all duration-300 ease-in-out",
        // Responsividade: mobile overlay, desktop normal
        isMobile 
          ? "fixed left-0 top-0 h-full z-50 shadow-lg" 
          : "relative w-70 max-w-[280px]",
        // Controle de visibilidade baseado no estado isOpen
        isOpen 
          ? isMobile 
            ? "w-80" // Largura fixa para mobile quando aberto
            : "w-70 max-w-[280px]" // Largura responsiva para desktop
          : "w-0", // Largura 0 quando fechado
        className
      )}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h1 className="text-lg font-semibold text-foreground">ImperiusAI</h1>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8"
            onClick={onToggle}
          >
            <Menu className="h-4 w-4" />
          </Button>
        </div>

        {/* Navigation */}
        <div className="p-4 space-y-2">
          <Button 
            variant="ghost" 
            className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground"
            onClick={handleNewChat}
          >
            <Home className="h-4 w-4" />
            <span className="truncate">Home</span>
          </Button>
          <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground">
            <Library className="h-4 w-4" />
            <span className="truncate">Library</span>
          </Button>
        </div>

        <Separator />

        {/* Chats Section */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="p-4 flex-shrink-0">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-medium text-foreground">Chats</h2>
            </div>
          </div>

          {/* Conversations List */}
          <div className="flex-1 overflow-hidden">
            <ScrollArea className="h-full">
              <div className="space-y-4 pb-4 px-3">
                {isLoadingConversations ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="text-sm text-muted-foreground">Carregando conversas...</div>
                  </div>
                ) : Object.keys(categorizedConversations).length === 0 ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="text-sm text-muted-foreground">Nenhuma conversa encontrada</div>
                  </div>
                ) : (
                  Object.entries(categorizedConversations).map(([period, periodConversations]) => {
                    // Só mostrar períodos que têm conversas
                    if (periodConversations.length === 0) return null
                    
                    return (
                      <div key={period}>
                        <h3 className="text-xs font-medium text-muted-foreground mb-2 px-1">
                          {period}
                        </h3>
                        <div className="space-y-1">
                          {periodConversations.map((conversation) => {
                            const isDeleting = deletingConversations.has(conversation.id)
                            const shouldVaporize = vaporizeTriggered[conversation.id]
                            
                            return (
                              <div
                                key={conversation.id}
                                className={cn(
                                  "group flex items-center px-2 py-1.5 rounded-md cursor-pointer transition-colors relative min-h-[32px] w-full max-w-full overflow-hidden",
                                  currentConversationId === conversation.id
                                    ? "bg-accent text-accent-foreground"
                                    : "hover:bg-accent/50 text-muted-foreground hover:text-foreground",
                                  isDeleting && "pointer-events-none"
                                )}
                                onClick={() => !isDeleting && handleConversationClick(conversation.id)}
                              >
                                {isDeleting ? (
                                  <div className="absolute inset-0 flex items-center px-2">
                                    <VaporizeText
                                      text={conversation.title}
                                      font={{
                                        fontFamily: "Inter, sans-serif",
                                        fontSize: "14px",
                                        fontWeight: 400
                                      }}
                                      color="rgb(156, 163, 175)"
                                      spread={3}
                                      density={7}
                                      animation={{
                                        vaporizeDuration: 0.8,
                                        fadeInDuration: 0.3,
                                        waitDuration: 0.1
                                      }}
                                      direction="left-to-right"
                                      alignment="left"
                                      trigger={shouldVaporize}
                                      onComplete={() => handleVaporizeComplete(conversation.id)}
                                    />
                                  </div>
                                ) : (
                                  <>
                                    <div className="flex items-center flex-shrink-0 mr-2">
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-4 w-4 hover:bg-destructive/20 hover:text-destructive p-0"
                                        onClick={(e) => handleDeleteConversation(conversation.id, e)}
                                        title="Deletar conversa"
                                      >
                                        <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                                      </Button>
                                    </div>
                                    <span className="text-sm truncate flex-1 min-w-0">
                                      {conversation.title}
                                    </span>
                                  </>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </ScrollArea>
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 p-4 border-t border-border space-y-3">
          {/* Plan Info */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              {(() => {
                const currentPlan = user?.plan ? getPlanById(user.plan) : null
                if (plansLoading || !currentPlan) {
                  return (
                    <>
                      <p className="text-sm text-foreground truncate">Carregando...</p>
                      <p className="text-xs text-muted-foreground truncate">Aguarde...</p>
                      <p className="text-xs text-muted-foreground truncate">
                        Saldo: {user?.balance?.toFixed(2) || '0.00'} créditos
                      </p>
                    </>
                  )
                }
                return (
                  <>
                    <p className="text-sm text-foreground truncate">{currentPlan.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {currentPlan.description}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      Saldo: {user?.balance?.toFixed(2) || '0.00'} créditos
                    </p>
                  </>
                )
              })()}
            </div>
            {(() => {
              const shouldShowUpgrade = user?.plan ? !isHighestPlan(user.plan) : true
              return shouldShowUpgrade ? (
                <RainbowButton size="sm" className="flex-shrink-0">
                  <Crown className="h-3 w-3 mr-1" />
                  <span className="hidden sm:inline">Upgrade</span>
                </RainbowButton>
              ) : null
            })()}
          </div>

          <Separator />

          {/* Support */}
          <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground">
            <HelpCircle className="h-4 w-4" />
            <span className="truncate">Help</span>
          </Button>

          {/* User Profile */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="w-full justify-start gap-3 p-2">
                <Avatar className="h-8 w-8 flex-shrink-0">
                  <AvatarImage src={user?.avatar_url || undefined} alt={user?.full_name || 'Usuário'} />
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {user?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 text-left min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {user?.full_name || user?.username || 'Usuário'}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {user?.email || 'email@exemplo.com'}
                  </p>
                </div>
                <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuItem onClick={() => setIsSettingsOpen(true)}>
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                variant="destructive" 
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                <LogOut className="h-4 w-4 mr-2" />
                {isLoggingOut ? 'Saindo...' : 'Logout'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {/* Modal de Configurações */}
      <SettingsModal 
        open={isSettingsOpen} 
        onOpenChange={setIsSettingsOpen} 
      />
    </>
  )
}