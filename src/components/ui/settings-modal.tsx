import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/hooks/useTheme'
import { usePWA } from '@/hooks/usePWA'
import { ThemeSwitcher } from '@/components/ui/theme-switcher'
import { PWAInstructionsModal } from '@/components/ui/pwa-instructions-modal'
import { Download, Smartphone, Check, HelpCircle } from 'lucide-react'

interface SettingsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SettingsModal({ open, onOpenChange }: SettingsModalProps) {
  const { theme, setTheme } = useTheme()
  const [showInstructions, setShowInstructions] = useState(false)
  const { 
    isInstallable, 
    isInstalled, 
    installApp, 
    getInstallInstructions 
  } = usePWA()

  const handleInstallClick = () => {
    if (isInstallable) {
      installApp()
    } else {
      // Mostrar modal de instruções detalhadas
      setShowInstructions(true)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Configurações</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* Seção de Aparência */}
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-foreground mb-2">Aparência</h3>
              <p className="text-xs text-muted-foreground">
                Personalize a aparência da interface
              </p>
            </div>
            
            <div className="space-y-3">
              <Label className="text-sm">
                Tema
              </Label>
              <div className="flex justify-center">
                <ThemeSwitcher value={theme} onChange={setTheme} />
              </div>
            </div>
          </div>

          <Separator />

          {/* Seção PWA */}
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-foreground mb-2">Aplicativo</h3>
              <p className="text-xs text-muted-foreground">
                Instale o ImperiusAI como um aplicativo no seu dispositivo
              </p>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg border bg-card">
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-full bg-primary/10">
                    <Smartphone className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">
                      {isInstalled ? 'App Instalado' : 'Instalar App'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {isInstalled 
                        ? 'O ImperiusAI está instalado no seu dispositivo' 
                        : 'Acesso rápido e experiência nativa'
                      }
                    </p>
                  </div>
                </div>
                
                {isInstalled ? (
                   <div className="flex items-center space-x-1 text-green-600">
                     <Check className="h-4 w-4" />
                     <span className="text-xs font-medium">Instalado</span>
                   </div>
                 ) : (
                   <div className="flex items-center space-x-2">
                     <Button
                       variant="outline"
                       size="sm"
                       onClick={() => setShowInstructions(true)}
                       className="flex items-center space-x-1"
                     >
                       <HelpCircle className="h-3 w-3" />
                       <span>Como</span>
                     </Button>
                     <Button
                       size="sm"
                       onClick={handleInstallClick}
                       className="flex items-center space-x-1"
                     >
                       <Download className="h-3 w-3" />
                       <span>Instalar</span>
                     </Button>
                   </div>
                 )}
              </div>
              
              {!isInstalled && (
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>• Acesso mais rápido através de ícone na tela inicial</p>
                  <p>• Sem uso do armazenamento local do dispositivo.</p>
                  <p>• Experiência similar a um app nativo</p>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Seção de Preferências (para futuras configurações) */}
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-foreground mb-2">Preferências</h3>
              <p className="text-xs text-muted-foreground">
                Mais configurações em breve...
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
      
      {/* Modal de Instruções PWA */}
      <PWAInstructionsModal 
        open={showInstructions} 
        onOpenChange={setShowInstructions} 
      />
    </Dialog>
  )
}