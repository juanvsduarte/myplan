const fs = require('fs');
const path = require('path');

const TRANSLATIONS_DIR = './src/locales/translations';
const OUTPUT_FILE = './src/locales/enums/keys.ts';

/**
 * Extrai todas as chaves de um objeto de tradução de forma recursiva
 */
function extractKeys(obj, prefix = '') {
  const keys = [];

  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      const currentPath = prefix ? `${prefix}.${key}` : key;

      if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
        // Se é um objeto, recursivamente extrai as chaves
        keys.push(...extractKeys(obj[key], currentPath));
      } else {
        // Se é um valor primitivo, adiciona a chave
        keys.push(currentPath);
      }
    }
  }

  return keys;
}

/**
 * Parse manual mais robusto para objetos TypeScript
 */
function parseTypeScriptFileManual(content) {
  try {
    // Remove comentários
    content = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

    // Remove declarações TypeScript
    content = content.replace(/\s*as\s+const\s*;?\s*$/gm, '');
    content = content.replace(/export\s+default\s+\w+\s*;?\s*$/gm, '');

    // Extrai o objeto
    const objectMatch = content.match(/=\s*(\{[\s\S]*\})\s*;?\s*$/);
    if (!objectMatch) {
      throw new Error('Não foi possível encontrar o objeto de tradução');
    }

    let objectString = objectMatch[1];

    // Parse manual linha por linha
    const lines = objectString.split('\n');
    const result = {};
    const stack = [result];
    const keyStack = [];

    for (let line of lines) {
      line = line.trim();

      // Ignora linhas vazias e chaves
      if (!line || line === '{' || line === '}' || line === '},') continue;

      // Detecta abertura de objeto
      if (line.includes(': {')) {
        const key = line.match(/^([a-zA-Z_$][a-zA-Z0-9_$]*)\s*:\s*\{/);
        if (key) {
          const currentObj = stack[stack.length - 1];
          currentObj[key[1]] = {};
          stack.push(currentObj[key[1]]);
          keyStack.push(key[1]);
        }
        continue;
      }

      // Detecta fechamento de objeto
      if (line === '},' || line === '}') {
        stack.pop();
        keyStack.pop();
        continue;
      }

      // Detecta propriedade simples
      const propMatch = line.match(/^([a-zA-Z_$][a-zA-Z0-9_$]*)\s*:\s*'([^']*)'[,]?$/);
      if (propMatch) {
        const currentObj = stack[stack.length - 1];
        currentObj[propMatch[1]] = propMatch[2];
      }
    }

    return result;
  } catch (error) {
    throw new Error(`Erro no parse manual: ${error.message}`);
  }
}

/**
 * Parse do conteúdo TypeScript para extrair o objeto de tradução
 */
function parseTypeScriptFile(content) {
  try {
    // Primeiro tenta o método JSON
    content = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    content = content.replace(/\s*as\s+const\s*;?\s*$/gm, '');
    content = content.replace(/export\s+default\s+\w+\s*;?\s*$/gm, '');

    const objectMatch = content.match(/=\s*(\{[\s\S]*\})\s*;?\s*$/);
    if (!objectMatch) {
      throw new Error('Não foi possível encontrar o objeto de tradução');
    }

    let objectString = objectMatch[1];

    // Adiciona aspas nas chaves
    objectString = objectString.replace(/([{,]\s*)([a-zA-Z_$][a-zA-Z0-9_$]*)\s*:/g, '$1"$2":');
    objectString = objectString.replace(/'/g, '"');
    objectString = objectString.replace(/,(\s*[}\]])/g, '$1');

    return JSON.parse(objectString);
  } catch (error) {
    // Se falhar, usa o parse manual
    console.warn('⚠️  Usando parse manual...');
    return parseTypeScriptFileManual(content);
  }
}

/**
 * Lê um arquivo de tradução e extrai suas chaves
 */
function getKeysFromFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const translationObject = parseTypeScriptFile(content);
    return extractKeys(translationObject);
  } catch (error) {
    console.error(`Erro ao processar arquivo ${filePath}:`, error.message);
    return [];
  }
}

/**
 * Gera o arquivo de tipos das chaves de tradução
 */
