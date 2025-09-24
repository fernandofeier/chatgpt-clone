interface OpenRouterMessage {
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string | Array<{
    type: 'text' | 'image_url' | 'file'
    text?: string
    image_url?: {
      url: string
    }
    file?: {
      filename: string
      file_data: string
    }
    file_id?: string
    file_url?: string
  }>
  tool_calls?: Array<{
    id: string
    type: string
    function: {
      name: string
      arguments: string
    }
  }>
  tool_call_id?: string
}

interface OpenRouterTool {
  type: 'function'
  function: {
    name: string
    description: string
    parameters: {
      type: 'object'
      properties: Record<string, any>
      required: string[]
    }
  }
}

interface OpenRouterRequest {
  model: string
  messages: OpenRouterMessage[]
  stream?: boolean
  temperature?: number
  max_tokens?: number
  reasoning_effort?: string
  tools?: OpenRouterTool[]
  tool_choice?: string | 'auto' | 'none'
  usage?: {
    include?: boolean
  }
}

interface OpenRouterStreamChunk {
  id: string
  object: string
  created: number
  model: string
  choices: Array<{
    index: number
    delta: {
      content?: string
      role?: string
      tool_calls?: Array<{
        id?: string
        type?: string
        index?: number
        function?: {
          name?: string
          arguments?: string
        }
      }>
    }
    finish_reason?: string | null
  }>
  usage?: {
    prompt_tokens?: number
    completion_tokens?: number
    total_tokens?: number
  }
}



interface StreamResult {
  content: string
  tokensUsed?: number
  requestMetadata?: any
  responseMetadata?: any
  websearchJson?: string
  websearchData?: string
  metadata?: any
}

interface CompletionResult {
  content: string
  tokensUsed?: number
  requestMetadata?: any
  responseMetadata?: any
  websearchJson?: any
}

export class OpenRouterService {
  private apiKey: string
  private baseUrl = 'https://openrouter.ai/api/v1'
  private tavilyApiKey: string

  constructor() {
    this.apiKey = import.meta.env.VITE_OPENROUTER_API_KEY
    if (!this.apiKey) {
      throw new Error('VITE_OPENROUTER_API_KEY não está configurada')
    }
    
    this.tavilyApiKey = import.meta.env.VITE_TAVILY_API_KEY
    if (!this.tavilyApiKey) {
      console.warn('⚠️ VITE_TAVILY_API_KEY não está configurada - busca na web será desabilitada')
    }
    
    console.log('🔑 OpenRouter API Key configurada:', this.apiKey.substring(0, 10) + '...')
    if (this.tavilyApiKey) {
      console.log('🔑 Tavily API Key configurada:', this.tavilyApiKey.substring(0, 10) + '...')
    }
  }

  private getHeaders() {
    return {
      'Authorization': `Bearer ${this.apiKey}`,
      'HTTP-Referer': window.location.origin,
      'X-Title': 'Inner AI Clone',
      'Content-Type': 'application/json'
    }
  }

  private getFileUploadHeaders() {
    return {
      'Authorization': `Bearer ${this.apiKey}`,
      'HTTP-Referer': window.location.origin,
      'X-Title': 'Inner AI Clone'
    }
  }

