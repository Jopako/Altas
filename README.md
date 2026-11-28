# Altas

> Plataforma interativa para criação, gerenciamento e visualização de mapas indoor e de campus, com suporte a rotas e acessibilidade integrada.

## Contexto do projeto

O ALTAS foi desenvolvido como projeto aplicado no IFC Campus Videira, em diálogo com o Atendimento Educacional Especializado (AEE) e a Orientação Pedagógica. O objetivo é facilitar a localização dos espaços do campus e oferecer informações de navegação por uma interface mais inclusiva.

- **Projeto**: ALTAS — Mapeamento institucional inclusivo e acessível.
- **Grupo**: João Paulo, Julia e Samuel.
- **APL parceiro**: Atendimento Educacional Especializado (AEE) e Orientação Pedagógica do Campus.

O resultado é um protótipo funcional. Houve conversa e levantamento de requisitos com o APL, mas ainda não foi realizada uma avaliação formal de usabilidade ou de impacto com o parceiro e seus usuários.

---

##  Principais Funcionalidades

- **Visualizador Interativo (`MapViewer`)**: Navegação fluida em mapas utilizando Leaflet, busca de locais, listagem e seleção de pontos de interesse (POIs).
- **Cálculo de Rotas Indoor**: Rotas entre locais, pontos e corredores, com suporte a conexões entre pavimentos por escadas ou elevadores.
- **Acessos a locais**: Salas e áreas podem ter um ou mais pontos de acesso marcados no editor; a rota usa esses acessos em vez de atravessar a sala pelo centro.
- **Corredores automáticos**: O eixo desenhado no mapa gera uma faixa/borda visual automaticamente. Eixos próximos podem ser conectados no grafo quando suas faixas se encontram; não é necessário desenhar um polígono de corredor para cada trecho.
- **QR Codes de locais**: O editor gera QR Codes para pontos de interesse. A leitura abre o local no visualizador e pode orientar a troca de pavimento em uma conexão vertical.
- **Editor de Mapas e POIs (`MapEditor` / `MapPoiEditor`)**: Ferramentas vetoriais para desenhar camadas, polígonos, blocos, pontos de interesse e gerenciar fotos/mídias associadas.
- **Gestão de Workspaces e Autenticação**: Organização de mapas em workspaces (públicos ou privados), com login via OAuth da Microsoft e controle de permissões.
- **Backend Modular**: API em Node.js/Express documentada com Swagger (`/api-docs`), persistência no MongoDB e upload local de mídias.

### Preparar um mapa para calcular rotas

1. Desenhe os eixos navegáveis dos corredores como linhas, seguindo o caminho livre.
2. Desenhe as salas e marque nelas ao menos um ponto de acesso. É possível marcar acessos alternativos.
3. Cadastre saídas e outros destinos como pontos e conecte escadas/elevadores entre pavimentos pelo campo `conectaPara`.
4. Confira o alinhamento entre os eixos, os acessos e a planta de fundo; para uma transição entre blocos, use uma conexão explicitamente modelada.

A faixa visual automática tem meia largura de 30 unidades do mapa; as conexões entre eixos são inferidas dentro da área de sobreposição, evitando unir linhas quase paralelas. Polígonos de corredor desenhados separadamente são apenas visuais e não participam do roteamento. O sistema não detecta paredes na imagem raster/CAD: a planta é uma referência, e as linhas, salas e acessos precisam ser modelados corretamente. A distância exibida usa atualmente um fator fixo de 0,1 m por unidade do mapa; confirme a escala antes de tratá-la como medida real.

---

## Recursos de Acessibilidade

O projeto reúne recursos destinados a apoiar diferentes formas de acesso à informação. A efetividade deve ser avaliada com usuários; a presença desses recursos, por si só, não certifica conformidade com W3C/WCAG.