function generateKeysFile() {
  try {
    console.log('🔄 Gerando arquivo de chaves de tradução...');

    // Verifica se o diretório existe
    if (!fs.existsSync(TRANSLATIONS_DIR)) {
      console.warn('⚠️  Diretório de traduções não encontrado!');
      return;
    }

    // Lê todos os arquivos .ts da pasta translations
    const translationFiles = fs
      .readdirSync(TRANSLATIONS_DIR)
      .filter((file) => file.endsWith('.ts') && !file.endsWith('.d.ts'))
      .map((file) => path.join(TRANSLATIONS_DIR, file));

    if (translationFiles.length === 0) {
      console.warn('⚠️  Nenhum arquivo de tradução encontrado!');
      return;
    }

    // Coleta todas as chaves de todos os arquivos
    const allKeys = new Set();

    translationFiles.forEach((filePath) => {
      const absolutePath = path.resolve(filePath);
      const keys = getKeysFromFile(absolutePath);
      console.log(`📄 Processando ${path.basename(filePath)}: ${keys.length} chaves encontradas`);
      keys.forEach((key) => allKeys.add(key));
    });

    // Converte para array e ordena
    const sortedKeys = Array.from(allKeys).sort();

    // Gera o conteúdo do arquivo
    const fileContent = `// Arquivo gerado automaticamente - NÃO EDITE MANUALMENTE
// Para regenerar, execute: npm run generate:keys

export type TranslationKeys = ${
      sortedKeys.length > 0
        ? sortedKeys.map((key) => `\n  | "${key}"`).join('') + ';\n'
        : 'never;\n'
    }
`;

    // Garante que o diretório existe
    const outputDir = path.dirname(OUTPUT_FILE);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Escreve o arquivo
    fs.writeFileSync(OUTPUT_FILE, fileContent, 'utf8');

    console.log(`✅ Arquivo de chaves gerado com sucesso!`);
    console.log(`📁 Localização: ${OUTPUT_FILE}`);
    console.log(`🔑 Total de chaves: ${sortedKeys.length}`);

    if (sortedKeys.length > 0) {
      console.log(`📝 Algumas chaves geradas:`);
      sortedKeys.slice(0, 8).forEach((key) => console.log(`   - "${key}"`));
      if (sortedKeys.length > 8) {
        console.log(`   ... e mais ${sortedKeys.length - 8} chaves`);
      }
    }
  } catch (error) {
    console.error('❌ Erro ao gerar arquivo de chaves:', error.message);
  }
}

/**
 * Observa recursivamente mudanças em um diretório
 */
function watchDirectory(dir, callback) {
  const watchers = [];

  function watchRecursive(currentDir) {
    if (!fs.existsSync(currentDir)) return;

    try {
      const watcher = fs.watch(currentDir, { recursive: false }, (eventType, filename) => {
        if (filename) {
          const fullPath = path.join(currentDir, filename);
          callback(eventType, fullPath);
        }
      });

      watchers.push(watcher);

      // Assiste subdiretórios
      const items = fs.readdirSync(currentDir);
      items.forEach((item) => {
        const itemPath = path.join(currentDir, item);
        const stat = fs.statSync(itemPath);
        if (stat.isDirectory()) {
          watchRecursive(itemPath);
        }
      });
    } catch (error) {
      console.error(`Erro ao assistir diretório ${currentDir}:`, error.message);
    }
  }

  watchRecursive(dir);

  return {
    close: () => {
      watchers.forEach((watcher) => watcher.close());
    },
  };
}

/**
 * Inicia o modo watch
 */
function startWatchMode() {
  console.log('👀 Iniciando modo watch...');
  console.log(`📂 Monitorando: ${path.resolve(TRANSLATIONS_DIR)}`);

  // Gera inicialmente
  generateKeysFile();

  let debounceTimeout;

  const handleChange = (eventType, filePath) => {
    // Ignora arquivos .d.ts
    if (filePath.endsWith('.d.ts')) {
      return;
    }

    // Só processa arquivos .ts
    if (!filePath.endsWith('.ts')) {
      return;
    }

    console.log(`📝 Mudança detectada: ${path.relative('.', filePath)} (${eventType})`);

    // Debounce para evitar múltiplas execuções
    clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      generateKeysFile();
    }, 300);
  };

  const watcher = watchDirectory(TRANSLATIONS_DIR, handleChange);

  console.log('🚀 Watch mode ativo. Aguardando mudanças...');
  console.log('💡 Pressione Ctrl+C para parar');

  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n🛑 Parando watch mode...');
    watcher.close();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    watcher.close();
    process.exit(0);
  });
}

// Verifica argumentos da linha de comando
const args = process.argv.slice(2);
const isWatchMode = args.includes('--watch') || args.includes('-w');

if (isWatchMode) {
  startWatchMode();
} else {
  generateKeysFile();
}
