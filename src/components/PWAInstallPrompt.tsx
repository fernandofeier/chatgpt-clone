import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { X, Download, Smartphone, Info } from 'lucide-react'
import { usePWA } from '@/hooks/usePWA'

export function PWAInstallPrompt() {
  const { isInstallable, isInstalled, installApp, getInstallInstructions, canInstall } = usePWA()
  const [showPrompt, setShowPrompt] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)

  useEffect(() => {
    // Verificar se já foi rejeitado pelo usuário
    const wasRejected = localStorage.getItem('pwa-install-rejected')
    if (wasRejected || isInstalled) {
      return
    }

    // Mostrar o prompt após um delay para não ser intrusivo
    if (isInstallable) {
      const timer = setTimeout(() => {
        setShowPrompt(true)
      }, 10000) // 10 segundos

      return () => clearTimeout(timer)
    }
  }, [isInstallable, isInstalled])

  const handleInstallClick = async () => {
    if (canInstall) {
      const success = await installApp()
      if (success) {
        setShowPrompt(false)
      }
    } else {
      // Mostrar instruções manuais
      setShowInstructions(true)
    }
  }

  const handleDismiss = () => {
    setShowPrompt(false)
    setShowInstructions(false)
    localStorage.setItem('pwa-install-rejected', 'true')
  }

  // Não mostrar se já está instalado
  if (isInstalled) {
    return null
  }

  // Mostrar instruções manuais
  if (showInstructions) {
    const instructions = getInstallInstructions()
    
    return (
      <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-96">
        <div className="bg-card border border-border rounded-lg p-4 shadow-lg">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <Info className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-foreground mb-2">
                Como instalar no {instructions.browser}
              </h3>
              <ol className="text-xs text-muted-foreground space-y-1 mb-3">
                {instructions.steps.map((step, index) => (
                  <li key={index} className="flex gap-2">
                    <span className="text-primary font-medium">{index + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              <Button
                size="sm"
                variant="outline"
                onClick={handleDismiss}
                className="w-full"
              >
                <X className="h-4 w-4 mr-1" />
                Fechar
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Mostrar prompt de instalação
  if (!showPrompt || !isInstallable) {
    return null
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-80">
      <div className="bg-card border border-border rounded-lg p-4 shadow-lg">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            <Smartphone className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-foreground mb-1">
              Instalar ImperiusAI
            </h3>
            <p className="text-xs text-muted-foreground mb-3">
              Instale o app para acesso rápido e experiência otimizada
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleInstallClick}
                className="flex-1"
              >
                <Download className="h-4 w-4 mr-1" />
                Instalar
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleDismiss}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}