import { useState, useEffect } from 'react'

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt(): Promise<void>
}

export function usePWA() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstallable, setIsInstallable] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)

  useEffect(() => {
    // Verificar se já está instalado
    const checkIfInstalled = () => {
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches
      const isInWebAppiOS = (window.navigator as any).standalone === true
      const isInWebAppChrome = window.matchMedia('(display-mode: minimal-ui)').matches
      
      return isStandalone || isInWebAppiOS || isInWebAppChrome
    }

    setIsInstalled(checkIfInstalled())

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setIsInstallable(true)
    }

    const handleAppInstalled = () => {
      setIsInstalled(true)
      setIsInstallable(false)
      setDeferredPrompt(null)
      console.log('PWA foi instalado com sucesso!')
    }

    // Verificar mudanças no display mode
    const mediaQuery = window.matchMedia('(display-mode: standalone)')
    const handleDisplayModeChange = () => {
      setIsInstalled(checkIfInstalled())
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
    mediaQuery.addEventListener('change', handleDisplayModeChange)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
      mediaQuery.removeEventListener('change', handleDisplayModeChange)
    }
  }, [])

  const installApp = async () => {
    if (!deferredPrompt) {
      console.warn('Prompt de instalação não está disponível')
      return false
    }

    try {
      await deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      
      setDeferredPrompt(null)
      setIsInstallable(false)
      
      return outcome === 'accepted'
    } catch (error) {
      console.error('Erro ao instalar PWA:', error)
      return false
    }
  }

  const getInstallInstructions = () => {
    const userAgent = navigator.userAgent.toLowerCase()
    
    if (userAgent.includes('chrome') && !userAgent.includes('edg')) {
      return {
        browser: 'Chrome',
        steps: [
          'Clique no ícone de menu (⋮) no canto superior direito',
          'Selecione "Instalar ImperiusAI"',
          'Confirme a instalação'
        ]
      }
    } else if (userAgent.includes('firefox')) {
      return {
        browser: 'Firefox',
        steps: [
          'Clique no ícone de menu (☰) no canto superior direito',
          'Selecione "Instalar esta página como app"',
          'Confirme a instalação'
        ]
      }
    } else if (userAgent.includes('safari')) {
      return {
        browser: 'Safari',
        steps: [
          'Clique no botão de compartilhar (□↗)',
          'Selecione "Adicionar à Tela de Início"',
          'Toque em "Adicionar"'
        ]
      }
    } else if (userAgent.includes('edg')) {
      return {
        browser: 'Edge',
        steps: [
          'Clique no ícone de menu (⋯) no canto superior direito',
          'Selecione "Apps" > "Instalar este site como um app"',
          'Confirme a instalação'
        ]
      }
    }
    
    return {
      browser: 'Navegador',
      steps: [
        'Procure pela opção "Instalar app" no menu do navegador',
        'Siga as instruções do seu navegador'
      ]
    }
  }

  return {
    isInstallable,
    isInstalled,
    installApp,
    getInstallInstructions,
    canInstall: !!deferredPrompt
  }
}