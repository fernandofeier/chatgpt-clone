"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp, Paperclip, Mic, Lightbulb, Globe, Pause, X, Image } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAppStore } from "../../store/useAppStore";
 
const PLACEHOLDERS = [
  "Pergunte para ImperiusAI",
  "Como posso ajudar hoje?",
  "Qual é o significado da vida?",
  "Qual a melhor forma de aprender React?",
  "Como cozinhar uma refeição deliciosa?",
  "Resuma este artigo",
  "Explique inteligência artificial",
  "Como criar um site responsivo?",
  "Quais são as tendências de 2025?",
  "Como melhorar minha produtividade?",
  "Ensine-me sobre machine learning",
  "Como funciona o blockchain?",
  "Dicas para uma alimentação saudável",
  "Como aprender um novo idioma?",
  "Explique computação quântica",
  "Como investir meu dinheiro?",
  "Receitas rápidas para o jantar",
  "Como funciona a fotossíntese?",
  "Dicas de programação em Python",
  "Como criar um orçamento pessoal?",
  "Explique mudanças climáticas",
  "Como melhorar minha memória?",
  "Guia para exercícios em casa",
  "Como funciona a internet?",
  "Dicas para dormir melhor",
  "Como escrever um currículo?",
  "Explique energia renovável",
  "Como organizar minha agenda?",
  "Receitas veganas saborosas",
  "Como funciona o DNA?",
  "Dicas de fotografia para iniciantes",
  "Como meditar corretamente?",
  "Explique criptomoedas",
  "Como cultivar plantas em casa?",
  "Dicas para apresentações públicas",
  "Como funciona o cérebro?",
  "Receitas de sobremesas saudáveis",
  "Como aprender matemática?",
  "Explique realidade virtual",
  "Como economizar energia em casa?",
  "Dicas para viajar com pouco dinheiro",
  "Como funciona o sistema solar?",
  "Receitas da culinária italiana",
  "Como melhorar relacionamentos?",
  "Explique Internet das Coisas",
  "Como criar um jardim vertical?",
  "Dicas de decoração minimalista",
  "Como funciona a gravidade?",
  "Receitas de smoothies nutritivos",
  "Como desenvolver autoconfiança?",
  "Explique robótica avançada",
  "Como organizar documentos digitais?",
  "Dicas para trabalho remoto",
  "Como funciona a música?",
  "Receitas sem glúten deliciosas",
  "Como aprender design gráfico?",
  "Explique biotecnologia",
  "Como criar um podcast?",
  "Dicas de sustentabilidade",
  "Como funciona a economia?",
  "Receitas de café especiais"
];

// Função para embaralhar array
const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Contador único para chaves
let placeholderKeyCounter = 0;
 
interface AIChatInputProps {
  onSendMessage?: (message: string, options?: { 
    reasoning?: boolean; 
    webSearch?: boolean; 
    attachments?: string[];
    fileInfos?: {[key: string]: {name: string, type: string}};
  }) => void;
  onStopGeneration?: () => void;
  placeholder?: string;
  disabled?: boolean;
  isLoading?: boolean;
  // Capacidades do modelo
  reasoning?: boolean;
  webSearch?: boolean;
  audio?: boolean;
  vision?: boolean;
  file?: boolean;
}

