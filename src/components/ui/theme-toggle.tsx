import React from 'react'
import { Sun, Moon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/lib/utils'

interface ThemeToggleProps {
  className?: string
  size?: 'sm' | 'md' | 'lg'
  variant?: 'default' | 'ghost' | 'outline'
}

export function ThemeToggle({ 
  className, 
  size = 'md',
  variant = 'ghost'
}: ThemeToggleProps) {
  const { theme, toggleTheme, isDark } = useTheme()

  const sizeClasses = {
    sm: 'h-8 w-8',
    md: 'h-9 w-9', 
    lg: 'h-10 w-10'
  }

  const iconSizes = {
    sm: 'h-4 w-4',
    md: 'h-[1.2rem] w-[1.2rem]',
    lg: 'h-5 w-5'
  }

  return (
    <Button
      variant={variant}
      size="icon"
      onClick={toggleTheme}
      className={cn(
        sizeClasses[size],
        'relative transition-all duration-300 hover:scale-110',
        className
      )}
      title={isDark ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
    >
      <Sun 
        className={cn(
          iconSizes[size],
          'rotate-0 scale-100 transition-all duration-300',
          isDark && 'rotate-90 scale-0'
        )} 
      />
      <Moon 
        className={cn(
          iconSizes[size],
          'absolute rotate-90 scale-0 transition-all duration-300',
          isDark && 'rotate-0 scale-100'
        )} 
      />
      <span className="sr-only">Alternar tema</span>
    </Button>
  )
}