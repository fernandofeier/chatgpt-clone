import React from 'react'
import { Button } from '@/components/ui/button'
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription 
} from '@/components/ui/dialog'
import { 
  Smartphone, 
  Monitor, 
  Chrome, 
  MoreVertical,
  Share,
  Plus,
  Download
} from 'lucide-react'

interface PWAInstructionsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function PWAInstructionsModal({ open, onOpenChange }: PWAInstructionsModalProps) {
  const userAgent = navigator.userAgent.toLowerCase()
  const isChrome = userAgent.includes('chrome') && !userAgent.includes('edg')
  const isEdge = userAgent.includes('edg')
  const isFirefox = userAgent.includes('firefox')
  const isSafari = userAgent.includes('safari') && !userAgent.includes('chrome')
  const isAndroid = userAgent.includes('android')
  const isIOS = /ipad|iphone|ipod/.test(userAgent)

  const getInstructions = () => {
    if (isIOS) {
      return {
        title: 'Instalar no iOS (Safari)',
        icon: <Smartphone className="h-6 w-6" />,
        steps: [
          { icon: <Share className="h-4 w-4" />, text: 'Toque no botão de compartilhar (□↗) na parte inferior' },
          { icon: <Plus className="h-4 w-4" />, text: 'Selecione "Adicionar à Tela de Início"' },
          { icon: <Download className="h-4 w-4" />, text: 'Toque em "Adicionar" para confirmar' }
        ]
      }
    }

    if (isAndroid) {
      return {
        title: 'Instalar no Android (Chrome)',
        icon: <Smartphone className="h-6 w-6" />,
        steps: [
          { icon: <MoreVertical className="h-4 w-4" />, text: 'Toque no menu (⋮) no canto superior direito' },
          { icon: <Download className="h-4 w-4" />, text: 'Selecione "Instalar app" ou "Adicionar à tela inicial"' },
          { icon: <Plus className="h-4 w-4" />, text: 'Confirme a instalação' }
        ]
      }
    }

    if (isChrome || isEdge) {
      return {
        title: `Instalar no Desktop (${isChrome ? 'Chrome' : 'Edge'})`,
        icon: <Monitor className="h-6 w-6" />,
        steps: [
          { icon: <Download className="h-4 w-4" />, text: 'Clique no ícone de instalação (⬇️) na barra de endereços' },
          { icon: <MoreVertical className="h-4 w-4" />, text: 'Ou vá em Menu (⋮) → "Instalar ImperiusAI"' },
          { icon: <Plus className="h-4 w-4" />, text: 'Confirme a instalação' }
        ]
      }
    }

    if (isFirefox) {
      return {
        title: 'Instalar no Desktop (Firefox)',
        icon: <Monitor className="h-6 w-6" />,
        steps: [
          { icon: <MoreVertical className="h-4 w-4" />, text: 'Clique no menu (☰) no canto superior direito' },
          { icon: <Download className="h-4 w-4" />, text: 'Selecione "Instalar esta página como app"' },
          { icon: <Plus className="h-4 w-4" />, text: 'Confirme a instalação' }
        ]
      }
    }

    return {
      title: 'Instalar Aplicativo',
      icon: <Monitor className="h-6 w-6" />,
      steps: [
        { icon: <Download className="h-4 w-4" />, text: 'Procure pelo ícone de instalação na barra de endereços' },
        { icon: <MoreVertical className="h-4 w-4" />, text: 'Ou acesse o menu do navegador' },
        { icon: <Plus className="h-4 w-4" />, text: 'Procure por opções como "Instalar app" ou "Adicionar à tela inicial"' }
      ]
    }
  }

  const instructions = getInstructions()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {instructions.icon}
            {instructions.title}
          </DialogTitle>
          <DialogDescription>
            Siga os passos abaixo para instalar o ImperiusAI como um aplicativo no seu dispositivo
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {instructions.steps.map((step, index) => (
            <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
              <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-medium flex-shrink-0">
                {index + 1}
              </div>
              <div className="flex items-center gap-2 flex-1">
                {step.icon}
                <p className="text-sm text-foreground">{step.text}</p>
              </div>
            </div>
          ))}
          
          <div className="mt-6 p-4 rounded-lg bg-primary/5 border border-primary/20">
            <h4 className="text-sm font-medium text-foreground mb-2">Benefícios do App:</h4>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>• Acesso mais rápido através de ícone na tela inicial</li>
              <li>• Sem uso do armazenamento local do dispositivo.</li>
              <li>• Experiência similar a um app nativo</li>
              <li>• Notificações e atualizações automáticas</li>
            </ul>
          </div>
        </div>
        
        <div className="flex justify-end">
          <Button onClick={() => onOpenChange(false)}>
            Entendi
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}