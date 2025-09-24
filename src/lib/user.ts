import { supabase } from './supabase'
import { Database } from './supabase'

type User = Database['public']['Tables']['users']['Row']

export class UserService {
  /**
   * Busca o primeiro usuário ativo da base de dados
   * Para desenvolvimento, vamos usar o usuário que tem conversas
   */
  async getCurrentUser(): Promise<User | null> {
    try {
      // Para desenvolvimento, vamos buscar o usuário que tem conversas
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', 'de465d6a-684b-4dfe-8d60-d0055a6cd33d')
        .eq('is_active', true)
        .single()

      if (error) {
        console.error('Erro ao buscar usuário específico:', error)
        // Fallback para o primeiro usuário ativo
        const { data: fallbackData, error: fallbackError } = await supabase
          .from('users')
          .select('*')
          .eq('is_active', true)
          .limit(1)
          .single()

        if (fallbackError) {
          console.error('Erro ao buscar usuário fallback:', fallbackError)
          return null
        }

        return fallbackData
      }

      return data
    } catch (error) {
      console.error('Erro ao buscar usuário:', error)
      return null
    }
  }

  /**
   * Busca usuário por ID
   */
  async getUserById(id: string): Promise<User | null> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', id)
        .single()

      if (error) {
        console.error('Erro ao buscar usuário por ID:', error)
        return null
      }

      return data
    } catch (error) {
      console.error('Erro ao buscar usuário por ID:', error)
      return null
    }
  }

  /**
   * Atualiza o último login do usuário
   */
  async updateLastLogin(userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('users')
        .update({ last_login: new Date().toISOString() })
        .eq('id', userId)

      if (error) {
        console.error('Erro ao atualizar último login:', error)
      }
    } catch (error) {
      console.error('Erro ao atualizar último login:', error)
    }
  }

  /**
   * Verifica se o usuário tem saldo suficiente para usar um modelo
   */
  async hasEnoughBalance(userId: string, modelPrice: number): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('balance')
        .eq('id', userId)
        .single()

      if (error) {
        console.error('Erro ao verificar saldo:', error)
        return false
      }

      return data.balance >= modelPrice
    } catch (error) {
      console.error('Erro ao verificar saldo:', error)
      return false
    }
  }

  /**
   * Desconta créditos do saldo do usuário
   */
  async deductBalance(userId: string, amount: number): Promise<boolean> {
    try {
      // Primeiro, verificar o saldo atual
      const { data: userData, error: fetchError } = await supabase
        .from('users')
        .select('balance')
        .eq('id', userId)
        .single()

      if (fetchError) {
        console.error('Erro ao buscar saldo atual:', fetchError)
        return false
      }

      const newBalance = userData.balance - amount

      if (newBalance < 0) {
        console.error('Saldo insuficiente para desconto')
        return false
      }

      // Atualizar o saldo
      const { error: updateError } = await supabase
        .from('users')
        .update({ balance: newBalance })
        .eq('id', userId)

      if (updateError) {
        console.error('Erro ao atualizar saldo:', updateError)
        return false
      }

      console.log(`✅ Saldo atualizado: ${userData.balance} -> ${newBalance} (desconto: ${amount})`)
      return true
    } catch (error) {
      console.error('Erro ao descontar saldo:', error)
      return false
    }
  }
}

export const userService = new UserService()