const { invalido } = require('../utils/erros');

// validarRequisicao({ body, query, params }) com schemas Zod.
// Os dados validados substituem os originais (já convertidos/coagidos).
function validarRequisicao(schemas) {
  return (req, _res, next) => {
    for (const parte of ['params', 'query', 'body']) {
      if (!schemas[parte]) continue;
      const r = schemas[parte].safeParse(req[parte]);
      if (!r.success) {
        const detalhes = r.error.issues.map((i) => ({ campo: i.path.join('.'), mensagem: i.message }));
        return next(invalido('Dados inválidos.', detalhes));
      }
      req[parte === 'query' ? 'consulta' : parte] = r.data;
      if (parte !== 'query') req[parte] = r.data;
    }
    return next();
  };
}

module.exports = validarRequisicao;