const AIChatInput = ({ 
  onSendMessage, 
  onStopGeneration,
  placeholder, 
  disabled = false,
  isLoading = false,
  reasoning = false,
  webSearch = false,
  audio = false,
  vision = false,
  file = false
}: AIChatInputProps) => {
  const [shuffledPlaceholders, setShuffledPlaceholders] = useState<string[]>([]);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [showPlaceholder, setShowPlaceholder] = useState(true);
  const [isActive, setIsActive] = useState(false);
  const [thinkActive, setThinkActive] = useState(false);
  const [deepSearchActive, setDeepSearchActive] = useState(false);
  const [audioActive, setAudioActive] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [placeholderKey, setPlaceholderKey] = useState(0);
  const [textareaHeight, setTextareaHeight] = useState(40); // Altura inicial do textarea
  const [attachments, setAttachments] = useState<string[]>([]); // URLs dos attachments
  const [isUploading, setIsUploading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAppStore();

  // Função para upload de arquivo para o Supabase Storage ou OpenRouter
  const uploadFile = async (file: File): Promise<string | null> => {
    try {
      setIsUploading(true);
      
      // Verificar se o usuário está autenticado
      if (!user) {
        alert('Você precisa estar logado para fazer upload de arquivos.');
        return null;
      }

      // Validar tipo de arquivo baseado nas capacidades do modelo
      // Conforme documentação OpenRouter: apenas imagens (PNG, JPEG, WEBP) e PDFs são suportados nativamente
      const isImage = file.type.startsWith('image/');
      const isPDF = file.type === 'application/pdf';
      
      if (vision && file) {
        // Imagens e PDFs se tiver vision e file
        if (!isImage && !isPDF) {
          alert('Tipo de arquivo não suportado. Permitidos apenas: imagens (PNG, JPEG, WEBP) e PDFs.');
          return null;
        }
      } else if (vision && !file) {
        // Apenas imagens se só tiver vision
        if (!isImage) {
          alert('Apenas arquivos de imagem são permitidos.');
          return null;
        }
      } else if (!vision && file) {
        // Apenas PDFs se só tiver file
        if (!isPDF) {
          alert('Apenas arquivos PDF são permitidos.');
          return null;
        }
      }

      // Validar tamanho (20MB máximo)
      if (file.size > 20 * 1024 * 1024) {
        alert('O arquivo deve ter no máximo 20MB.');
        return null;
      }

      // Se for uma imagem, fazer upload para Supabase Storage
      if (isImage) {
        // Gerar nome único para o arquivo
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `ImperiusAI/${user.id}/${fileName}`;

        // Upload para o Supabase Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('imperius')
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false
          });

        if (uploadError) {
          console.error('Erro no upload:', uploadError);
          alert(`Erro ao fazer upload do arquivo: ${uploadError.message}`);
          return null;
        }

        // Obter URL pública do arquivo
        const { data: urlData } = supabase.storage
          .from('imperius')
          .getPublicUrl(filePath);

        if (!urlData.publicUrl) {
          console.error('Erro ao obter URL pública');
          alert('Erro ao obter URL pública do arquivo.');
          return null;
        }

        // Armazenar informações do arquivo
        setFileInfos(prev => ({
          ...prev,
          [urlData.publicUrl]: { name: file.name, type: file.type }
        }));
        
        return urlData.publicUrl;
      } else {
          // Se for um arquivo (não imagem), converter para base64 para OpenRouter
          try {
            const openRouterService = new (await import('../../lib/openrouter')).OpenRouterService();
            const base64Data = await openRouterService.convertFileToBase64(file);
            
            // Retornar os dados base64 com um prefixo para identificar
            const openRouterUrl = `openrouter:${base64Data}`;
            
            // Armazenar informações do arquivo
            setFileInfos(prev => ({
              ...prev,
              [openRouterUrl]: { name: file.name, type: file.type }
            }));
            
            return openRouterUrl;
          } catch (error) {
            console.error('Erro no upload para OpenRouter:', error);
            alert(`Erro ao fazer upload do arquivo para OpenRouter: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
            return null;
          }
        }
    } catch (error) {
      console.error('Erro no upload:', error);
      alert(`Erro ao fazer upload do arquivo: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  // Função para lidar com seleção de arquivos
  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const fileUrl = await uploadFile(file);
    
    if (fileUrl) {
      setAttachments(prev => [...prev, fileUrl]);
    }

    // Limpar o input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Função para remover attachment
  const removeAttachment = (urlToRemove: string) => {
    setAttachments(prev => prev.filter(url => url !== urlToRemove));
    // Remover também as informações do arquivo
    setFileInfos(prev => {
      const newFileInfos = { ...prev };
      delete newFileInfos[urlToRemove];
      return newFileInfos;
    });
  };

  // Estado para armazenar informações dos arquivos
  const [fileInfos, setFileInfos] = useState<{[key: string]: {name: string, type: string}}>({});

  // Função para ajustar automaticamente a altura do textarea
  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      const minHeight = 40;
      const maxHeight = 200; // Altura máxima antes de mostrar scroll
      const newHeight = Math.min(Math.max(scrollHeight, minHeight), maxHeight);
      textareaRef.current.style.height = `${newHeight}px`;
      setTextareaHeight(newHeight);
    }
  };

  // Função para ativar uma opção e desativar as outras
  const toggleOption = (option: 'think' | 'search' | 'audio') => {
    switch (option) {
      case 'think':
        setThinkActive(prev => !prev);
        setDeepSearchActive(false);
        setAudioActive(false);
        break;
      case 'search':
        setDeepSearchActive(prev => !prev);
        setThinkActive(false);
        setAudioActive(false);
        break;
      case 'audio':
        setAudioActive(prev => !prev);
        setThinkActive(false);
        setDeepSearchActive(false);
        break;
    }
  };

  // Embaralha os placeholders na inicialização
  useEffect(() => {
    setShuffledPlaceholders(shuffleArray(PLACEHOLDERS));
  }, []);

  // Ajusta a altura do textarea quando o valor muda
  useEffect(() => {
    adjustTextareaHeight();
  }, [inputValue]);
 
  // Cycle placeholder text when input is inactive
  useEffect(() => {
    if (isActive || inputValue || shuffledPlaceholders.length === 0) return;
 
    const interval = setInterval(() => {
      setShowPlaceholder(false);
      setTimeout(() => {
        setPlaceholderIndex((prev) => {
          const nextIndex = (prev + 1) % shuffledPlaceholders.length;
          // Se completou um ciclo, embaralha novamente
          if (nextIndex === 0) {
            setShuffledPlaceholders(shuffleArray(PLACEHOLDERS));
          }
          return nextIndex;
        });
        setPlaceholderKey(prev => prev + 1); // Incrementa a chave para forçar re-render
        setShowPlaceholder(true);
      }, 400);
    }, 3000);
 
    return () => clearInterval(interval);
  }, [isActive, inputValue, shuffledPlaceholders]);
 
  // Close input when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        if (!inputValue) setIsActive(false);
      }
    };
 
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [inputValue]);
 
  const handleActivate = () => setIsActive(true);

  const handleSend = () => {
    if (!inputValue.trim() || disabled || isLoading) return;
    
    const options = {
      reasoning: thinkActive,
      webSearch: deepSearchActive,
      attachments: attachments.length > 0 ? attachments : undefined,
      fileInfos: Object.keys(fileInfos).length > 0 ? fileInfos : undefined
    };
    
    onSendMessage?.(inputValue.trim(), options);
    setInputValue("");
    setIsActive(false);
    // Reset toggle states after sending
    setThinkActive(false);
    setDeepSearchActive(false);
    // Reset attachments
    setAttachments([]);
    // Reset file infos
    setFileInfos({});
    // Reset textarea height
    setTextareaHeight(40);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value);
  };

  // Estado para feedback visual de paste
  const [pasteSuccess, setPasteSuccess] = useState(false);

  // Função para processar imagens coladas da área de transferência
  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const clipboardData = e.clipboardData;
    if (!clipboardData) return;

    const items = Array.from(clipboardData.items);
    const imageItems = items.filter(item => item.type.startsWith('image/'));

    if (imageItems.length === 0) return;

    // Prevenir o comportamento padrão apenas se houver imagens
    e.preventDefault();

    // Verificar se o modelo suporta visão
    if (!vision) {
      alert('Este modelo não suporta imagens. Selecione um modelo com capacidade de visão.');
      return;
    }

    // Processar cada imagem encontrada
    for (const item of imageItems) {
      const file = item.getAsFile();
      if (!file) continue;

      try {
        setIsUploading(true);
        
        // Validar tamanho (20MB máximo)
        if (file.size > 20 * 1024 * 1024) {
          alert('A imagem deve ter no máximo 20MB.');
          continue;
        }

        // Fazer upload da imagem
        const fileUrl = await uploadFile(file);
        
        if (fileUrl) {
          setAttachments(prev => [...prev, fileUrl]);
          
          // Feedback visual de sucesso
          setPasteSuccess(true);
          setTimeout(() => setPasteSuccess(false), 2000);
          console.log('✅ Imagem colada com sucesso:', file.name);
        }
      } catch (error) {
        console.error('Erro ao processar imagem colada:', error);
        alert('Erro ao processar a imagem colada.');
      } finally {
        setIsUploading(false);
      }
    }
  };
 
  // Adicionar estado e ref para altura dos anexos
  const [attachmentsHeight, setAttachmentsHeight] = useState(0);
  const attachmentsRef = useRef<HTMLDivElement>(null);
  
  // useEffect para medir altura dos anexos
  useEffect(() => {
    const measureHeight = () => {
      if (attachmentsRef.current) {
        const height = attachmentsRef.current.offsetHeight;
        setAttachmentsHeight(height);
      } else {
        setAttachmentsHeight(0);
      }
    };

    // Medir imediatamente
    measureHeight();

    // Medir após um pequeno delay para garantir que o DOM foi atualizado
    const timeoutId = setTimeout(measureHeight, 50);

    // Medir novamente após um delay maior para elementos que podem demorar para renderizar
    const timeoutId2 = setTimeout(measureHeight, 200);

    // Adicionar ResizeObserver para detectar mudanças na altura
    let resizeObserver: ResizeObserver | null = null;
    if (attachmentsRef.current && window.ResizeObserver) {
      resizeObserver = new ResizeObserver(() => {
        measureHeight();
      });
      resizeObserver.observe(attachmentsRef.current);
    }

    return () => {
      clearTimeout(timeoutId);
      clearTimeout(timeoutId2);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, [attachments, fileInfos]);
  
  // Atualizar variantes do container
  const containerVariants = {
    collapsed: {
      height: 68,
      boxShadow: "0 2px 8px 0 rgba(0,0,0,0.08)",
      transition: { type: "spring", stiffness: 120, damping: 18 },
    },
    expanded: {
      // Calcular altura considerando:
      // - 68 (altura base do input)
      // - attachmentsHeight (altura dos anexos)
      // - 70 (espaço generoso para os botões expandidos quando ativos)
      height: Math.max(
        68 + attachmentsHeight + 
        ((isActive || inputValue) && (reasoning || webSearch) ? 70 : 0), 
        128
      ),
      boxShadow: "0 8px 32px 0 rgba(0,0,0,0.16)",
      transition: { type: "spring", stiffness: 120, damping: 18, duration: 0.3 },
    },
  };
  
  // No JSX, adicionar ref à motion.div dos anexos
  <motion.div
    ref={attachmentsRef}
    className="px-4 pt-3 pb-2 border-b border-border"
    initial={{ opacity: 0, height: 0 }}
    animate={{ opacity: 1, height: "auto" }}
    exit={{ opacity: 0, height: 0 }}
  >
    <div className="flex flex-wrap gap-2">
      {attachments.map((url, index) => {
        // Verificar se é uma URL da OpenRouter (base64) e extrair os dados
        let displayUrl = url;
        let isImage = false;
        
        if (url.startsWith('openrouter:')) {
          const base64Data = url.replace('openrouter:', '');
          // Verificar se é uma imagem baseado no cabeçalho base64
          const isImageData = base64Data.startsWith('/9j/') || // JPEG
                             base64Data.startsWith('iVBORw0KGgo') || // PNG
                             base64Data.startsWith('R0lGOD') || // GIF
                             base64Data.startsWith('UklGR'); // WebP
          
          if (isImageData) {
            // Determinar o tipo MIME baseado no cabeçalho
            let mimeType = 'image/jpeg'; // padrão
            if (base64Data.startsWith('iVBORw0KGgo')) mimeType = 'image/png';
            else if (base64Data.startsWith('R0lGOD')) mimeType = 'image/gif';
            else if (base64Data.startsWith('UklGR')) mimeType = 'image/webp';
            
            displayUrl = `data:${mimeType};base64,${base64Data}`;
            isImage = true;
          }
        } else if (url.startsWith('data:image/') || url.startsWith('http')) {
          isImage = true;
          displayUrl = url;
        }
        
        return (
          <div key={index} className="relative group">
            {isImage ? (
              <img
                src={displayUrl}
                alt={`Anexo ${index + 1}`}
                className="w-16 h-16 object-cover rounded-lg border border-border"
              />
            ) : (
              <div className="w-16 h-16 flex items-center justify-center rounded-lg border border-border bg-muted">
                <Paperclip size={16} className="text-muted-foreground" />
              </div>
            )}
            <button
              onClick={() => removeAttachment(url)}
              className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              title="Remover anexo"
            >
              <X size={12} />
            </button>
          </div>
        );
      })}
    </div>
  </motion.div>
  
  const placeholderContainerVariants = {
    initial: {},
    animate: { transition: { staggerChildren: 0.025 } },
    exit: { transition: { staggerChildren: 0.015, staggerDirection: -1 } },
  };
  
  const letterVariants = {
    initial: {
      opacity: 0,
      y: 10,
    },
    animate: {
      opacity: 1,
      y: 0,
      transition: {
        opacity: { duration: 0.25 },
        y: { type: "spring" as const, stiffness: 80, damping: 20 },
      },
    },
    exit: {
      opacity: 0,
      y: -10,
      transition: {
        opacity: { duration: 0.2 },
        y: { type: "spring" as const, stiffness: 80, damping: 20 },
      },
    },
  };

  const currentPlaceholder = shuffledPlaceholders[placeholderIndex] || "";
 
  return (
    <div className="w-full mx-auto max-w-3xl">
      <motion.div
        ref={wrapperRef}
        className="w-full"
        variants={containerVariants}
        animate={isActive || inputValue ? "expanded" : "collapsed"}
        initial="collapsed"
        style={{ overflow: "hidden", borderRadius: 32, background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
        onClick={handleActivate}
      >
        <div className="flex flex-col items-stretch w-full h-full">
          {/* Attachments Area - Moved to top */}
          {attachments.length > 0 && (
            <motion.div
              ref={attachmentsRef}
              className="px-4 pt-3 pb-2 border-b border-border"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
              <div className="flex flex-wrap gap-3">
                {attachments.map((url, index) => {
                  // Verificar se é uma URL da OpenRouter (base64) e extrair os dados
                  let displayUrl = url;
                  let isImage = false;
                  let fileName = fileInfos[url]?.name || `Arquivo ${index + 1}`;
                  let fileType = fileInfos[url]?.type || '';
                  
                  if (url.startsWith('openrouter:')) {
                    const base64Data = url.replace('openrouter:', '');
                    // Verificar se é uma imagem baseado no cabeçalho base64
                    const isImageData = base64Data.startsWith('/9j/') || // JPEG
                                       base64Data.startsWith('iVBORw0KGgo') || // PNG
                                       base64Data.startsWith('R0lGOD') || // GIF
                                       base64Data.startsWith('UklGR'); // WebP
                    
                    if (isImageData) {
                      // Determinar o tipo MIME baseado no cabeçalho
                      let mimeType = 'image/jpeg'; // padrão
                      if (base64Data.startsWith('iVBORw0KGgo')) mimeType = 'image/png';
                      else if (base64Data.startsWith('R0lGOD')) mimeType = 'image/gif';
                      else if (base64Data.startsWith('UklGR')) mimeType = 'image/webp';
                      
                      displayUrl = `data:${mimeType};base64,${base64Data}`;
                      isImage = true;
                    }
                  } else if (url.startsWith('data:image/') || url.startsWith('http')) {
                    isImage = true;
                    displayUrl = url;
                  }
                  
                  return (
                    <div key={index} className="relative group flex flex-col items-center max-w-[80px]">
                      {isImage ? (
                        <img
                          src={displayUrl}
                          alt={fileName}
                          className="w-16 h-16 object-cover rounded-lg border border-border"
                          onLoad={() => {
                            // Recalcular altura quando a imagem carregar
                            if (attachmentsRef.current) {
                              setAttachmentsHeight(attachmentsRef.current.offsetHeight);
                            }
                          }}
                        />
                      ) : (
                        <div 
                          className="w-16 h-16 flex items-center justify-center rounded-lg border border-border bg-muted"
                          ref={(el) => {
                            // Recalcular altura quando o elemento PDF é renderizado
                            if (el && attachmentsRef.current) {
                              setTimeout(() => {
                                if (attachmentsRef.current) {
                                  setAttachmentsHeight(attachmentsRef.current.offsetHeight);
                                }
                              }, 10);
                            }
                          }}
                        >
                          <Paperclip size={20} className="text-muted-foreground" />
                        </div>
                      )}
                      
                      {/* Nome do arquivo */}
                      <span className="text-xs text-muted-foreground mt-1 text-center truncate w-full" title={fileName}>
                        {fileName}
                      </span>
                      
                      <button
                        onClick={() => removeAttachment(url)}
                        className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Remover anexo"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
          
          {/* Input Row */}
          <div className="flex items-center gap-2 p-3 rounded-full w-full">
            {/* File Upload Button - aparece se vision = true ou file = true */}
            {(vision || file) && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={
                    vision && file 
                      ? "image/*,.pdf" 
                      : vision 
                        ? "image/*" 
                        : ".pdf"
                  }
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <button
                  className={`p-3 rounded-full transition ${
                    isUploading 
                      ? "bg-primary/10 text-primary cursor-not-allowed" 
                      : "hover:bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                  title={
                    isUploading 
                      ? "Fazendo upload..." 
                      : vision && file 
                        ? "Anexar imagem ou PDF" 
                        : vision 
                          ? "Anexar imagem" 
                          : "Anexar PDF"
                  }
                  type="button"
                  tabIndex={-1}
                  disabled={isUploading}
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                >
                  <Paperclip size={20} />
                </button>
              </>
            )}
 
            {/* Text Input & Placeholder */}
            <div className="relative flex-1">
              <textarea
                ref={textareaRef}
                value={inputValue}
                onChange={handleInputChange}
                onKeyDown={handleKeyPress}
                onPaste={handlePaste}
                disabled={disabled}
                className="flex-1 border-0 outline-0 rounded-md py-2 text-base bg-transparent w-full font-normal text-foreground placeholder:text-muted-foreground resize-none overflow-hidden"
                style={{ 
                  position: "relative", 
                  zIndex: 1,
                  height: `${textareaHeight}px`,
                  minHeight: '40px',
                  maxHeight: '200px'
                }}
                onFocus={handleActivate}
                placeholder={placeholder}
                rows={1}
              />
              <div className="absolute left-0 top-0 w-full h-full pointer-events-none flex items-center px-3 py-2">
                <AnimatePresence mode="wait">
                  {showPlaceholder && !isActive && !inputValue && !placeholder && shuffledPlaceholders.length > 0 && (
                    <motion.span
                      key={`placeholder-${placeholderKey}`}
                      className="absolute left-0 top-1/2 -translate-y-1/2 text-muted-foreground select-none pointer-events-none"
                      style={{
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        zIndex: 0,
                      }}
                      variants={placeholderContainerVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                    >
                      {currentPlaceholder
                        .split("")
                        .map((char, i) => (
                          <motion.span
                            key={i}
                            variants={letterVariants}
                            style={{ display: "inline-block" }}
                          >
                            {char === " " ? "\u00A0" : char}
                          </motion.span>
                        ))}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>
 
            {audio && (
              <button
                className={`p-3 rounded-full transition ${
                  audioActive
                    ? "bg-primary/10 outline outline-primary/60 text-primary"
                    : "hover:bg-muted text-muted-foreground hover:text-foreground"
                }`}
                title="Entrada de voz"
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleOption('audio');
                }}
              >
                <Mic size={20} />
              </button>
            )}
            <button
              className="flex items-center gap-1 bg-primary hover:bg-primary/90 text-primary-foreground p-3 rounded-full font-medium justify-center disabled:opacity-50 disabled:cursor-not-allowed"
              title={isLoading ? "Parar geração" : "Enviar"}
              type="button"
              onClick={isLoading ? onStopGeneration : handleSend}
              disabled={(!inputValue.trim() && !isLoading) || disabled}
              tabIndex={-1}
            >
              {isLoading ? <Pause size={18} /> : <ArrowUp size={18} />}
            </button>
          </div>

          {/* Expanded Controls */}
          <motion.div
            className="w-full flex justify-start px-4 pb-3 items-center text-sm"
            variants={{
              hidden: {
                opacity: 0,
                y: 20,
                pointerEvents: "none" as const,
                transition: { duration: 0.25 },
              },
              visible: {
                opacity: 1,
                y: 0,
                pointerEvents: "auto" as const,
                transition: { duration: 0.35, delay: 0.08 },
              },
            }}
            initial="hidden"
            animate={isActive || inputValue ? "visible" : "hidden"}
          >
            <div className="flex gap-3 items-center">
              {/* Think Toggle - só aparece se reasoning = true */}
              {reasoning && (
                <button
                  className={`flex items-center gap-1 px-4 py-2 rounded-full transition-all font-medium group ${
                    thinkActive
                      ? "bg-primary/10 outline outline-primary/60 text-primary"
                      : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                  }`}
                  title="Pensar"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleOption('think');
                  }}
                >
                  <Lightbulb
                    className="group-hover:text-yellow-500 transition-all"
                    size={18}
                  />
                  Pensar
                </button>
              )}
 
              {/* Deep Search Toggle - só aparece se webSearch = true */}
              {webSearch && (
                <motion.button
                  className={`flex items-center px-4 gap-1 py-2 rounded-full transition font-medium whitespace-nowrap overflow-hidden justify-start ${
                    deepSearchActive
                      ? "bg-primary/10 outline outline-primary/60 text-primary"
                      : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                  }`}
                  title="Pesquisa Profunda"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleOption('search');
                  }}
                  initial={false}
                  animate={{
                    width: deepSearchActive ? 160 : 36,
                    paddingLeft: deepSearchActive ? 8 : 9,
                  }}
                >
                  <div className="flex-1">
                    <Globe size={18} />
                  </div>
                  <motion.span
                  className="pb-[2px]"
                    initial={false}
                    animate={{
                      opacity: deepSearchActive ? 1 : 0,
                    }}
                  >
                    Pesquisa na web
                  </motion.span>
                </motion.button>
              )}
            </div>
          </motion.div>
        </div>
      </motion.div>
      
      {/* Feedback visual para paste de imagem */}
      <AnimatePresence>
        {pasteSuccess && (
          <motion.div
            className="absolute top-2 right-2 bg-green-500 text-white px-3 py-2 rounded-lg shadow-lg flex items-center gap-2 z-50"
            initial={{ opacity: 0, y: -20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.8 }}
            transition={{ duration: 0.3 }}
          >
            <Image size={16} />
            <span className="text-sm font-medium">Imagem colada com sucesso!</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
 
export { AIChatInput };