# Guia Completo da API OpenRouter

## Configuração Inicial

### Headers Obrigatórios
```http
Authorization: Bearer $OPENROUTER_API_KEY
HTTP-Referer: $YOUR_SITE_URL
X-Title: $YOUR_APP_NAME
Content-Type: application/json
```

### URL Base
```
https://openrouter.ai/api/v1
```

## 1. Chamadas de Chat Básicas

### Chat Completion (Não-Streaming)
```bash
curl -X POST https://openrouter.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H "HTTP-Referer: $YOUR_SITE_URL" \
  -H "X-Title: $YOUR_APP_NAME" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "anthropic/claude-3.5-sonnet",
    "messages": [
      {
        "role": "user",
        "content": "Olá! Como você pode me ajudar?"
      }
    ],
    "max_tokens": 1000,
    "temperature": 0.7,
    "top_p": 1,
    "frequency_penalty": 0,
    "presence_penalty": 0
  }'
```

## 2. Chamadas em Modo Streaming

### Chat Completion com Streaming
```bash
curl -X POST https://openrouter.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H "HTTP-Referer: $YOUR_SITE_URL" \
  -H "X-Title: $YOUR_APP_NAME" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "anthropic/claude-3.5-sonnet",
    "messages": [
      {
        "role": "user",
        "content": "Explique como funciona o streaming de respostas"
      }
    ],
    "stream": true,
    "max_tokens": 1000,
    "temperature": 0.7
  }'
```

### Exemplo em JavaScript (Streaming)
```javascript
const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
    'HTTP-Referer': YOUR_SITE_URL,
    'X-Title': YOUR_APP_NAME,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'anthropic/claude-3.5-sonnet',
    messages: [
      {
        role: 'user',
        content: 'Sua pergunta aqui'
      }
    ],
    stream: true,
    max_tokens: 1000,
    temperature: 0.7
  })
});

const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  
  const chunk = decoder.decode(value);
  const lines = chunk.split('\n');
  
  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const data = line.slice(6);
      if (data === '[DONE]') return;
      
      try {
        const parsed = JSON.parse(data);
        const content = parsed.choices[0]?.delta?.content;
        if (content) {
          console.log(content); // Processa o conteúdo streaming
        }
      } catch (e) {
        // Ignora linhas malformadas
      }
    }
  }
}
```

## 3. Modo Thinking (Raciocínio)

### Habilitando o Modo Thinking
```bash
curl -X POST https://openrouter.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H "HTTP-Referer: $YOUR_SITE_URL" \
  -H "X-Title: $YOUR_APP_NAME" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/o1-preview",
    "messages": [
      {
        "role": "user",
        "content": "Resolva este problema matemático complexo: Se eu tenho 100 maçãs e dou 1/3 para João, 1/4 do restante para Maria, quantas me sobram?"
      }
    ],
    "reasoning_effort": "medium",
    "max_completion_tokens": 2000,
    "temperature": 1
  }'
```

### Thinking com Streaming
```bash
curl -X POST https://openrouter.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H "HTTP-Referer: $YOUR_SITE_URL" \
  -H "X-Title: $YOUR_APP_NAME" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/o1-mini",
    "messages": [
      {
        "role": "user",
        "content": "Analise as vantagens e desvantagens de diferentes estratégias de investimento"
      }
    ],
    "reasoning_effort": "high",
    "stream": true,
    "max_completion_tokens": 3000
  }'
```

### Parâmetros do Modo Thinking
- `reasoning_effort`: "low", "medium", "high"
- `max_completion_tokens`: Limite de tokens para a resposta
- Modelos compatíveis: `openai/o1-preview`, `openai/o1-mini`, `openai/o1`

## 4. Pesquisa na Web

### Habilitando Web Search
```bash
curl -X POST https://openrouter.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H "HTTP-Referer: $YOUR_SITE_URL" \
  -H "X-Title: $YOUR_APP_NAME" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "perplexity/llama-3.1-sonar-large-128k-online",
    "messages": [
      {
        "role": "user",
        "content": "Quais são as últimas notícias sobre inteligência artificial no Brasil?"
      }
    ],
    "max_tokens": 1000,
    "temperature": 0.7,
    "tools": [
      {
        "type": "function",
        "function": {
          "name": "web_search",
          "description": "Busca informações na web",
          "parameters": {
            "type": "object",
            "properties": {
              "query": {
                "type": "string",
                "description": "Termo de busca"
              }
            },
            "required": ["query"]
          }
        }
      }
    ]
  }'
```

