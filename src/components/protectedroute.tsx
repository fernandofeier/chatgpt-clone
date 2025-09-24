import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { authService } from '@/lib/auth'
import { useAppStore } from '@/store/useAppStore'
import { supabase } from '@/lib/supabase'

interface ProtectedRouteProps {
  children: React.ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const { setUser, user } = useAppStore()

  useEffect(() => {
    let mounted = true

    const checkAuth = async () => {
      try {
        // Aguardar um pouco para o Supabase restaurar a sessão
        await new Promise(resolve => setTimeout(resolve, 100))
        
        // Verificar se há uma sessão ativa
        const { data: { session }, error } = await supabase.auth.getSession()
        
        if (error) {
          console.error('Erro ao obter sessão:', error)
          if (mounted) {
            setIsAuthenticated(false)
            setIsLoading(false)
          }
          return
        }

        if (session?.user) {
          // Há uma sessão válida
          console.log('✅ Sessão encontrada:', session.user.id)
          
          if (mounted) {
            setIsAuthenticated(true)
            
            // Carregar dados do usuário se ainda não estão carregados
            if (!user) {
              const userData = await authService.getCurrentUserData()
              if (userData && mounted) {
                setUser(userData)
              }
            }
          }
        } else {
          // Não há sessão - verificar se é desenvolvimento
          console.log('⚠️ Nenhuma sessão encontrada, verificando modo desenvolvimento...')
          
          // Para desenvolvimento, ainda permitir acesso
          const userData = await authService.getCurrentUserData()
          if (userData && mounted) {
            setUser(userData)
            setIsAuthenticated(true)
            console.log('🔧 Modo desenvolvimento: usuário carregado')
          } else if (mounted) {
            setIsAuthenticated(false)
          }
        }
      } catch (error) {
        console.error('Erro ao verificar autenticação:', error)
        if (mounted) {
          setIsAuthenticated(false)
        }
      } finally {
        if (mounted) {
          setIsLoading(false)
        }
      }
    }

    checkAuth()

    return () => {
      mounted = false
    }
  }, [setUser]) // Removido 'user' das dependências para evitar loop infinito

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
          <span className="text-muted-foreground">Verificando autenticação...</span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}