1. **Audiodescrição via Text-to-Speech (TTS)**:
   - **Narração de POIs e Fotos**: Leitura de descrições dos pontos de interesse e legendas de fotos diretamente na interface e no modal expandido de detalhes.
   - **Provedores de Voz (ElevenLabs & Google TTS)**: Endpoint backend (`/api/tts`) flexível, com vozes naturais configuráveis via variáveis de ambiente.
   - **Otimização com Cache**: Armazenamento em memória das sínteses geradas no backend para respostas instantâneas e menor consumo de requisições.
   - **Controles de Áudio**: Ações intuitivas no frontend para ouvir ou interromper o áudio sob demanda (`playTextToSpeech` / `stopTextToSpeech`).

2. **Suporte a Libras com VLibras**:
   - Integração do widget oficial **VLibras** (`vlibras-plugin` e `vlibras-player-webjs`).
   - Permite a tradução instantânea de textos e informações do mapa para a Língua Brasileira de Sinais através de um avatar 3D acessível a qualquer momento.

3. **Usabilidade e dispositivos**:
   - Atalho para pular ao conteúdo principal, indicadores de foco e suporte a navegação por teclado.
   - Layout responsivo, alvos de interação maiores e respeito à preferência por movimento reduzido.
   - Informações de locais podem ser ouvidas por TTS; os controles de áudio são acionados pela pessoa usuária.

---

## Tecnologias Utilizadas

- **Frontend**: React 19, Vite, Tailwind CSS v4, Leaflet, React-Leaflet, Heroicons, VLibras Player.
- **Backend**: Node.js, Express, MongoDB (Mongoose/Driver nativo), Swagger UI, Axios.
- **Serviços de TTS**: ElevenLabs API / Google Cloud Text-to-Speech.

---

## Testes e verificações

Na raiz do projeto:

```bash
npm run lint
npm run build
node --test src/lib/graph/buildGraph.test.js src/lib/routeUtils.test.js src/lib/blockTransform.test.js
```

Os testes cobrem a construção do grafo de corredores, acessos a salas, conexões entre pavimentos, utilitários de rota e transformações de blocos. Eles verificam o comportamento do código, mas não substituem testes de navegação no campus com o APL e usuários.

---

## Como Executar

### 1. Pré-requisitos
- Node.js (versão 18+)
- Instância do MongoDB rodando localmente ou conexão remota (MongoDB Atlas)

### 2. Backend
```bash
cd server
npm install
# Crie e configure o arquivo .env com base nas variáveis do projeto
npm run dev
```
*Acesse a documentação Swagger em: `http://localhost:3000/api-docs`*

### 3. Frontend
```bash
# Na raiz do projeto
npm install
npm run dev
```
*Acesse o frontend em: `http://localhost:5173`*

### Apresentar com Tailscale (sem Docker)

O Tailscale roda no computador que hospeda o ALTAS. O Vite atende na porta `5173`
e encaminha `/api` e `/uploads` ao backend na porta `3000`; o backend continua
usando o MongoDB de `server/.env` e os arquivos em `server/uploads/images`.
O banco e a pasta de arquivos não são publicados diretamente.

1. Conecte o computador ao Tailscale (`tailscale up`). Ative MagicDNS e HTTPS
   Certificates no painel, se ainda não estiverem ativos.
2. Copie o nome DNS completo do computador em **Machines** no painel do
   Tailscale. Se o serviço já estiver publicado, `tailscale serve status` ou
   `tailscale funnel status` também mostra o endereço HTTPS. Use exatamente esse
   hostname, sem trocar ou omitir caracteres.
3. Configure as URLs para esse hostname:
   - Em `server/.env`, defina `FRONTEND_URL=https://<hostname-Tailscale>` e
     `MS_REDIRECT_URI=https://<hostname-Tailscale>/api/auth/microsoft/callback`.
   - No `.env` da raiz, defina
     `VITE_PUBLIC_FRONTEND_URL=https://<hostname-Tailscale>` para que os QR Codes
     apontem para a apresentação. Reinicie o Vite após alterar variáveis `VITE_`.
   - Cadastre a mesma callback `https://<hostname-Tailscale>/api/auth/microsoft/callback`
     em Azure → App Registration → Authentication → Web → Redirect URIs. Mantenha
     também a callback local já cadastrada, se o login local ainda for usado.
4. Inicie o backend em um terminal:
   ```bash
   cd server && npm run dev
   ```
