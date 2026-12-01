// Função da Vercel: repassa todas as requisições para a API NestJS compilada em dist/.
module.exports = require('../dist/vercel.js').default;
