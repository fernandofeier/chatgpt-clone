import { supabase } from './supabase'
import { Database } from './supabase'
import { userService } from './user'

type User = Database['public']['Tables']['users']['Row']

export interface AuthUser {
  id: string
  email: string
  user_metadata?: {
    full_name?: string
    username?: string
  }
}

export class AuthService {
  /**
   * Fazer login com email e senha
   */
  async signIn(email: string, password: string) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        throw new Error(error.message)
      }

      return data
    } catch (error) {
      console.error('Erro no login:', error)
      throw error
    }
  }

  /**
   * Cadastrar novo usuário
   */
  async signUp(email: string, password: string, fullName: string) {
    try {
      console.log('Iniciando cadastro para:', email)
      
      // Criar usuário na autenticação
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            username: fullName,
          }
        }
      })

      if (authError) {
        console.error('Erro na autenticação:', authError)
        throw new Error(authError.message)
      }

      console.log('Usuário criado na autenticação:', authData.user?.id)
      
      // O trigger handle_new_user() automaticamente criará a entrada na tabela users
      // com todos os campos necessários
      return authData
    } catch (error) {
      console.error('Erro no cadastro:', error)
      throw error
    }
  }

  /**
   * Fazer login com Google
   */
  async signInWithGoogle() {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`
        }
      })

      if (error) {
        throw new Error(error.message)
      }

      return data
    } catch (error) {
      console.error('Erro no login com Google:', error)
      throw error
    }
  }

  /**
   * Fazer logout
   */
  async signOut() {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) {
        throw new Error(error.message)
      }
    } catch (error) {
      console.error('Erro no logout:', error)
      throw error
    }
  }

  /**
   * Obter usuário atual da autenticação
   */
  async getCurrentAuthUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser()
      
      if (error) {
        throw new Error(error.message)
      }

      return user
    } catch (error) {
      console.error('Erro ao obter usuário atual:', error)
      return null
    }
  }

  /**
   * Obter dados completos do usuário da tabela users
   */
  async getCurrentUserData(): Promise<User | null> {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (session?.user) {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single();
        if (error) throw error;
        return data;
      } else {
        const isDev = import.meta.env.MODE === 'development';
        if (isDev) {
          console.log('⚠️ Nenhum usuário autenticado no Supabase Auth - Usando fallback de desenvolvimento');
          const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('is_active', true)
            .limit(1)
            .single();
          if (error) {
            console.error('Erro no fallback de desenvolvimento:', error);
            return null;
          }
          return data;
        } else {
          console.log('❌ Nenhum usuário autenticado em ambiente de produção');
          return null;
        }
      }
    } catch (error) {
      console.error('Erro ao obter dados do usuário:', error);
      return null;
    }
  }

  /**
   * Verificar se o usuário está autenticado
   */
  async isAuthenticated(): Promise<boolean> {
    try {
      const user = await this.getCurrentAuthUser()
      return !!user
    } catch (error) {
      return false
    }
  }

  /**
   * Escutar mudanças no estado de autenticação
   */
  static onAuthStateChange(callback: (user: AuthUser | null) => void) {
    return supabase.auth.onAuthStateChange((_, session) => {
      const user = session?.user
      if (user) {
        callback({
          id: user.id,
          email: user.email!,
          user_metadata: user.user_metadata
        })
      } else {
        callback(null)
      }
    })
  }
}

export const authService = new AuthService()