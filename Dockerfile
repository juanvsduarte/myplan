# Estágio 1: Base Ubuntu com Node.js 18 instalado
FROM ubuntu:22.04 as base
 
# Evitar prompts do apt durante a construção da imagem
ARG DEBIAN_FRONTEND=noninteractive
 
# Atualizar pacotes e instalar curl e sudo (sudo é necessário para algumas instalações)
RUN apt-get update && apt-get install -y curl software-properties-common sudo && \
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash - && \
    apt-get install -y nodejs
 
# Instalar PM2 globalmente
RUN npm install -g pm2
 
# Estágio 2: Configuração do ambiente para servir a aplicação
FROM base as final
 
# Definir o diretório de trabalho
WORKDIR /var/www/html
 
# Copiar o conteúdo da pasta dist para o diretório de trabalho
# Aqui, você deve substituir `./dist` pelo caminho até a pasta dist no seu sistema de arquivos local
COPY ./dist .
 
# Expor a porta 8080
EXPOSE 8080
 
# Comando para iniciar a aplicação quando o container for executado
CMD ["pm2", "serve", "/var/www/html", "8080", "--no-daemon", "--spa"]