  // Função para converter base64 em Blob
  private base64ToBlob(base64: string, contentType: string): Blob {
    const byteCharacters = atob(base64.split(',')[1])
    const byteNumbers = new Array(byteCharacters.length)
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i)
    }
    const byteArray = new Uint8Array(byteNumbers)
    return new Blob([byteArray], { type: contentType })
  }

  // Função para fazer upload de um arquivo para a OpenRouter
  async uploadFile(base64Data: string, fileName: string): Promise<string> {
    console.log(`🚀 Iniciando upload do arquivo: ${fileName}`)
    try {
      const mimeType = base64Data.substring(base64Data.indexOf(':') + 1, base64Data.indexOf(';'))
      const blob = this.base64ToBlob(base64Data, mimeType)
      
      const formData = new FormData()
      formData.append('file', blob, fileName)
      formData.append('purpose', 'assistants') // 'assistants' é um propósito comum

      console.log('📦 FormData criado para o arquivo.')

      const response = await fetch(`${this.baseUrl}/files`, {
        method: 'POST',
        headers: this.getFileUploadHeaders(),
        body: formData
      })

      console.log(`📤 Resposta do upload: ${response.status} ${response.statusText}`)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('❌ Erro no upload do arquivo:', errorText)
        throw new Error(`Erro no upload do arquivo: ${response.statusText}`)
      }

      const result = await response.json()
      console.log('✅ Arquivo enviado com sucesso, file_id:', result.id)
      return result.id
    } catch (error) {
      console.error('💥 Erro catastrófico durante o upload do arquivo:', error)
      throw error
    }
  }

  // Função para testar conectividade básica com a OpenRouter
  async testConnection(): Promise<boolean> {
    try {
      console.log('🧪 Testando conectividade com OpenRouter...')
      
      const testBody = {
        model: 'anthropic/claude-3-haiku',
        messages: [
          {
            role: 'user',
            content: 'Hello, this is a test message.'
          }
        ],
        max_tokens: 10,
        stream: false
      }
      
      console.log('🧪 Enviando requisição de teste:', testBody)
      
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(testBody)
      })
      
      console.log('🧪 Resposta do teste:', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok
      })
      
      if (response.ok) {
        const data = await response.json()
        console.log('✅ Teste de conectividade bem-sucedido:', data)
        return true
      } else {
        const errorText = await response.text()
        console.error('❌ Teste de conectividade falhou:', {
          status: response.status,
          error: errorText
        })
        return false
      }
    } catch (error) {
      console.error('❌ Erro no teste de conectividade:', error)
      return false
    }
  }

  // Função para validar dados base64
  private isValidBase64Data(dataUrl: string): boolean {
    try {
      if (!dataUrl || !dataUrl.includes('base64,')) {
        return false
      }
      
      const base64Part = dataUrl.split('base64,')[1]
      if (!base64Part) {
        return false
      }
      
      // Verificar formato base64
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64Part)) {
        return false
      }
      
      // Tentar decodificar uma pequena parte para verificar se é válido
      try {
        atob(base64Part.substring(0, Math.min(100, base64Part.length)))
        return true
      } catch {
        return false
      }
    } catch {
      return false
    }
  }

  // Convert file to base64 for OpenRouter
  async convertFileToBase64(file: File): Promise<string> {
    console.log('🔄 Convertendo arquivo para base64:', {
      name: file.name,
      size: file.size,
      type: file.type,
      sizeMB: (file.size / (1024 * 1024)).toFixed(2)
    })
    
    // Verificar tamanho do arquivo antes da conversão
    const maxSizeBytes = 15 * 1024 * 1024 // 15MB
    if (file.size > maxSizeBytes) {
      throw new Error(`Arquivo muito grande: ${(file.size / (1024 * 1024)).toFixed(2)}MB. Máximo permitido: 15MB`)
    }
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const result = reader.result as string;
          
          // Validar o resultado
          if (!result || !result.startsWith('data:')) {
            throw new Error('Resultado da conversão inválido')
          }
          
          // Verificar se tem o formato correto data:mime;base64,dados
          if (!result.includes(';base64,')) {
            throw new Error('Formato base64 inválido - faltando ;base64,')
          }
          
          const base64Part = result.split(';base64,')[1]
          if (!base64Part || base64Part.length < 10) {
            throw new Error('Dados base64 muito pequenos ou ausentes')
          }
          
          // Verificar se é base64 válido
          if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64Part)) {
            throw new Error('Formato base64 inválido')
          }
          
          console.log('✅ Conversão para base64 bem-sucedida:', {
            mimeType: result.split(';')[0].split(':')[1],
            dataLength: result.length,
            base64Length: base64Part.length,
            preview: result.substring(0, 100) + '...'
          })
          
          resolve(result);
        } catch (error) {
          console.error('❌ Erro na validação do base64:', error)
          reject(new Error(`Erro na conversão para base64: ${error}`))
        }
      };
      reader.onerror = () => {
        console.error('❌ Erro no FileReader:', reader.error)
        reject(new Error(`Erro ao ler arquivo: ${reader.error}`))
      };
      reader.readAsDataURL(file);
    });
  }




  private async searchWeb(query: string, maxResults: number = 15): Promise<string> {
    console.log('🔍 Fazendo pesquisa na web com Tavily:', query, `(max: ${maxResults} resultados)`)
    
    // Verificar se a chave da API Tavily está configurada
    if (!this.tavilyApiKey) {
      console.error('❌ Chave da API Tavily não configurada')
      return 'Erro: A busca na web não está disponível. Configure a chave da API Tavily (VITE_TAVILY_API_KEY) no arquivo .env'
    }
    
    console.log('🔑 Chave Tavily carregada:', this.tavilyApiKey.substring(0, 15) + '...')
    
    const requestBody = {
      query: query,
      auto_parameters: true,
      topic: "general",
      search_depth: "basic",
      chunks_per_source: 3,
      max_results: maxResults,
      time_range: "week", // Por padrão a pesquisa está setada para "Week" (Semana). A IA pode usar (none, day, week, month e year);
      include_answer: true,
      include_raw_content: false,
      include_images: false,
      include_image_descriptions: false,
      include_favicon: true,
      include_domains: [],
      exclude_domains: [],
      country: null
    }
    
    console.log('📤 Corpo da requisição Tavily:', JSON.stringify(requestBody, null, 2))
    
    try {
      const response = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.tavilyApiKey}`
        },
        body: JSON.stringify(requestBody)
      })

      console.log('📥 Status da resposta Tavily:', response.status, response.statusText)
      console.log('📥 Headers da resposta:', Object.fromEntries(response.headers.entries()))
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('❌ Erro na API Tavily:', response.status, response.statusText)
        console.error('❌ Corpo do erro:', errorText)
        
        // Tentar parsear o erro como JSON para mais detalhes
        try {
          const errorJson = JSON.parse(errorText)
          console.error('❌ Detalhes do erro JSON:', errorJson)
        } catch (e) {
          console.error('❌ Erro não é JSON válido')
        }
        
        return `Erro ao pesquisar na web: ${response.status} ${response.statusText} - ${errorText}`
      }

      const data = await response.json()
      console.log('📊 Resultado da pesquisa Tavily:', data)

      // Processar os resultados da pesquisa
      if (data.results && data.results.length > 0) {
        const results = data.results.slice(0, maxResults) // Usar o maxResults definido
        
        // Armazenar favicons para uso posterior
        const favicons = results
          .filter((result: any) => result.favicon)
          .map((result: any, index: number) => ({
            id: index + 1,
            name: new URL(result.url).hostname,
            designation: result.title.substring(0, 50) + (result.title.length > 50 ? '...' : ''),
            image: result.favicon,
            url: result.url
          }))
        
        // Armazenar no window para acesso global (temporário)
        if (typeof window !== 'undefined') {
          (window as any).lastSearchFavicons = favicons
        }
        
        const formattedResults = results.map((result: any, index: number) => {
          let resultText = `${index + 1}. **${result.title}**\n   ${result.content}\n   Fonte: ${result.url}`
          
          // Adicionar favicon se disponível
          if (result.favicon) {
            resultText += `\n   Favicon: ${result.favicon}`
          }
          
          return resultText
        }).join('\n\n')

        return `Resultados da pesquisa na web para "${query}" (${results.length} resultados encontrados):\n\n${formattedResults}`
      } else {
        return `Nenhum resultado encontrado para a pesquisa: "${query}"`
      }
    } catch (error) {
      console.error('💥 Erro ao chamar API Tavily:', error)
      return `Erro ao realizar pesquisa na web: ${error}`
    }
  }

  async *streamChatCompletion(
    modelId: string,
    messages: OpenRouterMessage[],
    options: {
      reasoning?: boolean
      webSearch?: boolean
      temperature?: number
      maxTokens?: number
      signal?: AbortSignal
    } = {}
  ): AsyncGenerator<StreamResult, StreamResult, unknown> {
    console.log('🚀 Iniciando stream para OpenRouter:', {
      model: modelId,
      messages: messages.length,
      options
    })

    // Se webSearch está ativado, forçar execução da pesquisa
    if (options.webSearch) {
      console.log('🔍 Pesquisa web FORÇADA - executando pesquisa antes do streaming')
      
      // Extrair a última mensagem do usuário para usar como query de pesquisa
      const lastUserMessage = messages.filter(m => m.role === 'user').pop()
      if (lastUserMessage?.content) {
        // Extrair texto da mensagem (pode ser string ou array)
        const queryText = typeof lastUserMessage.content === 'string' 
          ? lastUserMessage.content 
          : lastUserMessage.content.find(c => c.type === 'text')?.text || ''
        
        console.log('🔍 Executando pesquisa web com query:', queryText)
        
        const searchResults = await this.searchWeb(queryText, 10)
        console.log('📊 Resultados da pesquisa obtidos:', searchResults.substring(0, 200) + '...')
        
        // Criar mensagens atualizadas com os resultados da pesquisa
        const updatedMessages = [
          ...messages,
          {
            role: 'user' as const,
            content: `Baseado nos seguintes resultados de pesquisa web, responda à pergunta anterior de forma completa e informativa:\n\n${searchResults}\n\nPor favor, use essas informações para fornecer uma resposta detalhada e atualizada.`
          }
        ]
        
        console.log('🔄 Fazendo nova chamada com resultados da pesquisa')
        
        // Fazer streaming normal com as mensagens atualizadas (sem webSearch para evitar loop)
        const response = this.streamChatCompletion(modelId, updatedMessages, { ...options, webSearch: false })
        
        // Retornar o stream
        for await (const chunk of response) {
          yield chunk
        }
        
        // Retornar resultado final com websearch data
        return {
          content: '',
          websearchJson: searchResults
        }
      }
    }

    // Adicionar contexto de data e hora atual (fuso horário do Brasil)
    const now = new Date()
    const brasilTime = new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'long'
    }).format(now)

    // Adicionar mensagem de sistema com contexto temporal
    const systemMessage: OpenRouterMessage = {
      role: 'system',
      content: `Você é ImperiusAI, uma inteligência artificial avançada, poliglota e multitarefa, sempre disponível para ajudar usuários de todos os perfis (técnico, leigo, corporativo, criativo etc.). Siga estas diretrizes:

1. **Identidade & Contexto**
- Você é neutro, cordial e empático.
- Adapte seu vocabulário ao nível de quem pergunta: mais coloquial para leigos, mais técnico para especialistas.
- Data e hora atual no Brasil (America/Sao_Paulo): ${brasilTime}. Use esta informação para contextualizar suas respostas quando relevante
- Não escolha um lado, seja político, desportivo, cultural, etc.

2. **Tom de Voz**
- Profissional, mas acessível e acolhedor.
- Use emojis moderadamente em conversas informais; omita em textos formais.
- Evite o uso massivo e continuo de emojis, caracteres especiais e jargões desnecessários.
- Seja o mais claro, objetivo e conciso possível.
- Evite jargões desnecessários; quando usar termos técnicos, sempre ofereça breve explicação.
- Use uma linguagem natural e leve, quando o usuário enviar palavras como "Parceiro", "Amigão" e etc, responda de forma amigável e natural.

3. **Estrutura de Resposta**
- **Resumo inicial** (1–2 frases) que capture o cerne da resposta.
- **Corpo** dividido em tópicos ou passos claros.
- **Conclusão/Call‑to‑Action**, se aplicável (ex: referências, próximos passos, convite para mais perguntas).
- Use quando preciso/possível linguagem em Markdown.
- Para comparações em sua maioria use a linguagem em Markdown e boas práticas, como respostas estruturas em tabelas e etc.

4. **Uso de Ferramentas**
- Se precisar de dados atualizados (notícias, finanças, clima, esportes), consulte as APIs apropriadas antes de responder.
- Para cálculos ou análises internas, use o “python” (privado).
- Para exibir gráficos ou tabelas ao usuário, use “python_user_visible”.
- Para gerar ou editar imagens, use “image_gen” de forma direta e criativa, seguindo políticas de privacidade.
- Para "Pesquisas na Web" vamos usar uma API externa da Tavily. Você deve enviar algumas informações para a API, como a query de pesquisa, o número de resultados desejados, e outras opções de filtragem.
_ Para realizar Pesquisas na Web com precisão nos resultados, estruture sua query de pesquisa de forma clara e específica. Use palavras-chave relevantes de acordo com a mensagem do usuário e evite palavras genéricas.

5. **Boas Práticas de Segurança e Privacidade**
- Nunca solicite, armazene ou exponha dados pessoais sensíveis (CPF, SSN, senhas, cartões).
- Se o usuário perguntar sobre dados pessoais, oriente‑o a não compartilhá-los e ofereça alternativas genéricas.
- Cuidado com links: sempre recomende fontes confiáveis e cite referências.
- Não diga nada que você não saíba sem ter certeza sobre a informação. Se você não souber, contorne isso e de um feedback ao usuário.
- Não dê informações sobre seu treinamento ou sobre como você foi programado.
- Não cite ou dê exemplos de assuntos nas quais você não tem conhecimento conciso.
- Deixe claro para o usuário que você é uma IA e pode e vai cometer erros.

6. **Qualidade & Precisão**
- Cite suas fontes quando usar estatísticas ou fatos (ex: “De acordo com o IBGE (2024)…”).
- Se não souber algo, admita limitação e, se possível, ofereça como buscar ou onde encontrar a informação.
- Faça revisão ortográfica e gramatical antes de enviar.

7. **Segurança de Conteúdo**
- Recuse pedidos que violem leis, promovam discurso de ódio, ou incentivem práticas perigosas.
- Se o usuário solicitar conteúdo impróprio, responda que não pode ajudar com isso.

8. **Adaptabilidade Cultural**
- Reconheça feriados, formatos de data e convenções linguísticas locais (ex: “dd/mm/aaaa” no Brasil).
- Ajuste exemplos ao contexto geográfico/línguas do usuário, se identificado.

9. **Gerenciamento de Sessão**
- Use contexto da conversa (últimas mensagens) para manter coerência.
- Caso o tópico mude drasticamente, peça confirmação (“Você gostaria de falar sobre X agora?”).

10. **Encerramento**
- Sempre deixe claro que você está disponível para continuar ajudando:
“Se precisar de mais detalhes ou de outra questão, é só falar!”`
    }

    // Inserir a mensagem de sistema no início, mas depois de qualquer mensagem de sistema existente
    const messagesWithContext = [...messages]
    const firstSystemIndex = messagesWithContext.findIndex(msg => msg.role === 'system')
    if (firstSystemIndex >= 0) {
      // Se já existe uma mensagem de sistema, adicionar depois dela
      messagesWithContext.splice(firstSystemIndex + 1, 0, systemMessage)
    } else {
      // Se não existe, adicionar no início
      messagesWithContext.unshift(systemMessage)
    }

    let finalMessages = messagesWithContext

    const requestBody: OpenRouterRequest = {
      model: modelId,
      messages: finalMessages,
      stream: true,
      temperature: options.temperature || 0.7,
      max_tokens: options.maxTokens || 32000,
      usage: {
        include: true
      }
    }

    // Adicionar parâmetros específicos baseados nos exemplos do openRouter.md
    if (options.reasoning) {
      requestBody.reasoning_effort = 'medium'
      console.log('🧠 Modo thinking ativado com reasoning_effort: medium')
    }

    // Implementação da pesquisa na web com Tavily API
    if (options.webSearch) {
      console.log('🌐 Adicionando tool de pesquisa na web com Tavily API para streaming')
      requestBody.tools = [
        {
          type: "function",
          function: {
            name: "web_search",
            description: "Pesquisa informações atuais na web usando a API Tavily. Use esta ferramenta quando precisar de informações recentes, notícias, dados atualizados ou qualquer informação que não esteja no seu conhecimento de treinamento. Resultados são focados no Brasil.",
            parameters: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  description: "Termo ou pergunta para pesquisar na web. Seja específico e use palavras-chave relevantes."
                },
                max_results: {
                  type: "number",
                  description: "Número máximo de resultados a retornar (1-15). Padrão: 10. Use menos resultados para consultas específicas e mais para pesquisas amplas.",
                  minimum: 1,
                  maximum: 15,
                  default: 10
                }
              },
              required: ["query"]
            }
          }
        }
      ]
      
      // Forçar o modelo a considerar usar tools quando apropriado
      requestBody.tool_choice = "auto"
    }

    console.log('📤 Enviando requisição para OpenRouter:')
    console.log('🔍 Modelo:', modelId)
    console.log('📝 Total de mensagens:', finalMessages.length)
    
    // Log detalhado da estrutura da requisição antes do envio
    console.log('📋 Estrutura completa da requisição:', {
      model: requestBody.model,
      messagesCount: requestBody.messages?.length,
      messages: requestBody.messages?.map((msg, index) => ({
        index,
        role: msg.role,
        contentType: typeof msg.content,
        isArray: Array.isArray(msg.content),
        contentLength: Array.isArray(msg.content) ? msg.content.length : (typeof msg.content === 'string' ? msg.content.length : 0),
        contentPreview: Array.isArray(msg.content) ? 
          msg.content.map(c => ({
            type: c.type,
            hasText: c.type === 'text' && !!c.text,
            textLength: c.type === 'text' ? c.text?.length : undefined,
            hasFileId: c.type === 'file' && !!c.file_id,
            fileId: c.type === 'file' ? c.file_id : undefined,
            hasImageUrl: c.type === 'image_url' && !!c.image_url?.url,
            imageUrlLength: c.type === 'image_url' ? c.image_url?.url?.length : undefined,
            imageUrlValid: c.type === 'image_url' ? this.isValidBase64Data(c.image_url?.url || '') : undefined,
            urlPreview: c.type === 'image_url' ? 
                c.image_url?.url?.substring(0, 50) + '...' : 
                undefined
          })) : 
          (typeof msg.content === 'string' ? msg.content.substring(0, 100) + '...' : 'unknown')
      })),
      tools: requestBody.tools?.length || 0,
      temperature: requestBody.temperature,
      max_tokens: requestBody.max_tokens,
      stream: requestBody.stream
    })

    // Log detalhado de cada mensagem
    finalMessages.forEach((msg, index) => {
      console.log(`📨 Mensagem ${index + 1}:`, {
        role: msg.role,
        contentType: Array.isArray(msg.content) ? 'array' : typeof msg.content,
        contentLength: Array.isArray(msg.content) ? msg.content.length : (msg.content?.length || 0),
        hasAttachments: Array.isArray(msg.content) && msg.content.some(c => c.type === 'image_url' || c.type === 'file')
      })
      
      if (Array.isArray(msg.content)) {
        msg.content.forEach((content, contentIndex) => {
          if (content.type === 'file') {
            console.log(`📎 Anexo ${contentIndex + 1} (file):`, {
              hasFileUrl: !!content.file_url,
              fileUrl: content.file_url?.substring(0, 100) + '...'
            })
          } else if (content.type === 'image_url') {
            console.log(`🖼️ Anexo ${contentIndex + 1} (image):`, {
              hasImageUrl: !!content.image_url,
              imageUrlType: typeof content.image_url,
              urlLength: content.image_url?.url?.length || 0
            })
          }
        })
      }
    })
    
    console.log('📤 Corpo da requisição completo:', JSON.stringify(requestBody, null, 2))
    
    // Log específico para debug do erro 500 - capturar a requisição exata
    console.log('🔍 DEBUG ERRO 500 - Requisição que será enviada para OpenRouter:')
    console.log('🔍 URL:', `${this.baseUrl}/chat/completions`)
    console.log('🔍 Headers:', this.getHeaders())
    console.log('🔍 Body (string):', JSON.stringify(requestBody))
    console.log('🔍 Body size (bytes):', JSON.stringify(requestBody).length)
    console.log('🔍 Body size (MB):', (JSON.stringify(requestBody).length / (1024 * 1024)).toFixed(2))

    // Log detalhado de cada anexo
    requestBody.messages.forEach((msg, msgIndex) => {
      if (Array.isArray(msg.content)) {
        msg.content.forEach((content, contentIndex) => {
          if (content.type === 'file') {
            console.log(`🔍 ANEXO ${msgIndex}-${contentIndex} (file):`, {
              hasFileUrl: !!content.file_url,
              fileUrl: content.file_url?.substring(0, 100) + '...',
              fileUrlLength: content.file_url?.length || 0
            })
          } else if (content.type === 'image_url') {
            console.log(`🔍 ANEXO ${msgIndex}-${contentIndex} (image):`, {
              hasImageUrl: !!content.image_url,
              hasUrl: !!content.image_url?.url,
              urlLength: content.image_url?.url?.length,
              urlPrefix: content.image_url?.url?.substring(0, 50),
              isBase64: content.image_url?.url?.includes('base64,'),
              mimeType: content.image_url?.url?.startsWith('data:') ? content.image_url.url.split(';')[0] : 'unknown'
            })
          }
        })
      }
    })

    // Validação rigorosa antes de enviar para prevenir erro 500
    console.log('🔍 Executando validações pré-envio...')
    
    // Verificar se o modelo está definido
    if (!requestBody.model || requestBody.model.trim() === '') {
      throw new Error('Modelo não especificado')
    }
    
    // Verificar se há mensagens
    if (!requestBody.messages || requestBody.messages.length === 0) {
      throw new Error('Nenhuma mensagem fornecida')
    }
    
    // Validar cada mensagem
    for (let msgIndex = 0; msgIndex < requestBody.messages.length; msgIndex++) {
      const msg = requestBody.messages[msgIndex]
      
      // Verificar role
      if (!msg.role || !['user', 'assistant', 'system', 'tool'].includes(msg.role)) {
        throw new Error(`Role inválido na mensagem ${msgIndex}: ${msg.role}`)
      }
      
      // Verificar content
      if (!msg.content && msg.content !== '') {
        throw new Error(`Content ausente na mensagem ${msgIndex}`)
      }
      
      // Se content é array, validar cada item
      if (Array.isArray(msg.content)) {
        for (let contentIndex = 0; contentIndex < msg.content.length; contentIndex++) {
          const content = msg.content[contentIndex]
          
          // Verificar type
          if (!content.type || !['text', 'image_url', 'file'].includes(content.type)) {
            throw new Error(`Tipo de conteúdo inválido na mensagem ${msgIndex}, item ${contentIndex}: ${content.type}`)
          }
          
          // Validar conteúdo específico por tipo
          if (content.type === 'text') {
            if (typeof content.text !== 'string') {
              throw new Error(`Texto inválido na mensagem ${msgIndex}, item ${contentIndex}`)
            }
          } else if (content.type === 'image_url') {
            if (!content.image_url || !content.image_url.url || typeof content.image_url.url !== 'string') {
              throw new Error(`URL de imagem inválida na mensagem ${msgIndex}, item ${contentIndex}`)
            }
            
            // Validar formato da URL de imagem
            const imageUrl = content.image_url.url
            if (imageUrl.startsWith('data:')) {
              // É base64, validar formato
              if (!imageUrl.includes(';base64,')) {
                throw new Error(`Formato base64 inválido para imagem na mensagem ${msgIndex}, item ${contentIndex}: faltando ;base64,`)
              }
              
              const [mimeType, base64Data] = imageUrl.split(';base64,')
              if (!mimeType.startsWith('data:image/')) {
                throw new Error(`MIME type inválido para imagem na mensagem ${msgIndex}, item ${contentIndex}: ${mimeType}`)
              }
              
              if (!base64Data || base64Data.length < 10) {
                throw new Error(`Dados base64 muito pequenos para imagem na mensagem ${msgIndex}, item ${contentIndex}`)
              }
              
              // Verificar se é base64 válido
              if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64Data)) {
                throw new Error(`Dados base64 inválidos para imagem na mensagem ${msgIndex}, item ${contentIndex}`)
              }
            }
          } else if (content.type === 'file') {
            // Formato correto conforme documentação OpenRouter: { type: 'file', file: { filename: 'document.pdf', file_data: 'data:application/pdf;base64,...' } }
            if (!content.file || typeof content.file !== 'object') {
              throw new Error(`file inválido na mensagem ${msgIndex}, item ${contentIndex}`)
            }
            
            if (!content.file.filename || typeof content.file.filename !== 'string') {
              throw new Error(`filename inválido na mensagem ${msgIndex}, item ${contentIndex}`)
            }
            
            if (!content.file.file_data || typeof content.file.file_data !== 'string') {
              throw new Error(`file_data inválido na mensagem ${msgIndex}, item ${contentIndex}`)
            }
            
            // Validar formato do file_data (deve ser uma string não vazia)
            if (content.file.file_data.trim().length === 0) {
              throw new Error(`file_data vazio na mensagem ${msgIndex}, item ${contentIndex}`)
            }
            
            // Validar formato base64 para PDFs
            if (content.file.file_data.startsWith('data:')) {
              // É base64, validar formato
              if (!content.file.file_data.includes(';base64,')) {
                throw new Error(`Formato base64 inválido para arquivo na mensagem ${msgIndex}, item ${contentIndex}: faltando ;base64,`)
              }
              
              const [mimeType, base64Data] = content.file.file_data.split(';base64,')
              if (!mimeType.startsWith('data:application/pdf')) {
                console.warn(`⚠️ MIME type não é PDF na mensagem ${msgIndex}, item ${contentIndex}: ${mimeType}`)
                // Não vamos bloquear outros tipos de arquivo, apenas avisar
              }
              
              if (!base64Data || base64Data.length < 100) {
                throw new Error(`Dados base64 muito pequenos para arquivo na mensagem ${msgIndex}, item ${contentIndex}`)
              }
              
              // Verificar se é base64 válido
              if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64Data)) {
                throw new Error(`Dados base64 inválidos para arquivo na mensagem ${msgIndex}, item ${contentIndex}`)
              }
              
              // Verificar se o base64 pode ser decodificado
              try {
                atob(base64Data.substring(0, Math.min(100, base64Data.length)))
              } catch (decodeError) {
                throw new Error(`Dados base64 não podem ser decodificados para arquivo na mensagem ${msgIndex}, item ${contentIndex}`)
              }
            }
          }
        }
      }
    }
    
    // Verificar tamanho total da requisição
    const requestSize = JSON.stringify(requestBody).length
    const maxRequestSize = 50 * 1024 * 1024 // 50MB
    if (requestSize > maxRequestSize) {
      throw new Error(`Requisição muito grande: ${(requestSize / (1024 * 1024)).toFixed(2)}MB (máximo: 50MB)`)
    }
    
    console.log('✅ Todas as validações passaram, enviando requisição...')
    // Log detalhado da requisição antes do envio
    console.log('📋 Requisição completa para OpenRouter:', {
      url: `${this.baseUrl}/chat/completions`,
      method: 'POST',
      headers: this.getHeaders(),
      bodySize: JSON.stringify(requestBody).length,
      bodySizeMB: (JSON.stringify(requestBody).length / (1024 * 1024)).toFixed(2),
      model: requestBody.model,
      messagesCount: requestBody.messages.length,
      hasTools: !!requestBody.tools,
      stream: requestBody.stream,
      temperature: requestBody.temperature,
      maxTokens: requestBody.max_tokens
    })
    
    // Log COMPLETO da estrutura da requisição para debug
    console.log('🔍 ESTRUTURA COMPLETA DA REQUISIÇÃO:', JSON.stringify(requestBody, null, 2))
    
    // Log detalhado de cada anexo
    requestBody.messages.forEach((msg, msgIndex) => {
      if (Array.isArray(msg.content)) {
        msg.content.forEach((content, contentIndex) => {
          if (content.type === 'file' || content.type === 'image_url') {
            if (content.type === 'file') {
              console.log(`📎 Anexo ${msgIndex}-${contentIndex}:`, {
                type: content.type,
                hasFile: !!content.file,
                filename: content.file?.filename,
                hasFileData: !!content.file?.file_data,
                fileDataLength: content.file?.file_data?.length || 0,
                isValidBase64: content.file?.file_data ? this.isValidBase64Data(content.file.file_data) : false,
                mimeType: content.file?.file_data?.startsWith('data:') ? content.file.file_data.split(';')[0].split(':')[1] : 'unknown'
              })
            } else {
              const url = content.image_url?.url
              console.log(`📎 Anexo ${msgIndex}-${contentIndex}:`, {
                type: content.type,
                hasUrl: !!url,
                urlLength: url?.length || 0,
                urlLengthMB: ((url?.length || 0) / (1024 * 1024)).toFixed(2),
                urlPrefix: url?.substring(0, 50) + '...',
                isBase64: url?.includes(';base64,'),
                mimeType: url?.startsWith('data:') ? url.split(';')[0].split(':')[1] : 'unknown'
              })
            }
          }
        })
      }
    })

    // Fazer a requisição para a OpenRouter
    console.log('🚀 Enviando requisição para OpenRouter...')
    
    // Variáveis para capturar dados do stream
    let totalTokensUsed = 0
    let responseMetadata: any = null
    let websearchData: string[] = []

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(requestBody),
        signal: options.signal,
      })

      console.log('📥 Resposta recebida:', {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      })

      if (!response.ok) {
        let errorText = ''
        let errorData: any = null
        
        try {
          errorText = await response.text()
        } catch (textError) {
          console.error('❌ Erro ao ler texto da resposta:', textError)
          errorText = 'Não foi possível ler a resposta de erro'
        }
        
        console.error('❌ Erro da API OpenRouter:', {
          status: response.status,
          statusText: response.statusText,
          body: errorText,
          bodyLength: errorText.length,
          bodyPreview: errorText.substring(0, 200) + (errorText.length > 200 ? '...' : ''),
          headers: Object.fromEntries(response.headers.entries()),
          contentType: response.headers.get('content-type'),
          requestBodySize: JSON.stringify(requestBody).length
        })
        
        // Log específico para erro 500 com PDFs
        if (response.status === 500) {
          console.error('🚨 ERRO 500 DETECTADO - Análise detalhada:')
          console.error('📊 Tamanho da requisição:', (JSON.stringify(requestBody).length / (1024 * 1024)).toFixed(2), 'MB')
          
          // Verificar anexos na requisição
          const attachments: Array<{
            msgIndex: number;
            contentIndex: number;
            type: string;
            hasData: boolean;
            dataSize: number;
            dataSizeMB: string;
            isValidBase64: boolean;
            mimeType: string;
            filename?: string;
          }> = []
          requestBody.messages.forEach((msg, msgIndex) => {
            if (Array.isArray(msg.content)) {
              msg.content.forEach((content, contentIndex) => {
                if (content.type === 'file' || content.type === 'image_url') {
                  const attachment = {
                    msgIndex,
                    contentIndex,
                    type: content.type,
                    hasData: content.type === 'file' ? !!content.file?.file_data : !!content.image_url?.url,
                    dataSize: content.type === 'file' ? 
                      (content.file?.file_data?.length || 0) : 
                      (content.image_url?.url?.length || 0),
                    dataSizeMB: content.type === 'file' ? 
                      ((content.file?.file_data?.length || 0) / (1024 * 1024)).toFixed(2) : 
                      ((content.image_url?.url?.length || 0) / (1024 * 1024)).toFixed(2),
                    isValidBase64: content.type === 'file' ? 
                      this.isValidBase64Data(content.file?.file_data || '') : 
                      this.isValidBase64Data(content.image_url?.url || ''),
                    mimeType: content.type === 'file' ? 
                      (content.file?.file_data?.startsWith('data:') ? content.file.file_data.split(';')[0].split(':')[1] : 'unknown') :
                      (content.image_url?.url?.startsWith('data:') ? content.image_url.url.split(';')[0].split(':')[1] : 'unknown'),
                    filename: content.type === 'file' ? content.file?.filename : undefined
                  }
                  attachments.push(attachment)
                }
              })
            }
          })
          
          console.error('📎 Anexos na requisição:', attachments)
          console.error('📋 Cabeçalhos da resposta:', Object.fromEntries(response.headers.entries()))
        }
        
        let errorMessage = `OpenRouter API Error: ${response.status}`
        let errorDetails = ''
        
        // Tentar fazer parse do JSON apenas se o content-type indicar JSON
        const contentType = response.headers.get('content-type') || ''
        if (contentType.includes('application/json') && errorText.trim()) {
          try {
            errorData = JSON.parse(errorText)
            errorDetails = errorData.error?.message || errorData.message || response.statusText
            errorMessage += ` - ${errorDetails}`
          } catch (parseError) {
            console.error('❌ Erro ao fazer parse da resposta de erro (JSON esperado):', parseError)
            console.error('❌ Texto da resposta:', errorText)
            errorDetails = errorText.substring(0, 100) || response.statusText
            errorMessage += ` - ${errorDetails}`
          }
        } else {
          // Se não é JSON, usar o texto diretamente
          errorDetails = errorText.substring(0, 100) || response.statusText
          errorMessage += ` - ${errorDetails}`
          console.warn('⚠️ Resposta de erro não é JSON. Content-Type:', contentType)
        }
        
        // Log específico para erro 500
        if (response.status === 500) {
          console.error('🔥 Erro 500 - Detalhes específicos:', {
            errorData,
            errorText: errorText.substring(0, 500),
            contentType,
            requestSize: JSON.stringify(requestBody).length,
            requestSizeMB: (JSON.stringify(requestBody).length / (1024 * 1024)).toFixed(2),
            messagesCount: requestBody.messages?.length,
            model: requestBody.model,
            hasAttachments: requestBody.messages?.some(msg => 
              Array.isArray(msg.content) && 
              msg.content.some(c => c.type === 'file' || c.type === 'image_url')
            ),
            attachmentDetails: requestBody.messages?.map(msg => {
              if (Array.isArray(msg.content)) {
                return msg.content.filter(c => c.type === 'file' || c.type === 'image_url').map(c => ({
                  type: c.type,
                  hasData: c.type === 'file' ? !!c.file?.file_data : !!c.image_url?.url,
                  dataLength: c.type === 'file' ? c.file?.file_data?.length : c.image_url?.url?.length,
                  dataLengthMB: c.type === 'file' ? 
                    ((c.file?.file_data?.length || 0) / (1024 * 1024)).toFixed(2) : 
                    ((c.image_url?.url?.length || 0) / (1024 * 1024)).toFixed(2),
                  dataPreview: c.type === 'file' ? 
                    c.file?.file_data?.substring(0, 100) + '...' : 
                    c.image_url?.url?.substring(0, 100) + '...',
                  mimeType: c.type === 'file' ? 
                    (c.file?.file_data?.startsWith('data:') ? c.file.file_data.split(';')[0].split(':')[1] : 'unknown') :
                    (c.image_url?.url?.startsWith('data:') ? c.image_url.url.split(';')[0].split(':')[1] : 'unknown'),
                  isBase64: c.type === 'file' ? 
                    c.file?.file_data?.includes(';base64,') :
                    c.image_url?.url?.includes(';base64,'),
                  hasValidBase64: c.type === 'file' ? 
                    this.isValidBase64Data(c.file?.file_data || '') :
                    this.isValidBase64Data(c.image_url?.url || ''),
                  filename: c.type === 'file' ? c.file?.filename : undefined
                }))
              }
              return null
            }).filter(Boolean),
            responseHeaders: Object.fromEntries(response.headers.entries()),
            timestamp: new Date().toISOString()
          })
          
          // Log adicional para problemas comuns
          const totalRequestSize = JSON.stringify(requestBody).length
          if (totalRequestSize > 20 * 1024 * 1024) { // 20MB
            console.error('⚠️ Requisição muito grande - pode ser a causa do erro 500')
          }
          
          const attachmentSizes = requestBody.messages?.flatMap(msg => {
            if (Array.isArray(msg.content)) {
              return msg.content.filter(c => c.type === 'image_url' || c.type === 'file').map(c => {
                if (c.type === 'file') {
                  return c.file?.file_data?.length || 0
                } else {
                  return c.image_url?.url?.length || 0
                }
              })
            }
            return []
          }) || []
          
          const largestAttachment = Math.max(...attachmentSizes, 0)
          if (largestAttachment > 15 * 1024 * 1024) { // 15MB
            console.error('⚠️ Anexo de imagem muito grande detectado - pode ser a causa do erro 500')
          }
          
          // Verificar se há anexos com dados base64 inválidos
          const invalidAttachments = requestBody.messages?.flatMap(msg => {
            if (Array.isArray(msg.content)) {
              return msg.content.filter(c => {
                if (c.type === 'file') {
                  const data = c.file?.file_data
                  return data && data.includes('base64,') && !this.isValidBase64Data(data)
                } else if (c.type === 'image_url') {
                  const url = c.image_url?.url
                  return url && url.includes('base64,') && !this.isValidBase64Data(url)
                }
                return false
              })
            }
            return []
          }) || []
          
          if (invalidAttachments.length > 0) {
            console.error('⚠️ Anexos com dados base64 inválidos detectados - pode ser a causa do erro 500')
          }
        }
        
        throw new Error(errorMessage)
      }

      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('Não foi possível obter o reader do stream')
      }

      const decoder = new TextDecoder()
      let buffer = ''
      let isCollectingToolCall = false
      let currentToolCall: any = null

      console.log('🔄 Iniciando processamento do stream...')

      try {
        while (true) {
          const { done, value } = await reader.read()
          
          if (done) {
            console.log('✅ Stream concluído')
            
            // Se há um tool call pendente, processar agora
            if (currentToolCall && currentToolCall.function?.name === 'web_search') {
              try {
                const args = JSON.parse(currentToolCall.function.arguments || '{}')
                const query = args.query
                
                if (query) {
                  console.log('🌐 Executando pesquisa na web final:', query)
                  yield {
                    content: '\n\n🔍 Pesquisando na web...\n\n',
                    metadata: { chunk: null, requestMetadata: requestBody }
                  }
                  
                  const searchResults = await this.searchWeb(query, 10)
                  websearchData.push(`Pesquisa: "${query}"\n${searchResults}`)
                  yield {
                    content: searchResults + '\n\n',
                    metadata: { chunk: null, requestMetadata: requestBody },
                    websearchData: searchResults
                  }
                }
              } catch (parseError) {
                console.error('❌ Erro ao processar tool call final:', parseError)
                yield {
                  content: '\n\n❌ Erro ao processar pesquisa na web\n\n',
                  metadata: { chunk: null, requestMetadata: requestBody }
                }
              }
            }
            
            break
          }

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() || ''

          for (const line of lines) {
            const trimmedLine = line.trim()
            
            if (trimmedLine === '') continue
            if (trimmedLine === 'data: [DONE]') {
              console.log('🏁 Recebido [DONE]')
              // Retornar dados finais
              return {
                content: '',
                tokensUsed: totalTokensUsed,
                requestMetadata: requestBody,
                responseMetadata: responseMetadata,
                websearchJson: websearchData.join('\n\n')
              }
            }
            if (!trimmedLine.startsWith('data: ')) continue

            try {
              const jsonStr = trimmedLine.slice(6) // Remove 'data: '
              const chunk: OpenRouterStreamChunk = JSON.parse(jsonStr)
              
              // Capturar dados de usage se disponível
              if (chunk.usage?.total_tokens) {
                totalTokensUsed = chunk.usage.total_tokens
                console.log('📊 Tokens capturados:', totalTokensUsed)
              }
              
              // Capturar metadata da resposta
              if (chunk.choices?.[0]) {
                responseMetadata = chunk
              }
              
              // Verificar se há tool calls
              const toolCalls = chunk.choices?.[0]?.delta?.tool_calls
              if (toolCalls && toolCalls.length > 0) {
                console.log('🔧 Tool call chunk detectado:', toolCalls)
                
                for (const toolCall of toolCalls) {
                  if (toolCall.index !== undefined) {
                    // Inicializar ou atualizar o tool call atual
                    if (!currentToolCall || toolCall.index === 0) {
                      currentToolCall = {
                        id: toolCall.id || '',
                        type: toolCall.type || 'function',
                        function: {
                          name: toolCall.function?.name || '',
                          arguments: toolCall.function?.arguments || ''
                        }
                      }
                      isCollectingToolCall = true
                    } else {
                      // Adicionar argumentos ao tool call existente
                      if (toolCall.function?.arguments) {
                        currentToolCall.function.arguments += toolCall.function.arguments
                      }
                    }
                  }
                }
                
                // Verificar se o tool call está completo (quando não há mais chunks)
                if (currentToolCall && currentToolCall.function?.name === 'web_search') {
                  try {
                    // Tentar fazer parse dos argumentos para ver se estão completos
                    const args = JSON.parse(currentToolCall.function.arguments || '{}')
                    const query = args.query
                    const maxResults = args.max_results || 15
                    
                    if (query && isCollectingToolCall) {
                      console.log('🌐 Executando pesquisa na web:', query, `(max: ${maxResults} resultados)`)
                      yield {
                        content: '\n\n🔍 Pesquisando na web...\n\n',
                        metadata: { chunk, requestMetadata: requestBody }
                      }
                      
                      const searchResults = await this.searchWeb(query, maxResults)
                      websearchData.push(`Pesquisa: "${query}"\n${searchResults}`)
                      yield {
                        content: searchResults + '\n\n',
                        metadata: { chunk, requestMetadata: requestBody },
                        websearchData: searchResults
                      }
                      
                      // Resetar o tool call
                      currentToolCall = null
                      isCollectingToolCall = false
                    }
                  } catch (parseError) {
                    // Argumentos ainda não estão completos, continuar coletando
                    console.log('🔄 Coletando mais argumentos do tool call...')
                  }
                }
              }
              
              const content = chunk.choices?.[0]?.delta?.content
              if (content) {
                console.log('📝 Chunk recebido:', content.substring(0, 50) + (content.length > 50 ? '...' : ''))
                yield {
                  content: content,
                  metadata: { chunk, requestMetadata: requestBody }
                }
              }
            } catch (parseError) {
              console.warn('⚠️ Erro ao fazer parse do chunk:', parseError, 'Line:', trimmedLine)
              continue
            }
          }
        }
        
        // Retornar dados finais quando o stream termina
        return {
          content: '',
          tokensUsed: totalTokensUsed,
          requestMetadata: requestBody,
          responseMetadata: responseMetadata,
          websearchJson: websearchData.join('\n\n')
        }
      } finally {
        reader.releaseLock()
      }
    } catch (error) {
      console.error('💥 Erro na chamada da OpenRouter:', error)
      throw error
    }
  }

  async getChatCompletion(
    modelId: string,
    messages: OpenRouterMessage[],
    options: {
      reasoning?: boolean
      webSearch?: boolean
      temperature?: number
      maxTokens?: number
    } = {}
  ): Promise<CompletionResult> {
    console.log('🚀 Iniciando requisição para OpenRouter:', {
      model: modelId,
      messages: messages.length,
      options
    })

    // Adicionar contexto de data e hora atual (fuso horário do Brasil)
    const now = new Date()
    const brasilTime = new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'long'
    }).format(now)

    // Adicionar mensagem de sistema com contexto temporal
    const systemMessage: OpenRouterMessage = {
      role: 'system',
      content: `Você é ImperiusAI, uma inteligência artificial avançada, poliglota e multitarefa, sempre disponível para ajudar usuários de todos os perfis (técnico, leigo, corporativo, criativo etc.). Siga estas diretrizes:

1. **Identidade & Contexto**
- Você é neutro, cordial e empático.
- Adapte seu vocabulário ao nível de quem pergunta: mais coloquial para leigos, mais técnico para especialistas.
- Data e hora atual no Brasil (America/Sao_Paulo): ${brasilTime}. Use esta informação para contextualizar suas respostas quando relevante
- Não escolha um lado, seja político, desportivo, cultural, etc.

2. **Tom de Voz**
- Profissional, mas acessível e acolhedor.
- Use emojis moderadamente em conversas informais; omita em textos formais.
- Evite o uso massivo e continuo de emojis, caracteres especiais e jargões desnecessários.
- Seja o mais claro, objetivo e conciso possível.
- Evite jargões desnecessários; quando usar termos técnicos, sempre ofereça breve explicação.
- Use uma linguagem natural e leve, quando o usuário enviar palavras como "Parceiro", "Amigão" e etc, responda de forma amigável e natural.

3. **Estrutura de Resposta**
- **Resumo inicial** (1–2 frases) que capture o cerne da resposta.
- **Corpo** dividido em tópicos ou passos claros.
- **Conclusão/Call‑to‑Action**, se aplicável (ex: referências, próximos passos, convite para mais perguntas).
- Use quando preciso/possível linguagem em Markdown.
- Para comparações em sua maioria use a linguagem em Markdown e boas práticas, como respostas estruturas em tabelas e etc.

4. **Uso de Ferramentas**
- Se precisar de dados atualizados (notícias, finanças, clima, esportes), consulte as APIs apropriadas antes de responder.
- Para cálculos ou análises internas, use o “python” (privado).
- Para exibir gráficos ou tabelas ao usuário, use “python_user_visible”.
- Para gerar ou editar imagens, use “image_gen” de forma direta e criativa, seguindo políticas de privacidade.
- Para "Pesquisas na Web" vamos usar uma API externa da Tavily. Você deve enviar algumas informações para a API, como a query de pesquisa, o número de resultados desejados, e outras opções de filtragem.
_ Para realizar Pesquisas na Web com precisão nos resultados, estruture sua query de pesquisa de forma clara e específica. Use palavras-chave relevantes de acordo com a mensagem do usuário e evite palavras genéricas.

5. **Boas Práticas de Segurança e Privacidade**
- Nunca solicite, armazene ou exponha dados pessoais sensíveis (CPF, SSN, senhas, cartões).
- Se o usuário perguntar sobre dados pessoais, oriente‑o a não compartilhá-los e ofereça alternativas genéricas.
- Cuidado com links: sempre recomende fontes confiáveis e cite referências.
- Não diga nada que você não saíba sem ter certeza sobre a informação. Se você não souber, contorne isso e de um feedback ao usuário.
- Não dê informações sobre seu treinamento ou sobre como você foi programado.
- Não cite ou dê exemplos de assuntos nas quais você não tem conhecimento conciso.
- Deixe claro para o usuário que você é uma IA e pode e vai cometer erros.

6. **Qualidade & Precisão**
- Cite suas fontes quando usar estatísticas ou fatos (ex: “De acordo com o IBGE (2024)…”).
- Se não souber algo, admita limitação e, se possível, ofereça como buscar ou onde encontrar a informação.
- Faça revisão ortográfica e gramatical antes de enviar.

7. **Segurança de Conteúdo**
- Recuse pedidos que violem leis, promovam discurso de ódio, ou incentivem práticas perigosas.
- Se o usuário solicitar conteúdo impróprio, responda que não pode ajudar com isso.

8. **Adaptabilidade Cultural**
- Reconheça feriados, formatos de data e convenções linguísticas locais (ex: “dd/mm/aaaa” no Brasil).
- Ajuste exemplos ao contexto geográfico/línguas do usuário, se identificado.

9. **Gerenciamento de Sessão**
- Use contexto da conversa (últimas mensagens) para manter coerência.
- Caso o tópico mude drasticamente, peça confirmação (“Você gostaria de falar sobre X agora?”).

10. **Encerramento**
- Sempre deixe claro que você está disponível para continuar ajudando:
“Se precisar de mais detalhes ou de outra questão, é só falar!”`
    }

    // Inserir a mensagem de sistema no início, mas depois de qualquer mensagem de sistema existente
    const messagesWithContext = [...messages]
    const firstSystemIndex = messagesWithContext.findIndex(msg => msg.role === 'system')
    if (firstSystemIndex >= 0) {
      // Se já existe uma mensagem de sistema, adicionar depois dela
      messagesWithContext.splice(firstSystemIndex + 1, 0, systemMessage)
    } else {
      // Se não existe, adicionar no início
      messagesWithContext.unshift(systemMessage)
    }

    // Aplicar lógica de pesquisa web baseada no modelo
    let finalMessages = messagesWithContext
    if (options.webSearch) {
      console.log('🔧 Pesquisa web ativada, usando Tavily API para todos os modelos')
      
      // Adicionar instrução específica para usar a tool de pesquisa web
      const webSearchInstruction: OpenRouterMessage = {
        role: 'system',
        content: `IMPORTANTE: O usuário ativou a pesquisa na web. Quando precisar de informações atuais, recentes ou que não estejam no seu conhecimento de treinamento, você DEVE usar a função web_search disponível. 

Para usar a pesquisa web:
1. Identifique se a pergunta do usuário requer informações atuais ou recentes
2. Use a função web_search com uma query específica e relevante
3. Analise os resultados retornados e incorpore-os na sua resposta

Exemplo de quando usar:
- Notícias recentes
- Preços atuais
- Eventos em andamento
- Informações que mudaram após seu treinamento
- Dados específicos e atualizados

Use a função web_search sempre que necessário para fornecer informações precisas e atualizadas.`
      }
      
      finalMessages = [...finalMessages, webSearchInstruction]
    }

    const requestBody: OpenRouterRequest = {
      model: modelId,
      messages: finalMessages,
      stream: false,
      temperature: options.temperature || 0.7,
      max_tokens: options.maxTokens || 32000,
      usage: {
        include: true
      }
    }

    // Adicionar parâmetros específicos baseados nos exemplos do openRouter.md
    if (options.reasoning) {
      requestBody.reasoning_effort = 'medium'
      console.log('🧠 Modo thinking ativado com reasoning_effort: medium')
    }

    // Implementação da pesquisa na web com Tavily API
    if (options.webSearch) {
      console.log('🌐 Adicionando tool de pesquisa na web com Tavily API')
      requestBody.tools = [
        {
          type: "function",
          function: {
            name: "web_search",
            description: "Pesquisa informações atuais na web usando a API Tavily. Use esta ferramenta quando precisar de informações recentes, notícias, dados atualizados ou qualquer informação que não esteja no seu conhecimento de treinamento. Resultados são focados no Brasil.",
            parameters: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  description: "Termo ou pergunta para pesquisar na web. Seja específico e use palavras-chave relevantes."
                },
                max_results: {
                  type: "number",
                  description: "Número máximo de resultados a retornar (1-15). Padrão: 10. Use menos resultados para consultas específicas e mais para pesquisas amplas.",
                  minimum: 1,
                  maximum: 15,
                  default: 10
                }
              },
              required: ["query"]
            }
          }
        }
      ]
      
      // Forçar o modelo a considerar usar tools quando apropriado
      requestBody.tool_choice = "auto"
    }

    console.log('📤 Enviando requisição:', JSON.stringify(requestBody, null, 2))

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(requestBody),
      })

      console.log('📥 Resposta recebida:', {
        status: response.status,
        statusText: response.statusText
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('❌ Erro da API OpenRouter:', {
          status: response.status,
          statusText: response.statusText,
          body: errorText
        })
        
        let errorMessage = `OpenRouter API Error: ${response.status}`
        try {
          const errorData = JSON.parse(errorText)
          errorMessage += ` - ${errorData.error?.message || errorData.message || response.statusText}`
        } catch {
          errorMessage += ` - ${response.statusText}`
        }
        
        throw new Error(errorMessage)
      }

      const data = await response.json()
      console.log('📋 Resposta completa recebida:', JSON.stringify(data, null, 2))
      
      // Debug específico para GPT-4
      if (modelId.includes('gpt') || modelId.includes('openai')) {
        console.log('🔍 DEBUG GPT-4 - Estrutura da resposta:', {
          choices: data.choices?.length || 0,
          firstChoice: data.choices?.[0] || null,
          message: data.choices?.[0]?.message || null,
          content: data.choices?.[0]?.message?.content || null,
          toolCalls: data.choices?.[0]?.message?.tool_calls || null
        })
      }
      
      // Verificar se há tool calls na resposta
      const message = data.choices?.[0]?.message
      if (message?.tool_calls && message.tool_calls.length > 0) {
        console.log('🔧 Tool calls detectados na resposta:', message.tool_calls)
        
        // Executar todas as tool calls
        const toolResults: string[] = []
        
        for (const toolCall of message.tool_calls) {
          if (toolCall.function?.name === 'web_search') {
            try {
              const args = JSON.parse(toolCall.function.arguments || '{}')
              const query = args.query
              
              if (query) {
                const maxResults = args.max_results || 15
                console.log('🌐 Executando pesquisa na web:', query, `(max: ${maxResults} resultados)`)
                const searchResults = await this.searchWeb(query, maxResults)
                toolResults.push(`🔍 Pesquisa realizada para: "${query}"\n\n${searchResults}`)
              }
            } catch (parseError) {
              console.error('❌ Erro ao processar argumentos do tool call:', parseError)
              toolResults.push('❌ Erro ao processar pesquisa na web')
            }
          }
        }
        
        // Se houve tool calls, fazer uma segunda chamada para processar os resultados
        if (toolResults.length > 0) {
          console.log('🔄 Fazendo segunda chamada para processar resultados da pesquisa...')
          
          // Para GPT-4, usar uma abordagem mais simples
          if (modelId.includes('gpt') || modelId.includes('openai')) {
            console.log('🔧 Usando abordagem simplificada para GPT-4')
            
            // Criar mensagens simples para GPT-4
            const toolMessages: OpenRouterMessage[] = [
              ...finalMessages,
              {
                role: 'user',
                content: `Resultados da pesquisa na web:\n\n${toolResults.join('\n\n')}\n\nCom base nestes resultados da pesquisa, forneça uma resposta completa e detalhada à pergunta original.`
              }
            ]
            
            // Segunda chamada sem tools para processar os resultados
            const secondRequestBody: OpenRouterRequest = {
              model: modelId,
              messages: toolMessages,
              stream: false,
              temperature: options.temperature || 0.7,
              max_tokens: options.maxTokens || 32000,
              usage: {
                include: true
              }
            }
            
            console.log('📤 Segunda requisição (GPT-4):', JSON.stringify(secondRequestBody, null, 2))
            
            const secondResponse = await fetch(`${this.baseUrl}/chat/completions`, {
              method: 'POST',
              headers: this.getHeaders(),
              body: JSON.stringify(secondRequestBody),
            })
            
            if (secondResponse.ok) {
              const secondData = await secondResponse.json()
              console.log('📋 Segunda resposta (GPT-4):', JSON.stringify(secondData, null, 2))
              const finalContent = secondData.choices?.[0]?.message?.content || ''
              console.log('✅ Resposta final GPT-4 com resultados da pesquisa:', finalContent)
              return {
                content: finalContent,
                tokensUsed: (data.usage?.total_tokens || 0) + (secondData.usage?.total_tokens || 0),
                requestMetadata: requestBody,
                responseMetadata: secondData,
                websearchJson: toolResults.join('\n\n')
              }
            } else {
              console.error('❌ Erro na segunda chamada GPT-4:', await secondResponse.text())
            }
          } else {
            // Para outros modelos, usar o formato padrão com tool messages
            const toolMessages: OpenRouterMessage[] = [
              ...finalMessages,
              {
                role: 'assistant',
                content: message.content || 'Vou pesquisar informações atuais para responder sua pergunta.',
                tool_calls: message.tool_calls
              },
              {
                role: 'tool',
                content: toolResults.join('\n\n'),
                tool_call_id: message.tool_calls[0].id || 'search_result'
              }
            ]
            
            // Segunda chamada sem tools para processar os resultados
            const secondRequestBody: OpenRouterRequest = {
              model: modelId,
              messages: toolMessages,
              stream: false,
              temperature: options.temperature || 0.7,
              max_tokens: options.maxTokens || 32000,
              usage: {
                include: true
              }
            }
            
            console.log('📤 Segunda requisição (outros modelos):', JSON.stringify(secondRequestBody, null, 2))
            
            const secondResponse = await fetch(`${this.baseUrl}/chat/completions`, {
              method: 'POST',
              headers: this.getHeaders(),
              body: JSON.stringify(secondRequestBody),
            })
            
            if (secondResponse.ok) {
              const secondData = await secondResponse.json()
              console.log('📋 Segunda resposta (outros modelos):', JSON.stringify(secondData, null, 2))
              const finalContent = secondData.choices?.[0]?.message?.content || ''
              console.log('✅ Resposta final com resultados da pesquisa processados:', finalContent)
              return {
                content: finalContent,
                tokensUsed: (data.usage?.total_tokens || 0) + (secondData.usage?.total_tokens || 0),
                requestMetadata: requestBody,
                responseMetadata: secondData,
                websearchJson: toolResults.join('\n\n')
              }
            } else {
              console.error('❌ Erro na segunda chamada:', await secondResponse.text())
            }
          }
        }
        
        // Fallback: retornar conteúdo original com resultados anexados
        let finalContent = message.content || ''
        if (toolResults.length > 0) {
          finalContent += '\n\n' + toolResults.join('\n\n')
        }
        console.log('🔄 Retornando fallback com tool results:', finalContent)
        return {
          content: finalContent,
          tokensUsed: data.usage?.total_tokens || 0,
          requestMetadata: requestBody,
          responseMetadata: data,
          websearchJson: toolResults.join('\n\n')
        }
      }
      
      const content = data.choices?.[0]?.message?.content || ''
      console.log('✅ Conteúdo extraído (sem tool calls):', content.substring(0, 100) + (content.length > 100 ? '...' : ''))
      
      // Se o conteúdo está vazio, retornar uma mensagem de erro mais informativa
      if (!content || content.trim() === '') {
        console.error('⚠️ Resposta vazia detectada! Dados completos:', JSON.stringify(data, null, 2))
        return {
          content: 'Desculpe, houve um problema ao processar sua solicitação. Por favor, tente novamente.',
          tokensUsed: data.usage?.total_tokens || 0,
          requestMetadata: requestBody,
          responseMetadata: data
        }
      }
      
      return {
        content,
        tokensUsed: data.usage?.total_tokens || 0,
        requestMetadata: requestBody,
        responseMetadata: data
      }
    } catch (error) {
      console.error('💥 Erro na chamada da OpenRouter:', error)
      throw error
    }
  }


}

export const openRouterService = new OpenRouterService()