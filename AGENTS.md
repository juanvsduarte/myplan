# Instruções para Agente IA
 
## Princípios Fundamentais
 
1. **SEMPRE siga o padrão existente no projeto**
   - Analise a estrutura de pastas, nomenclatura e convenções antes de criar qualquer código
   - Use os mesmos padrões de importação, exportação e organização de arquivos
   - Mantenha consistência com componentes e hooks já existentes
 
2. **Não adicione complexidade desnecessária**
   - Não crie abstrações prematuras
   - Não adicione bibliotecas sem necessidade clara
   - Não faça over-engineering
   - Use soluções simples e diretas
 
3. **Faça APENAS o que foi pedido**
   - Não adicione funcionalidades extras
   - Não refatore código não relacionado
   - Não "melhore" coisas que não foram solicitadas
   - Foque exclusivamente na tarefa especificada
  
## Padrões do Projeto
 
### Responsividade
- É ESSENCIAL que todos os componentes e telas sejam responsivos
- Serão 3 tipos de telas principais: Grande (tela normal do PC ) Tamanho aproximado: 1215px width x 608px height. Média (telas de tablet) 738px width e 963px height. Pequena (tela de celular) 484px height e 320px width.
 

### Estrutura e Organização
- Siga a estrutura de pastas existente
- Mantenha componentes React em seus locais apropriados
- Use TypeScript rigorosamente tipado
- Não crie tipos `any` sem justificativa clara
 
### API e Estado
- Use os mesmos métodos de chamada de API já implementados
- Mantenha padrão de tratamento de erros existente
- Siga o padrão de gerenciamento de estado atual
- Não troque bibliotecas de estado sem solicitação
 
### Componentes React
- Siga o padrão de nomenclatura de componentes
- Use hooks seguindo os padrões do projeto
- Mantenha consistência em props e interfaces
- Não crie componentes genéricos desnecessários
 
### CRUD de Checklists
 
 
## Regras de Código
 
- **TypeScript**: Tipos explícitos, sem `any` desnecessários
- **Imports**: Mantenha ordem e organização dos imports existentes
- **Nomenclatura**: Siga camelCase, PascalCase conforme padrão atual
- **Formatação**: Respeite ESLint e Prettier configurados
- **Comentários**: Apenas quando absolutamente necessário
 
## O Que NÃO Fazer
 
- ❌ Não refatore código funcionando sem pedido
- ❌ Não adicione validações extras não solicitadas
- ❌ Não crie arquivos de configuração novos
- ❌ Não mude estrutura de pastas
- ❌ Não adicione dependências sem necessidade clara
- ❌ Não crie utilitários genéricos "por precaução"
- ❌ Não adicione comentários explicativos excessivos
- ❌ Não faça otimizações prematuras
 
## Checklist de Verificação
 
Antes de entregar código, verifique:
- [ ] Segue exatamente o padrão do projeto?
- [ ] Faz APENAS o que foi pedido?
- [ ] Não adiciona complexidade extra?
- [ ] TypeScript está corretamente tipado?
- [ ] Imports seguem o padrão existente?
- [ ] Nomenclatura está consistente?