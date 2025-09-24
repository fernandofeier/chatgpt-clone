'use client'

import { useAppStore } from '@/store/useAppStore'
import { cn } from '@/lib/utils'

export function RealtimeStatus() {
  const isRealtimeConnected = useAppStore((state) => state.isRealtimeConnected)

  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <div
        className={cn(
          "h-2 w-2 rounded-full transition-colors",
          isRealtimeConnected ? "bg-green-500" : "bg-red-500"
        )}
      />
      <span>
        {isRealtimeConnected ? "Conectado" : "Desconectado"}
      </span>
    </div>
  )
}