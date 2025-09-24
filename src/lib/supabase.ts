import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          username: string
          full_name: string | null
          avatar_url: string | null
          balance: number | null
          created_at: string | null
          updated_at: string | null
          last_login: string | null
          is_active: boolean | null
          plan: number
        }
        Insert: {
          id?: string
          email: string
          username: string
          full_name?: string | null
          avatar_url?: string | null
          balance?: number | null
          created_at?: string | null
          updated_at?: string | null
          last_login?: string | null
          is_active?: boolean | null
          plan?: number
        }
        Update: {
          id?: string
          email?: string
          username?: string
          full_name?: string | null
          avatar_url?: string | null
          balance?: number | null
          created_at?: string | null
          updated_at?: string | null
          last_login?: string | null
          is_active?: boolean | null
          plan?: number
        }
      }
      conversations: {
        Row: {
          id: string
          user_id: string
          title: string
          model: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          model?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          model?: string
          created_at?: string
          updated_at?: string
        }
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          role: 'user' | 'assistant' | 'system'
          content: string
          model: string | null
          tokens_used: number | null
          has_attachments: boolean
          metadata: any | null
          websearch_json: any | null
          avaliacao_resposta: 'Gostei' | 'Não Gostei' | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          conversation_id: string
          role: 'user' | 'assistant' | 'system'
          content: string
          model?: string | null
          tokens_used?: number | null
          has_attachments?: boolean
          metadata?: any | null
          websearch_json?: any | null
          avaliacao_resposta?: 'Gostei' | 'Não Gostei' | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          conversation_id?: string
          role?: 'user' | 'assistant' | 'system'
          content?: string
          model?: string | null
          tokens_used?: number | null
          has_attachments?: boolean
          metadata?: any | null
          websearch_json?: any | null
          avaliacao_resposta?: 'Gostei' | 'Não Gostei' | null
          created_at?: string
          updated_at?: string
        }
      }
      attachments: {
        Row: {
          id: string
          message_id: string
          file_name: string
          file_type: string | null
          file_size: number | null
          file_url: string
          created_at: string
        }
        Insert: {
          id?: string
          message_id: string
          file_name: string
          file_type?: string | null
          file_size?: number | null
          file_url: string
          created_at?: string
        }
        Update: {
          id?: string
          message_id?: string
          file_name?: string
          file_type?: string | null
          file_size?: number | null
          file_url?: string
          created_at?: string
        }
      }
      providers: {
        Row: {
          id: string
          name: string
          logo_url: string
          active: boolean
          deleted: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          logo_url: string
          active?: boolean
          deleted?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          logo_url?: string
          active?: boolean
          deleted?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      models: {
        Row: {
          id: string
          name: string
          model_id: string
          description: string | null
          default_model: boolean
          provider_id: string | null
          vision: boolean | null
          reasoning: boolean | null
          web_search: boolean | null
          audio: boolean | null
          file: boolean | null
          price: number | null
          active: boolean | null
          deleted: boolean | null
          order: number | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          name: string
          model_id: string
          description?: string | null
          default_model?: boolean
          provider_id?: string | null
          vision?: boolean | null
          reasoning?: boolean | null
          web_search?: boolean | null
          audio?: boolean | null
          file?: boolean | null
          price?: number | null
          active?: boolean | null
          deleted?: boolean | null
          order?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          name?: string
          model_id?: string
          description?: string | null
          default_model?: boolean
          provider_id?: string | null
          vision?: boolean | null
          reasoning?: boolean | null
          web_search?: boolean | null
          audio?: boolean | null
          file?: boolean | null
          price?: number | null
          active?: boolean | null
          deleted?: boolean | null
          order?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
      }
      plans: {
        Row: {
          id: number
          created_at: string
          name: string
          price: number
          active: boolean
          credits: number
          description: string
        }
        Insert: {
          id?: number
          created_at?: string
          name: string
          price?: number
          active?: boolean
          credits?: number
          description?: string
        }
        Update: {
          id?: number
          created_at?: string
          name?: string
          price?: number
          active?: boolean
          credits?: number
          description?: string
        }
      }
    }
  }
}