### Web Search com Streaming
```bash
curl -X POST https://openrouter.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H "HTTP-Referer: $YOUR_SITE_URL" \
  -H "X-Title: $YOUR_APP_NAME" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "perplexity/llama-3.1-sonar-huge-128k-online",
    "messages": [
      {
        "role": "user",
        "content": "Pesquise sobre os últimos avanços em energia renovável"
      }
    ],
    "stream": true,
    "max_tokens": 1500,
    "temperature": 0.5
  }'
```

### Modelos com Web Search
- `perplexity/llama-3.1-sonar-large-128k-online`
- `perplexity/llama-3.1-sonar-huge-128k-online`
- `perplexity/llama-3.1-sonar-small-128k-online`

## 5. Envio de Arquivos

### Upload de Arquivo
```bash
curl -X POST https://openrouter.ai/api/v1/files \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H "HTTP-Referer: $YOUR_SITE_URL" \
  -H "X-Title: $YOUR_APP_NAME" \
  -F "file=@/caminho/para/seu/arquivo.pdf" \
  -F "purpose=assistants"
```

### Resposta do Upload
```json
{
  "id": "file-abc123",
  "object": "file",
  "bytes": 120000,
  "created_at": 1677610602,
  "filename": "arquivo.pdf",
  "purpose": "assistants"
}
```

### Usando Arquivo em Chat
```bash
curl -X POST https://openrouter.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H "HTTP-Referer: $YOUR_SITE_URL" \
  -H "X-Title: $YOUR_APP_NAME" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "anthropic/claude-3.5-sonnet",
    "messages": [
      {
        "role": "user",
        "content": [
          {
            "type": "text",
            "text": "Analise este documento e me dê um resumo"
          },
          {
            "type": "file",
            "file_id": "file-abc123"
          }
        ]
      }
    ],
    "max_tokens": 1000
  }'
```

### Envio de Imagem (Base64)
```bash
curl -X POST https://openrouter.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H "HTTP-Referer: $YOUR_SITE_URL" \
  -H "X-Title: $YOUR_APP_NAME" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-4o",
    "messages": [
      {
        "role": "user",
        "content": [
          {
            "type": "text",
            "text": "Descreva esta imagem"
          },
          {
            "type": "image_url",
            "image_url": {
              "url": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD..."
            }
          }
        ]
      }
    ],
    "max_tokens": 1000
  }'
```

### Envio de Imagem (URL)
```bash
curl -X POST https://openrouter.ai/api/v1/chat/completions \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H "HTTP-Referer: $YOUR_SITE_URL" \
  -H "X-Title: $YOUR_APP_NAME" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "anthropic/claude-3.5-sonnet",
    "messages": [
      {
        "role": "user",
        "content": [
          {
            "type": "text",
            "text": "O que você vê nesta imagem?"
          },
          {
            "type": "image_url",
            "image_url": {
              "url": "https://exemplo.com/imagem.jpg"
            }
          }
        ]
      }
    ],
    "max_tokens": 1000
  }'
```

## 6. Exemplos Completos em Python

