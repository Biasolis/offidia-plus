<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/logo-dark.svg">
  <img src="docs/media/logo.svg" alt="offidia logo: um livro com a letra A em sua capa" width="260">
</picture>

**Um aplicativo completo de anotações que guarda tudo em cofres: pastas no seu computador.**<br>
O `offidia.html` é só o aplicativo. Suas notas ficam em arquivos `.json` e `.md` dentro de cofres que você escolhe, e você pode ter vários.

Sem servidor, sem instalação, sem conta, sem assinatura.

## Por que o Offidia Plus

- **Cofres, como no Obsidian, mas vários.** Na primeira abertura o app pede para criar (ou abrir) um **cofre**: uma pasta onde ficam todas as suas notas. Você pode registrar quantos cofres quiser e trocar entre eles pelo menu do documento.
- **Arquivos abertos, sem formato fechado.** Cada página é um `pages/<id>.json` (fonte da verdade, sem perdas), com uma cópia legível em `markdown/*.md` e anexos em `assets/`. Funciona com git, sincronizadores de pasta e qualquer editor.
- **O aplicativo não guarda dados.** O `offidia.html` contém apenas o editor; atualizar o app é baixar o novo arquivo, sem tocar nos cofres.
- **Dados em JSON puro.** Páginas e metadados são JSON legível, então um editor de texto, um script ou um agente de IA podem lê-los e alterá-los.
- **Funciona offline.** Escrita, busca, bancos de dados, diagramas Mermaid e matemática TeX rodam com código embutido. Apenas coisas que apontam para a web, como incorporações ou links de imagem, precisam de conexão.

## Diferenças desta versão (offidia-plus)

| Recurso | Original | offidia-plus |
|---|---|---|
| Idiomas da interface | Coreano, Inglês, Chinês | **Português (pt-BR)**, Inglês |
| Armazenamento | Dentro do próprio HTML | **Cofres** (pastas): `.json` por página + espelho `.md`, vários cofres |
| Atualizações | Repositório do autor original | Seu repositório (`Biasolis/offidia-plus`) |
| Nuvem / WebDAV | Dropbox, Drive, WebDAV | Removido: tudo local e sob seu controle |
| Idioma padrão | Coreano | Inglês / Português |

## Tour de funcionalidades

### Escreva em blocos

