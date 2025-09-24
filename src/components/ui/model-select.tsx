"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import { ChevronDown, Check, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "../../lib/supabase";
import { authService } from "../../lib/auth";

interface ModelOption {
  id: string;
  label: string;
  value: string;
  description: string;
  icon: React.ReactNode;
  badge?: string;
  price?: number | null;
}

interface ModelSelectProps {
  options?: ModelOption[];
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  onOpenChange?: (isOpen: boolean) => void;
}

const ModelSelect = ({ 
  options = [], 
  defaultValue,
  onChange,
  placeholder = "Choose Model",
  className = "",
  onOpenChange
}: ModelSelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState<ModelOption | undefined>(undefined);
  const ref = useRef<HTMLDivElement>(null);
  
  // Fechar dropdown quando clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isOpen && ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false);
        onOpenChange?.(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onOpenChange]);
  const [fetchedOptions, setFetchedOptions] = useState<ModelOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Buscar dados do usuário atual
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const userData = await authService.getCurrentUserData();
        setCurrentUser(userData);
      } catch (error) {
        console.error('Erro ao buscar usuário:', error);
      }
    };

    fetchCurrentUser();
  }, []);

  // Função para gerar badges de preço
  const getPriceBadges = (model: any) => {
    const badges = [];
    
    // Sempre adiciona a badge "Padrão" se aplicável
    if (model.default_model) {
      badges.push("Padrão");
    }
  
    {
      if (!model.price || model.price === 0) {
        badges.push("Grátis");
      } else {
        badges.push(`${model.price} créditos`);
      }
    }
    
    return badges.length > 0 ? badges : ["Grátis"]; // Fallback se não houver badges
  };

  useEffect(() => {
    const fetchModels = async () => {
      console.log("🔄 Iniciando busca de modelos...");
      console.log("🔧 Supabase URL:", import.meta.env.VITE_SUPABASE_URL);
      console.log("🔧 Supabase Key exists:", !!import.meta.env.VITE_SUPABASE_ANON_KEY);
      
      setIsLoading(true);
      
      try {
        console.log("🔗 Testando conexão com Supabase...");
        
        // Buscar modelos e providers separadamente para evitar problemas de join
        const { data: modelsData, error: modelsError } = await supabase
          .from('models')
          .select('*')
          .eq('active', true)
          .eq('deleted', false)
          .order('order', { ascending: true });

        console.log("📊 Dados dos modelos:", { modelsData, modelsError });

        if (modelsError) {
          console.error("❌ Error fetching models:", modelsError);
          console.log("🔄 Usando dados de fallback devido ao erro");
          
          // Fallback com dados reais do Supabase
          const fallbackModel = { default_model: true, price: 0 };
          const badges = getPriceBadges(fallbackModel);
          
          const fallbackOptions: ModelOption[] = [
            {
              id: "7ada331a-7af7-469e-8700-ea9887335b5b",
              label: "Gemini 2.5 Pro",
              value: "gemini-25-pro",
              description: "Modelo do Google com capacidades Multimodais Avançadas",
              icon: <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Google_%22G%22_logo.svg/768px-Google_%22G%22_logo.svg.png" alt="Google" className="h-4 w-4 object-contain rounded-full" />,
              badge: badges.join(" • ")
            }
          ];
          
          setFetchedOptions(fallbackOptions);
          setIsLoading(false);
          return;
        }

        if (!modelsData || modelsData.length === 0) {
          console.log("⚠️ No models found, usando fallback");
          
          // Fallback com dados reais do Supabase
          const fallbackModel = { default_model: true, price: 0 };
          const badges = getPriceBadges(fallbackModel);
          
          const fallbackOptions: ModelOption[] = [
            {
              id: "7ada331a-7af7-469e-8700-ea9887335b5b",
              label: "Gemini 2.5 Pro",
              value: "gemini-25-pro",
              description: "Modelo do Google com capacidades Multimodais Avançadas",
              icon: <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Google_%22G%22_logo.svg/768px-Google_%22G%22_logo.svg.png" alt="Google" className="h-4 w-4 object-contain rounded-full" />,
              badge: badges.join(" • ")
            }
          ];
          
          setFetchedOptions(fallbackOptions);
          setIsLoading(false);
          return;
        }

        console.log("✅ Models found:", modelsData.length);

        // Buscar providers para obter os logos
        const { data: providersData, error: providersError } = await supabase
          .from('providers')
          .select('*')
          .eq('active', true)
          .eq('deleted', false);

        console.log("📊 Dados dos providers:", { providersData, providersError });

        // Mapeamento com logos dos providers
        const mapped: ModelOption[] = modelsData.map((m: any) => {
          const provider = providersData?.find(p => p.id === m.provider_id);
          const badges = getPriceBadges(m);
          
          return {
            id: m.id,
            label: m.name,
            value: m.name.toLowerCase().replace(/\s+/g, "-").replace(/\./g, ""),
            description: m.description || "",
            icon: provider?.logo_url ? 
              <img src={provider.logo_url} alt={provider.name} className="h-4 w-4 object-contain rounded-full" /> : 
              <Zap className="h-4 w-4" />,
            badge: badges.join(" • "),
            price: m.price
          };
        });

        console.log("🔄 Mapped options:", mapped);
        setFetchedOptions(mapped);
        setIsLoading(false);
        console.log("✅ Loading set to false, options set");
      } catch (err) {
        console.error("💥 Exception:", err);
        console.log("🔄 Usando dados de fallback devido à exceção");
        
        // Fallback com dados reais do Supabase
        const fallbackModel = { default_model: true, price: 0 };
        const badges = getPriceBadges(fallbackModel);
        
        const fallbackOptions: ModelOption[] = [
          {
            id: "7ada331a-7af7-469e-8700-ea9887335b5b",
            label: "Gemini 2.5 Pro",
            value: "gemini-25-pro",
            description: "Modelo do Google com capacidades Multimodais Avançadas",
            icon: <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Google_%22G%22_logo.svg/768px-Google_%22G%22_logo.svg.png" alt="Google" className="h-4 w-4 object-contain rounded-full" />,
            badge: badges.join(" • ")
          }
        ];
        
        setFetchedOptions(fallbackOptions);
        setIsLoading(false);
      }
    };

    fetchModels();
  }, [currentUser]); // Adiciona currentUser como dependência

  const effectiveOptions = options.length > 0 ? options : fetchedOptions;

  useEffect(() => {
    console.log("🎯 useEffect para seleção:", { 
      isLoading, 
      effectiveOptionsLength: effectiveOptions.length, 
      defaultValue,
      selected: selected?.value,
      effectiveOptions 
    });
    
    // Só executa quando não está carregando e há opções disponíveis
    // E quando não há modelo selecionado ainda (evita reset)
    if (!isLoading && effectiveOptions.length > 0 && !selected) {
      console.log("🔍 Procurando modelo padrão...");
      
      if (defaultValue) {
        const item = effectiveOptions.find((i) => i.value === defaultValue);
        if (item) {
          console.log("✅ Modelo encontrado por defaultValue:", item);
          setSelected(item);
        }
      } else {
        // Procura primeiro pelo modelo com default_model = true
        const defaultModel = effectiveOptions.find(opt => opt.badge === "Padrão");
        if (defaultModel) {
          console.log("✅ Modelo padrão encontrado:", defaultModel);
          setSelected(defaultModel);
          // Chama onChange para atualizar o store automaticamente
          onChange?.(defaultModel.value);
        } else {
          console.log("⚠️ Nenhum modelo padrão encontrado, usando o primeiro:", effectiveOptions[0]);
          setSelected(effectiveOptions[0]);
          // Chama onChange para atualizar o store automaticamente
          onChange?.(effectiveOptions[0].value);
        }
      }
    } else {
      console.log("⏳ Aguardando carregamento, opções ou modelo já selecionado...");
    }
  }, [defaultValue, effectiveOptions, isLoading]);

  // useEffect separado para sincronizar com defaultValue quando ele mudar
  useEffect(() => {
    if (defaultValue && effectiveOptions.length > 0) {
      const item = effectiveOptions.find((i) => i.value === defaultValue);
      if (item && (!selected || selected.value !== defaultValue)) {
        console.log("🔄 Sincronizando com defaultValue:", item);
        setSelected(item);
      }
    }
  }, [defaultValue, effectiveOptions, selected]);

  const onSelect = (value: string) => {
    const item = effectiveOptions.find((i) => i.value === value);
    setSelected(item as ModelOption);
    setIsOpen(false);
    onOpenChange?.(false);
    onChange?.(value);
  };

  return (
    <MotionConfig
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 25,
        ease: [0.65, 0, 0.35, 1] as const,
      }}
    >
      <div className={`relative flex items-center w-full ${className}`}>
        <AnimatePresence mode="popLayout">
          {!isOpen ? (
            <motion.div
              whileTap={{ scale: 0.95 }}
              animate={{
                borderRadius: 16,
              }}
              layout
              layoutId="model-dropdown"
              onClick={() => {
                setIsOpen(true);
                onOpenChange?.(true);
              }}
              className="overflow-hidden rounded-2xl border border-border bg-background shadow-lg hover:shadow-xl transition-shadow cursor-pointer w-full"
            >
              {isLoading || !selected ? (
                <div className="px-4 py-2 text-sm text-muted-foreground">
                  Carregando modelos...
                </div>
              ) : (
                <ModelSelectItem item={selected} />
              )}
            </motion.div>
          ) : (
            <motion.div
              layout
              initial={{ opacity: 0, y: -10 }}
              animate={{ 
                opacity: 1, 
                y: 0,
                borderRadius: 20
              }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              layoutId="model-dropdown"
              style={{ backgroundColor: 'hsl(var(--background))', backdropFilter: 'blur(10px)' }}
              className="absolute top-0 left-0 z-[100] overflow-hidden rounded-[20px] w-full min-w-[380px] max-w-[450px] border border-border py-3 shadow-2xl bg-background"
              ref={ref}
            >
              <SelectHeader 
                setOpen={setIsOpen} 
                placeholder={placeholder} 
                modelCount={effectiveOptions.length} 
                onOpenChange={onOpenChange} 
              />
              <div className="w-full overflow-y-auto max-h-80 scrollbar-hide">
                {effectiveOptions.map((item, index) => (
                  <ModelSelectItem
                    key={item.id}
                    order={index}
                    noDescription={false}
                    item={item}
                    onChange={onSelect}
                    isSelected={selected?.value === item.value}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};

const SelectHeader = ({ 
  setOpen, 
  placeholder,
  modelCount = 0,
  onOpenChange
}: { 
  setOpen: (open: boolean) => void;
  placeholder: string;
  modelCount?: number;
  onOpenChange?: (isOpen: boolean) => void;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ delay: 0.1 }}
      layout
      className="flex items-center justify-between px-5 pb-3"
    >
      <div className="flex items-center gap-2">
        <motion.h3 layout className="text-lg font-semibold text-foreground">
          {placeholder}
        </motion.h3>
        <span className="px-2 py-1 text-xs font-medium bg-muted/50 text-muted-foreground rounded-full">
          {modelCount} {modelCount === 1 ? 'modelo' : 'modelos'}
        </span>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          setOpen(false);
          onOpenChange?.(false);
        }}
        className="h-8 w-8 p-0 rounded-full hover:bg-muted"
      >
        <ChevronDown className="h-4 w-4 rotate-180" />
      </Button>
    </motion.div>
  );
};

interface ModelSelectItemProps {
  item?: ModelOption;
  noDescription?: boolean;
  order?: number;
  onChange?: (value: string) => void;
  isSelected?: boolean;
}

const animation = {
  hidden: {
    opacity: 0,
    y: 10,
    scale: 0.95,
  },
  visible: (custom: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      delay: custom * 0.05,
      duration: 0.4,
      ease: [0.25, 0.1, 0.25, 1] as const,
    },
  }),
  exit: (custom: number) => ({
    opacity: 0,
    y: 10,
    scale: 0.95,
    transition: {
      delay: custom * 0.02,
      duration: 0.2,
    },
  }),
};