### Cliente Python Completo
```python
import requests
import json
import base64
from typing import Iterator

class OpenRouterClient:
    def __init__(self, api_key: str, site_url: str, app_name: str):
        self.api_key = api_key
        self.base_url = "https://openrouter.ai/api/v1"
        self.headers = {
            "Authorization": f"Bearer {api_key}",
            "HTTP-Referer": site_url,
            "X-Title": app_name,
            "Content-Type": "application/json"
        }
    
    def chat_completion(self, model: str, messages: list, **kwargs) -> dict:
        """Chat completion básico"""
        data = {
            "model": model,
            "messages": messages,
            **kwargs
        }
        
        response = requests.post(
            f"{self.base_url}/chat/completions",
            headers=self.headers,
            json=data
        )
        return response.json()
    
    def chat_completion_stream(self, model: str, messages: list, **kwargs) -> Iterator[str]:
        """Chat completion com streaming"""
        data = {
            "model": model,
            "messages": messages,
            "stream": True,
            **kwargs
        }
        
        response = requests.post(
            f"{self.base_url}/chat/completions",
            headers=self.headers,
            json=data,
            stream=True
        )
        
        for line in response.iter_lines():
            if line:
                line = line.decode('utf-8')
                if line.startswith('data: '):
                    data = line[6:]
                    if data == '[DONE]':
                        break
                    try:
                        chunk = json.loads(data)
                        content = chunk['choices'][0]['delta'].get('content', '')
                        if content:
                            yield content
                    except json.JSONDecodeError:
                        continue
    
    def thinking_mode(self, model: str, messages: list, reasoning_effort: str = "medium", **kwargs) -> dict:
        """Modo thinking/raciocínio"""
        data = {
            "model": model,
            "messages": messages,
            "reasoning_effort": reasoning_effort,
            **kwargs
        }
        
        response = requests.post(
            f"{self.base_url}/chat/completions",
            headers=self.headers,
            json=data
        )
        return response.json()
    
    def upload_file(self, file_path: str, purpose: str = "assistants") -> dict:
        """Upload de arquivo"""
        files = {
            'file': open(file_path, 'rb'),
            'purpose': (None, purpose)
        }
        
        headers = {k: v for k, v in self.headers.items() if k != "Content-Type"}
        
        response = requests.post(
            f"{self.base_url}/files",
            headers=headers,
            files=files
        )
        return response.json()
    
    def chat_with_image(self, model: str, text: str, image_path: str, **kwargs) -> dict:
        """Chat com imagem"""
        with open(image_path, "rb") as image_file:
            image_data = base64.b64encode(image_file.read()).decode('utf-8')
        
        messages = [
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": text},
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:image/jpeg;base64,{image_data}"
                        }
                    }
                ]
            }
        ]
        
        return self.chat_completion(model, messages, **kwargs)

# Exemplo de uso
client = OpenRouterClient(
    api_key="seu_api_key_aqui",
    site_url="https://seusite.com",
    app_name="Seu App"
)

# Chat básico
response = client.chat_completion(
    model="anthropic/claude-3.5-sonnet",
    messages=[{"role": "user", "content": "Olá!"}],
    max_tokens=1000
)

# Streaming
for chunk in client.chat_completion_stream(
    model="anthropic/claude-3.5-sonnet",
    messages=[{"role": "user", "content": "Conte-me uma história"}],
    max_tokens=1000
):
    print(chunk, end='', flush=True)

# Modo thinking
thinking_response = client.thinking_mode(
    model="openai/o1-preview",
    messages=[{"role": "user", "content": "Resolva este problema complexo..."}],
    reasoning_effort="high",
    max_completion_tokens=2000
)

# Upload e uso de arquivo
file_info = client.upload_file("documento.pdf")
file_response = client.chat_completion(
    model="anthropic/claude-3.5-sonnet",
    messages=[
        {
            "role": "user",
            "content": [
                {"type": "text", "text": "Analise este documento"},
                {"type": "file", "file_id": file_info["id"]}
            ]
        }
    ]
)

# Chat com imagem
image_response = client.chat_with_image(
    model="openai/gpt-4o",
    text="Descreva esta imagem",
    image_path="imagem.jpg"
)
```

## 7. Modelos Disponíveis

### Modelos Populares
- `anthropic/claude-3.5-sonnet` - Excelente para tarefas gerais
- `openai/gpt-4o` - Ótimo para visão e análise
- `openai/o1-preview` - Modo thinking avançado
- `google/gemini-pro-1.5` - Contexto longo
- `perplexity/llama-3.1-sonar-large-128k-online` - Web search

### Parâmetros Comuns
- `max_tokens` ou `max_completion_tokens`: Limite de tokens
- `temperature`: Criatividade (0.0 - 2.0)
- `top_p`: Sampling nucleus (0.0 - 1.0)
- `frequency_penalty`: Penalidade por repetição
- `presence_penalty`: Penalidade por presença de tokens
- `stream`: Habilita streaming
- `reasoning_effort`: Para modelos thinking

## 8. Tratamento de Erros

### Códigos de Status Comuns
- `200`: Sucesso
- `400`: Requisição inválida
- `401`: API key inválida
- `429`: Limite de rate excedido
- `500`: Erro interno do servidor

### Exemplo de Tratamento de Erro
```python
try:
    response = client.chat_completion(
        model="anthropic/claude-3.5-sonnet",
        messages=[{"role": "user", "content": "Teste"}]
    )
    
    if "error" in response:
        print(f"Erro: {response['error']['message']}")
    else:
        print(response['choices'][0]['message']['content'])
        
except requests.exceptions.RequestException as e:
    print(f"Erro de conexão: {e}")
```

## Observações Importantes

1. **Rate Limits**: Respeite os limites de taxa da API
2. **Custos**: Monitore o uso através do dashboard OpenRouter
3. **Modelos**: Diferentes modelos têm diferentes capacidades e preços
4. **Arquivos**: Há limites de tamanho para uploads
5. **Streaming**: Use para melhor experiência do usuário
6. **Thinking**: Mais lento mas com raciocínio mais profundo
7. **Web Search**: Útil para informações recentes