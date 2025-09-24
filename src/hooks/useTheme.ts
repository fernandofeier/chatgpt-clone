import { useEffect, useState } from 'react'

type Theme = 'dark' | 'light' | 'system'

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    // Verificar se há tema salvo no localStorage
    const savedTheme = localStorage.getItem('theme') as Theme
    if (savedTheme && (savedTheme === 'dark' || savedTheme === 'light' || savedTheme === 'system')) {
      return savedTheme
    }
    
    return 'system' // Default para system
  })

  const getSystemTheme = (): 'dark' | 'light' => {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }

  const getEffectiveTheme = (): 'dark' | 'light' => {
    if (theme === 'system') {
      return getSystemTheme()
    }
    return theme
  }

  useEffect(() => {
    const root = window.document.documentElement
    
    // Remover classes de tema existentes
    root.classList.remove('light', 'dark')
    
    const effectiveTheme = getEffectiveTheme()
    
    // Adicionar a classe do tema atual
    if (effectiveTheme === 'light') {
      root.classList.add('light')
    }
    // Para dark theme, não precisamos adicionar classe pois é o padrão
    
    // Salvar no localStorage
    localStorage.setItem('theme', theme)
  }, [theme])

  // Listener para mudanças na preferência do sistema
  useEffect(() => {
    if (theme !== 'system') return

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    
    const handleChange = () => {
      const root = window.document.documentElement
      root.classList.remove('light', 'dark')
      
      const systemTheme = getSystemTheme()
      if (systemTheme === 'light') {
        root.classList.add('light')
      }
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [theme])

  const toggleTheme = () => {
    const effectiveTheme = getEffectiveTheme()
    setTheme(effectiveTheme === 'dark' ? 'light' : 'dark')
  }

  const effectiveTheme = getEffectiveTheme()

  return {
    theme,
    setTheme,
    toggleTheme,
    effectiveTheme,
    isDark: effectiveTheme === 'dark',
    isLight: effectiveTheme === 'light',
    isSystem: theme === 'system'
  }
}