5. Inicie o Vite, na raiz do projeto, passando a mesma origem para o proxy:
   ```bash
   FRONTEND_URL='https://<hostname-Tailscale>' npm run dev
   ```
6. Escolha como publicar:
   - **Privado, só para dispositivos da tailnet:**
     `sudo tailscale serve --bg 5173`; confira com `tailscale serve status`.
   - **Público, acessível por qualquer pessoa com o link:**
     `sudo tailscale funnel --bg 5173`; confira com `tailscale funnel status`.

O Funnel publica o servidor de desenvolvimento na internet; use-o apenas se o
acesso público for intencional e mantenha as rotas administrativas protegidas.
No modo privado, os dispositivos que acessarem precisam estar conectados à mesma
tailnet. Em ambos os casos, mantenha o computador, o backend e o Vite ligados.
Para desativar, use `sudo tailscale serve reset` ou `sudo tailscale funnel reset`,
conforme o modo ativo.

---

## Variáveis de ambiente

Mantenha os arquivos `.env` locais fora do Git. O backend lê `server/.env`; o
Vite lê as variáveis `VITE_` do `.env` na raiz. Não compartilhe nem registre
segredos (client secret, chave TTS, URI do MongoDB ou `JWT_SECRET`).

### Backend (`server/.env`)

```env
PORT=3000
FRONTEND_URL=http://localhost:5173
MONGO_URI=mongodb://localhost:27017
JWT_SECRET=gere-um-segredo-aleatorio-longo

# Login Microsoft OAuth — Application (client) ID e Client secret Value
MS_CLIENT_ID=seu-application-client-id
MS_CLIENT_SECRET=seu-client-secret-value
MS_REDIRECT_URI=http://localhost:3000/auth/microsoft/callback

# Permissões: acesso por e-mail específico e/ou domínio
AUTHORIZED_EMAILS=usuario1@ifc.edu.br,usuario2@estudantes.ifc.edu.br
ALLOWED_DOMAINS=@ifc.edu.br,@estudantes.ifc.edu.br
# Opcional: limita também ao(s) tenant(s) Microsoft informado(s)
# ALLOWED_TENANT_IDS=id-do-tenant
# Lista opcional de contas administrativas
# ADMIN_EMAILS=admin@ifc.edu.br

# TTS: use elevenlabs (padrão) ou google
TTS_PROVIDER=elevenlabs
ELEVENLABS_API_KEY=sua-chave-elevenlabs
# Opcional; se omitida, o backend usa a voz padrão do projeto
ELEVENLABS_VOICE_ID=id-da-voz
# Para Google TTS, troque TTS_PROVIDER para google e configure:
# GOOGLE_TTS_API_KEY=sua-chave-google
```

`AUTHORIZED_EMAILS` e `ALLOWED_DOMAINS` aceitam listas separadas por vírgula.
Quando `ALLOWED_TENANT_IDS` está definido, o tenant da conta também precisa
corresponder. Configure `MS_REDIRECT_URI` com a URL exata cadastrada na plataforma
**Web** da aplicação Microsoft. No Tailscale, substitua-a pela callback HTTPS
indicada na seção anterior; `FRONTEND_URL` também deve ser a origem HTTPS do
Tailscale durante a apresentação.

### Frontend / Vite (`.env` na raiz)

```env
# Opcional: base usada nos QR Codes; sem ela, usa a URL da página aberta
VITE_PUBLIC_FRONTEND_URL=http://localhost:5173
```

`VITE_PUBLIC_FRONTEND_URL` deve ser alterada para a URL HTTPS do Tailscale quando
os QR Codes precisarem abrir a apresentação. Reinicie o Vite após alterá-la.
`VITE_API_BASE` e `VITE_API_URL` são substituições opcionais para a origem da API;
deixe-as sem definir no uso comum para manter o proxy same-origin. O proxy usa
`http://localhost:3000` por padrão; para outro backend, defina `BACKEND_URL` no
ambiente do processo Vite. No Tailscale, inicie-o com
`FRONTEND_URL='https://<hostname-Tailscale>' npm run dev`, conforme as instruções
anteriores.
