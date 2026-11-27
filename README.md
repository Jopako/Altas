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
- **Gestão de Workspaces e Autenticação**: Organização de mapas em workspaces (públicos ou privados), com login unificado via OAuth (Google) e controle de permissões.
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

### Publicar com Tailscale (sem Docker)

O Tailscale roda no computador, fora do Docker. No ALTAS, o Vite recebe as
requisições na porta `5173` e encaminha `/api` e `/uploads` ao backend local na
porta `3000`. Assim, o navegador usa a URL HTTPS do Tailscale; o backend continua
acessando o MongoDB configurado em `server/.env` e os arquivos locais em
`server/uploads/images`. O banco e o sistema de arquivos não ficam expostos
diretamente à tailnet.

1. Inicie o backend em um terminal:
   ```bash
   cd server && npm run dev
   ```
2. Inicie o frontend, na raiz do projeto, em outro terminal:
   ```bash
   npm run dev
   ```
3. Com o Tailscale instalado e conectado à tailnet, publique o frontend:
   ```bash
   sudo tailscale serve --bg 5173
   tailscale serve status
   ```

Use a URL HTTPS exibida por `tailscale serve status`. Esse modo é privado: cada
dispositivo que acessar a apresentação precisa estar conectado à mesma tailnet.
Mantenha o computador ligado e os dois processos do ALTAS em execução durante a
apresentação. Para parar de publicar, execute `sudo tailscale serve reset`.

---

## Variáveis de Ambiente Essenciais (Backend - `server/.env`)

```env
PORT=3000
FRONTEND_URL=http://localhost:5173
JWT_SECRET=seu_jwt_secret
MONGO_URI=mongodb://localhost:27017/altas

# Acessibilidade (TTS)
TTS_PROVIDER=elevenlabs # ou google
ELEVENLABS_API_KEY=sua_chave
ELEVENLABS_VOICE_ID=pNInz6obpgDQGcFmaJgB
# GOOGLE_TTS_API_KEY=sua_chave (caso use o provider google)
```