Digite `/` para o menu de blocos, ou use Markdown no início de uma linha: `#`, `-`, `1.`, `[]`, `>`, `>>` (alternável), ` ``` ` e `---`. Dentro de uma linha, `**negrito**`, `*itálico*`, `~~tachado~~`, `` `código` `` e `$$math$$` viram formatação enquanto você digita. Selecione o texto para a barra de formatação: negrito, itálico, sublinhado, tachado, código, destaque, link, comentário, matemática e cores.

A barra superior mostra **● Salvo · offidia.html**: a edição já foi gravada no arquivo.

### Bancos de dados com múltiplas visualizações

Um banco de dados é um conjunto de páginas com propriedades. Exiba as mesmas linhas como **tabela, quadro, lista, galeria, calendário, linha do tempo** (dia a ano), **gráfico** (barra, linha, rosca), **formulário** ou **feed**.

- Propriedades: texto, número, seleção, multi-seleção, status, data e intervalos de data, caixa de seleção, URL, e-mail, telefone, arquivos, horário de criação e edição, ID automático, **fórmula**, **relação**, **rollup** e **botão**.
- Filtros com grupos e/ou, ordenações em vários níveis, agrupamento, colunas fixas e quebradas, e totais, médias e contagens por coluna.
- Sub-itens, dependências na linha do tempo, modelos de linha, automações, visualizações vinculadas em outras páginas, e importação, exportação e mesclagem de CSV.

### Cada linha é uma página

Arraste um cartão para mudar seu status. Abra uma linha em uma visualização lateral, uma janela centralizada ou como página completa, edite suas propriedades lá e escreva notas no corpo.

### Código, diagramas e matemática

Código com destaque de sintaxe, fluxogramas Mermaid e diagramas de sequência, equações TeX (bloco e inline), tabelas simples, layouts de múltiplas colunas, alternáveis e cabeçalhos alternáveis, chamadas, citações, botões, blocos sincronizados, sumário e breadcrumbs. Blocos de mídia cobrem imagens, vídeo, áudio, arquivos, PDFs, favoritos da web e incorporações (YouTube, Vimeo, Figma, Google Maps, CodePen).

### Encontre qualquer coisa

**Ctrl+P** busca títulos, texto, comentários e valores de banco de dados, e restringe os resultados por escopo, localização, tipo e data. Links de retorno, favoritos e páginas visitadas recentemente mantêm notas relacionadas a um clique de distância.

### Personalize

Capas (cores, gradientes, suas próprias imagens) com posição ajustável, emoji, ícones de linha (o conjunto Lucide completo, em qualquer cor de texto) ou ícones de imagem, fontes serif ou monoespaçadas, texto pequeno, largura completa, bloqueio de página, e temas claro ou escuro (**Ctrl+Shift+L**).

### Importe suas notas

Clique no botão **Importar** na parte inferior da barra lateral e escolha arquivos ou uma pasta inteira.

- **Notion**: um zip de exportação (Markdown & CSV ou HTML), ou **Do Notion…**, que pula o zip. Cole o segredo de uma integração interna do Notion e o offidia lê as páginas direto da API do Notion.
- **Obsidian**: a pasta do vault (**Escolher pasta…**) ou seu zip. Wikilinks, chamadas, destaques, anexos incorporados e notas de pasta são importados, e Bases viram bancos de dados com suas visualizações e filtros.
- **Outro caderno offidia**: **Do offidia…** lista as páginas de outro `offidia.html` para você escolher quais trazer.
- **Uma pasta** de notas vira uma página, com suas subpastas como sub-páginas.
- Markdown e texto simples, HTML, CSV/TSV (como novo banco de dados), Word (`.docx`) e Evernote (`.enex`).

### Exporte

**Exportar** escreve uma página, uma página com suas sub-páginas, ou tudo como Markdown (bancos de dados como CSV), HTML ou PDF, comprimido quando há mais de um arquivo. **Baixar uma cópia** salva um novo `offidia.html` com suas notas atuais.

### Deixe a IA fazer a edição

Abra o chat de IA com o botão no canto inferior direito ou **Ctrl+J**, depois pergunte sobre a página ou dê uma tarefa. A IA trabalha com os mesmos blocos de construção que você: lê páginas, escreve e reorganiza blocos, cria e move páginas, adiciona linhas e muda propriedades e visualizações em bancos de dados, e deixa comentários. Antes de cada mudança, mostra o que será adicionado ou substituído e aguarda **Permitir**, **Permitir tudo neste chat** ou **Negar**.

O chat usa sua própria chave de API OpenAI ou OpenRouter (menu do documento › **Provedor de IA**). A chave e o histórico do chat ficam no seu navegador e nunca são gravados no arquivo.

### E mais

- **Comentários** em uma seleção, um bloco ou a página inteira, com respostas e resolução.
- **Histórico de versões**: instantâneos são mantidos enquanto você edita; compare uma versão antiga com a atual e restaure-a.
- **Lixeira** para páginas excluídas e suas sub-páginas, limpas após 30 dias por padrão.
- **Modelos**: notas de reunião, lista de tarefas, diário, plano de projeto, lista de leitura e plano semanal, além das suas próprias páginas salvas como modelos.
- **Menções**: vincule páginas com `[[` ou `@`, insira datas com `@hoje` ou `@amanhã` e defina lembretes que aparecem na **Caixa de entrada** da barra lateral, adicione emoji com `:nome:`.
- **Desfazer e refazer**, incluindo importações e restaurações de versão.

## Cofres

Um **cofre** é uma pasta do seu computador. O app só grava dentro dela.

### Como usar

1. Abra o `offidia.html` no **Chrome** ou **Edge** (a API de acesso a pastas não existe no Firefox e no Safari).
2. Na tela inicial, clique em **Criar novo cofre**, escolha uma pasta, dê um nome e (opcionalmente) inclua a demonstração. Ou use **Abrir pasta como cofre** para uma pasta que já seja um cofre.
3. Escreva. Cada alteração é salva sozinha (Ctrl+S força o salvamento).
4. Para ter outro cofre ou trocar, abra o menu do documento (nome do caderno na barra lateral) → seção **Cofre**: **Novo cofre…**, **Abrir pasta como cofre…**, ou escolha um cofre registrado. O app reabre o último cofre ao iniciar.

O navegador guarda apenas uma lista dos cofres (nome e permissão da pasta). O conteúdo está só na pasta; remover um cofre da lista **não apaga arquivos**.

### Estrutura de um cofre

```
meu-cofre/
  .offidia/
    vault.json          # identidade do cofre, título, página inicial, ordem das páginas
    trash.json          # lixeira, modelos e histórico de versões (quando existem)
    templates.json
    history.json
  pages/
    <id>.json           # uma página completa (blocos, bancos de dados…): fonte da verdade
  markdown/
    <titulo>-<id>.md    # cópia legível de cada página (só gravação: o app não lê de volta)
  assets/
    index.json          # chave → arquivo e tipo
    <chave>.png|svg|…   # imagens e anexos
```

### Observações

- Edite fora do app? Ao voltar para a janela, o app recarrega as mudanças se não houver alterações pendentes. Edite os `.json`; os `.md` são apenas um espelho.
- Os `.md` funcionam bem no Obsidian e no VS Code. Use git na pasta do cofre para versionar.
- Atualizações do app: **⋯ → Verificar atualização** consulta os releases do GitHub e baixa o novo `offidia.html`.

## Primeiros passos

1. Baixe `offidia.html` da [última versão](https://github.com/Biasolis/offidia-plus/releases/latest), ou compile você mesmo: clone este repositório e execute `node tools/build.mjs` (apenas Node.js).
2. Abra no **Chrome** ou **Edge**.
3. Crie seu primeiro cofre na tela inicial (veja a seção Cofres).

## Atalhos de teclado

Pressione **Ctrl+Shift+/** no aplicativo para a lista completa. No Mac, use ⌘ em vez de Ctrl.

| Ação | Atalho |
| --- | --- |
| Buscar páginas | Ctrl+P |
| Voltar / avançar | Ctrl+[ / Ctrl+] |
| Ir para a página pai | Ctrl+Shift+U |
| Mostrar ou ocultar a barra lateral | Ctrl+\ |
| Tema claro / escuro | Ctrl+Shift+L |
| Salvar agora | Ctrl+S |
| Histórico de versões / salvar versão agora | Ctrl+Alt+H / Ctrl+Alt+S |
| Menu de blocos | `/` |
| Converter em texto, título 1–3, tarefa, marcador, numerado, alternável, código | Ctrl+Shift+0…8 |
| Recuar / desfazer recuo | Tab / Shift+Tab |
| Mover bloco para cima / baixo | Ctrl+Shift+↑ / ↓ |
| Duplicar bloco | Ctrl+D |
| Marcar tarefa, abrir ou fechar alternável | Ctrl+Enter |
| Comentar | Ctrl+Shift+M |
| Negrito, itálico, sublinhado, código, link | Ctrl+B, I, U, E, K |
| Tachado / destaque | Ctrl+Shift+S / Ctrl+Shift+H |
| Matemática inline | Ctrl+Shift+E |
| Desfazer / refazer | Ctrl+Z / Ctrl+Shift+Z |

## Para scripts e agentes de IA

### Formato dos arquivos

- `.offidia/vault.json`: `{"format":"offidia-vault","version":1,"id","name","createdAt","order":[ids das páginas],"doc":{"docId","title","home","icon","modified",…}}`.
- `pages/<id>.json`: uma página `{ "id", "title", "icon", "parent", "blocks": [...] }`. Um banco de dados é uma página com o campo `db` (`{ "props", "views" }`); suas linhas são outras páginas com `parent` igual ao id do banco.
- Blocos parecem com `{ "type": "p", "html": "…" }`, `{ "type": "code", "text": "…", "lang": "js" }` ou `{ "type": "equation", "tex": "…" }`.
- `assets/index.json` mapeia a chave usada nos blocos para o arquivo em `assets/`.

### `window.offidia`

```js
offidia.version            // '1.4.0': major.minor.revision
offidia.doc()              // uma cópia profunda do documento
offidia.loadDoc(json)      // substitui o documento inteiro (pode ser desfeito)
offidia.setMode('edit')    // ou 'view'
offidia.status()           // { mode, vault: { id, name, folder } | null, dirty, error, rev, savedRev }
offidia.vaults()           // Promise: cofres registrados [{ id, name, folder, openedAt }]
offidia.flush()            // grava alterações pendentes no arquivo agora
offidia.exportFiles({ format: 'md', scope: 'all' })   // [{ name, data }] sem baixar
offidia.importFiles(files) // importa objetos File, como o diálogo de Importar
```

## Desenvolvimento

`offidia.html` é uma saída de build e não é commitado. Edite os arquivos em `src/` e reconstrua.

```text
src/
  index.html    esqueleto da página com marcadores de build
  doc.json      documento inicial
  css/*.css     estilos, na ordem listada em css/order.txt
  js/*.js       scripts, na ordem listada em js/order.txt (unidos em um escopo, sem módulos)
tools/
  build.mjs     src/ → offidia.html
  split.mjs     offidia.html → src/ (para mudanças que chegam como um único arquivo)
  test.mjs      executa tests/*.test.js no Chromium headless
  icons.mjs     regenera os ícones Lucide empacotados
  i18n.mjs      verifica os dicionários de tradução para strings ausentes ou não utilizadas
```

```bash
node tools/build.mjs              # compila offidia.html a partir de src/
node tools/build.mjs --check      # sai com código 1 se offidia.html não corresponde a src/
node tools/build.mjs --keep-doc   # reconstrói o app mas mantém o documento em offidia.html
node tools/build.mjs --reset-doc  # reconstrói com o documento inicial de src/doc.json
```

O build usa apenas módulos embutidos do Node. Os testes precisam do `playwright-core`, instalado fora do repositório:

```bash
mkdir ~/offidia-pw && cd ~/offidia-pw && npm init -y && npm i playwright-core
npx playwright-core install chromium
NODE_PATH=~/offidia-pw/node_modules node tools/test.mjs   # execute na raiz do repositório
```

## Apoie o projeto

Se o offidia-plus foi útil para você, considere um café:

[![Buy Me a Coffee](https://www.buymeacoffee.com/assets/img/custom_images/yellow_img.png)](https://buymeacoffee.com/biasolileonardo)

## Créditos

- Projeto original: [cr545l/offidia](https://github.com/cr545l/offidia) — toda a base, arquitetura e funcionalidades
- Esta versão (offidia-plus): tradução para pt-BR, cofres múltiplos (pastas com `.json` e `.md`), atualização pelo seu próprio repositório, remoção de nuvem/WebDAV e do chinês