const ModelSelectItem = ({
  item,
  noDescription = true,
  order = 0,
  onChange,
  isSelected = false,
}: ModelSelectItemProps) => {
  return (
    <motion.div
      className={`group relative flex cursor-pointer items-center justify-between gap-3 px-3 py-2 transition-colors hover:bg-muted/50 ${
        noDescription && "!py-2"
      } ${isSelected && !noDescription ? "bg-muted/30" : ""}`}
      variants={animation}
      initial="hidden"
      animate="visible"
      exit="exit"
      key={`model-${item?.id}-order-${order}`}
      custom={order}
      onClick={() => onChange?.(item?.value as string)}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
    >
      <div className="flex items-center gap-2 flex-1">
        <motion.div
          layout
          layoutId={`icon-${item?.id}`}
          className={`flex h-8 w-8 items-center justify-center rounded-lg border border-border/50 bg-gradient-to-br from-background to-muted/30 shadow-sm ${
            isSelected && !noDescription ? "border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10" : ""
          }`}
        >
          <div className="text-foreground/80">
            {item?.icon && React.cloneElement(item.icon as React.ReactElement, { className: "h-4 w-4" })}
          </div>
        </motion.div>
        
        <motion.div layout className="flex flex-col flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <motion.h4
              layoutId={`label-${item?.id}`}
              className="text-sm font-semibold text-foreground truncate"
            >
              {item?.label}
            </motion.h4>
            {item?.badge && (
              <span className="px-2 py-0.5 text-xs font-medium bg-primary/10 text-primary rounded-full">
                {item.badge}
              </span>
            )}
          </div>
          {!noDescription && (
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-xs text-muted-foreground mt-1 line-clamp-2"
            >
              {item?.description}
            </motion.p>
          )}
        </motion.div>
      </div>
      
      <div className="flex items-center gap-2">
        {isSelected && !noDescription && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground"
          >
            <Check className="h-3 w-3" />
          </motion.div>
        )}
        {noDescription && (
          <motion.div
            layout
            className="flex items-center justify-center"
          >
            <ChevronDown className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors" />
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

// Removido defaultOptions não utilizado

export { ModelSelect, type ModelOption, type ModelSelectProps };