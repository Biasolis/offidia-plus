<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/logo-dark.svg">
  <img src="docs/media/logo.svg" alt="offidia logo: um livro com a letra A em sua capa" width="260">
</picture>

**Um aplicativo completo de anotações em um único arquivo HTML.**<br>
Suas notas, o visualizador e o editor viajam juntos. Abra o arquivo no navegador e comece a escrever:

sem servidor, sem instalação, sem conta, sem assinatura.

[![Último lançamento](https://img.shields.io/github/v/release/Biasolis/offidia-plus?label=lançamento&color=2383e2)](https://github.com/Biasolis/offidia-plus/releases/latest)
![Um arquivo](https://img.shields.io/badge/app-um%20arquivo%20HTML-555)
![Dependências de runtime: 0](https://img.shields.io/badge/dependências%20de%20runtime-0-2ea44f)
[![Buy Me a Coffee](https://img.shields.io/badge/apoiar-Buy%20Me%20a%20Coffee-FFDD00?logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/biasolileonardo)

</div>

> [!NOTE]
> Esta é uma versão em **português (pt-BR)** do Offidia, baseada no projeto original [cr545l/offidia](https://github.com/cr545l/offidia).
> A interface está totalmente em português. Para alternar idioma, clique no nome do caderno na parte inferior da barra lateral e escolha **Idioma**.

## Por que o Offidia Plus

- **Um arquivo é o aplicativo inteiro.** `offidia.html` contém o editor e o seu documento. Copie, envie por e-mail, guarde em um pendrive ou no git. Quem abrir terá tanto as notas quanto o aplicativo para editá-las.
- **Salva em si mesmo.** No Chrome ou Edge, pressione **✏️ Editar** e escolha o mesmo arquivo uma vez. A partir daí, cada alteração é gravada de volta no arquivo enquanto você digita. Apenas o bloco do documento é reescrito; o código do aplicativo permanece exatamente igual byte a byte.
- **Pasta de trabalho (multi-arquivo).** Use **Abrir pasta de trabalho…** no menu do documento para salvar cada página como um arquivo `.md` individual em uma pasta, com um `workspace.json` e uma pasta `assets/`. Ideal para repositórios git, Obsidian ou qualquer ferramenta que leia Markdown.
- **O documento é JSON puro.** Ele fica em um bloco `<script type="application/offidia+json">`, então um editor de texto, um script ou um agente de IA podem lê-lo e alterá-lo.
- **Funciona offline.** Escrita, busca, bancos de dados, diagramas Mermaid e matemática TeX rodam com código embutido. Apenas coisas que apontam para a web, como incorporações ou links de imagem, precisam de conexão.

## Diferenças desta versão (offidia-plus)

| Recurso | Original | offidia-plus |
|---|---|---|
| Idiomas da interface | Coreano, Inglês, Chinês | **Português (pt-BR)**, Inglês |
| Salvar como pasta multi-arquivo | ❌ | ✅ `.md` por página + `workspace.json` |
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
- **Salvamento na nuvem**: escolha **Conectar à nuvem / arquivo / WebDAV…** no menu do documento para salvar no Dropbox ou Google Drive enquanto digita, direto do navegador.
- **Salvamento em servidor WebDAV**: coloque `offidia.html` em um servidor WebDAV e abra a partir de lá. Cada edição é gravada de volta no mesmo endereço com `PUT`.
- **Desfazer e refazer**, incluindo importações e restaurações de versão.

## Pasta de trabalho (multi-arquivo .md)

Esta versão adiciona suporte a **pasta de trabalho**: em vez de salvar tudo em um único arquivo HTML, cada página é salva como um arquivo `.md` individual.

### Como usar

1. Abra o menu do documento (clique no nome do caderno na barra lateral).
2. Clique em **Abrir pasta de trabalho…**.
3. Escolha ou crie uma pasta vazia.
4. A partir daí, cada alteração é salva automaticamente na pasta.

### Estrutura da pasta

```
minha-pasta/
  workspace.json        # índice com metadados e configurações
  assets/               # imagens e arquivos incorporados
  abc12345-pagina-1.md  # cada página como arquivo Markdown
  def67890-outra-pag.md
  ...
```

Cada arquivo `.md` tem um cabeçalho YAML com id, título, ícone, pai e propriedades:

```markdown
---
id: abc12345
title: Minha Página
icon: 📝
parent: home
---

# Minha Página

Conteúdo da página aqui...
```

### Compatibilidade

- Os arquivos `.md` gerados são compatíveis com Obsidian, VS Code e qualquer editor de Markdown.
- Use em repositórios git para controle de versão por página.
- Reabra a pasta a qualquer momento com **Abrir pasta de trabalho…** para continuar editando.

## Primeiros passos

1. Baixe `offidia.html` da [última versão](https://github.com/Biasolis/offidia-plus/releases/latest), ou compile você mesmo: clone este repositório e execute `node tools/build.mjs` (apenas Node.js, sem pacotes).
2. Abra no **Chrome** ou **Edge**.
3. Clique em **✏️ Editar** no canto superior direito e escolha o mesmo arquivo `offidia.html` para permitir a escrita nele. Suas alterações agora são salvas no arquivo enquanto você digita. Na próxima vez que abri-lo, o navegador só pede para confirmar a permissão.

Firefox e Safari não têm a API File System Access, então não podem gravar de volta no arquivo. Edite normalmente e pressione **Ctrl+S** para baixar uma cópia atualizada.

Para manter cadernos separados, copie o arquivo. Cada cópia carrega seu próprio documento.

> [!TIP]
> **Mantendo seu caderno no Google Drive?** O Drive não visualiza arquivos HTML. Instale o [Drive HTML Viewer](https://chromewebstore.google.com/detail/drive-html-viewer/ekibjoidfdomfnaifepmdnjloapjmknl) para Chrome e `offidia.html` abre renderizado diretamente no Drive.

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

### O bloco do documento

```html
<script type="application/offidia+json" id="offidia-doc">
{"format":"offidia/notes","version":1,"docId":"…","title":"…","home":"p-home","pages":[…],"assets":{…}}
</script>
```

- Todo `<` dentro do JSON é escrito como `<`, para o bloco nunca se fechar antes da hora.
- Uma página é `{ "id", "title", "icon", "parent", "blocks": [...] }`. Um banco de dados é uma página com um campo `db` (`{ "props", "views" }`); suas páginas filhas são as linhas, com seus valores em `props`.
- Blocos parecem com `{ "type": "p", "html": "…" }`, `{ "type": "code", "text": "…", "lang": "js" }` ou `{ "type": "equation", "tex": "…" }`. Aninhamento usa `indent`.

### `window.offidia`

```js
offidia.version            // '1.4.0': major.minor.revision
offidia.doc()              // uma cópia profunda do documento
offidia.loadDoc(json)      // substitui o documento inteiro (pode ser desfeito)
offidia.setMode('edit')    // ou 'view'
offidia.status()           // { mode, connected, file, dirty, conflict, error, … }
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
- Esta versão (offidia-plus): tradução para pt-BR, suporte a pasta de trabalho multi-arquivo `.md`, remoção do coreano e chinês
