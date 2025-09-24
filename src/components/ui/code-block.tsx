import React, { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CodeBlockProps {
  children: React.ReactNode
  className?: string
  language?: string
  filename?: string
}

export function CodeBlock({ children, className, language, filename }: CodeBlockProps) {
  const [copied, setCopied] = useState(false)
  const code = typeof children === 'string' ? children : children?.toString() || ''

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy text: ', err)
    }
  }

  return (
    <div className={cn("relative w-full max-w-full rounded-lg overflow-hidden", className)}>
      {/* Header com filename e botão de copiar */}
      <div className="flex items-center justify-between bg-zinc-800 px-4 py-2 border-b border-zinc-700">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
          </div>
          {filename && (
            <span className="text-sm text-zinc-300 ml-2">{filename}</span>
          )}
        </div>
        <button
          onClick={copyToClipboard}
          className="flex items-center gap-1 px-2 py-1 text-xs text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700 rounded transition-colors"
        >
          {copied ? (
            <>
              <Check size={14} />
              Copied
            </>
          ) : (
            <>
              <Copy size={14} />
              Copy
            </>
          )}
        </button>
      </div>

      {/* Código com syntax highlighting */}
      <div className="bg-zinc-900 p-4 overflow-x-auto">
        <pre className="text-sm leading-relaxed">
          <code className={`language-${language || 'text'} text-zinc-200`}>
            {code}
          </code>
        </pre>
      </div>
    </div>
  )
}

interface InlineCodeProps {
  children: React.ReactNode
  className?: string
}

export function InlineCode({ children, className }: InlineCodeProps) {
  return (
    <code className={cn(
      "px-1.5 py-0.5 rounded-md font-mono text-sm",
      "bg-zinc-800 text-zinc-200 border border-zinc-700",
      className
    )}>
      {children}
    </code>
  )
}