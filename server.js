const express = require("express");
const path = require("path");
const fs = require("fs");
const {
  CHAKRAS,
  inserirCliente,
  listarClientes,
  buscarClientePorId,
  atualizarCliente,
  excluirCliente,
  inserirTratamento,
  listarTratamentos,
  buscarTratamentoPorId,
  atualizarTratamento,
  excluirTratamentos,
  inserirRelatorio,
  listarRelatorios,
  listarRelatoriosDoCliente,
  buscarRelatorioPorId,
  buscarPorComandos,
  buscarPorEquiAura,
  atualizarRelatorio,
  excluirRelatorio,
} = require("./supabase");

const app = express();
app.use(express.json());

const pastasCandidatas = [
  path.join(__dirname, "frontend"),
  path.join(__dirname, "public"),
  path.join(__dirname, "..", "frontend"),
  path.join(__dirname, "frontend", "public"),
  path.join(process.cwd(), "frontend"),
];
const pastaInterface = pastasCandidatas.find((pasta) =>
  fs.existsSync(path.join(pasta, "index.html"))
);
if (pastaInterface) {
  app.use(express.static(pastaInterface));
}

app.get("/favicon.ico", (req, res) => res.status(204).end());

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

function erroHttp(status, mensagem) {
  const e = new Error(mensagem);
  e.status = status;
  return e;
}

function validarId(valor) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) {
    throw erroHttp(400, "O id deve ser um número inteiro positivo");
  }
  return id;
}

function obrigatorio(body, campos) {
  const faltando = campos.filter(
    (c) => body[c] === undefined || body[c] === null || body[c] === ""
  );
  if (faltando.length) {
    throw erroHttp(400, `Campos obrigatórios ausentes: ${faltando.join(", ")}`);
  }
}

app.get("/chakras", (req, res) => {
  res.json(CHAKRAS);
});

app.get("/api", (req, res) => {
  res.json({
    mensagem: "API de relatórios no ar",
    rotas: ["/clientes", "/tratamentos", "/relatorios", "/chakras"],
  });
});

app.get(
  "/clientes",
  asyncHandler(async (req, res) => {
    res.json(await listarClientes());
  })
);

app.get(
  "/clientes/:id",
  asyncHandler(async (req, res) => {
    const id = validarId(req.params.id);
    const cliente = await buscarClientePorId(id);
    if (!cliente) throw erroHttp(404, "Cliente não encontrado");
    res.json(cliente);
  })
);

app.get(
  "/clientes/:id/relatorios",
  asyncHandler(async (req, res) => {
    const id = validarId(req.params.id);
    res.json(await listarRelatoriosDoCliente(id));
  })
);

app.post(
  "/clientes",
  asyncHandler(async (req, res) => {
    obrigatorio(req.body, ["nome", "data_nascimento"]);
    const novo = await inserirCliente(req.body.nome, req.body.data_nascimento);
    res.status(201).json(novo);
  })
);

app.put(
  "/clientes/:id",
  asyncHandler(async (req, res) => {
    const id = validarId(req.params.id);
    const atualizado = await atualizarCliente(id, req.body);
    if (!atualizado.length) throw erroHttp(404, "Cliente não encontrado");
    res.json(atualizado[0]);
  })
);

app.delete(
  "/clientes/:id",
  asyncHandler(async (req, res) => {
    const id = validarId(req.params.id);
    const excluido = await excluirCliente(id);
    if (!excluido.length) throw erroHttp(404, "Cliente não encontrado");
    res.json({ mensagem: "Cliente excluído", cliente: excluido[0] });
  })
);

app.get(
  "/tratamentos",
  asyncHandler(async (req, res) => {
    res.json(await listarTratamentos());
  })
);

app.get(
  "/tratamentos/:id",
  asyncHandler(async (req, res) => {
    const id = validarId(req.params.id);
    const tratamento = await buscarTratamentoPorId(id);
    if (!tratamento) throw erroHttp(404, "Tratamento não encontrado");
    res.json(tratamento);
  })
);

app.post(
  "/tratamentos",
  asyncHandler(async (req, res) => {
    obrigatorio(req.body, ["nome"]);
    const novo = await inserirTratamento(req.body.nome);
    res.status(201).json(novo);
  })
);

app.put(
  "/tratamentos/:id",
  asyncHandler(async (req, res) => {
    const id = validarId(req.params.id);
    const atualizado = await atualizarTratamento(id, req.body);
    if (!atualizado.length) throw erroHttp(404, "Tratamento não encontrado");
    res.json(atualizado[0]);
  })
);

app.delete(
  "/tratamentos/:id",
  asyncHandler(async (req, res) => {
    const id = validarId(req.params.id);
    const excluido = await excluirTratamentos(id);
    if (!excluido.length) throw erroHttp(404, "Tratamento não encontrado");
    res.json({ mensagem: "Tratamento excluído", tratamento: excluido[0] });
  })
);

app.get(
  "/relatorios",
  asyncHandler(async (req, res) => {
    const { cliente_id, equilibrio_aura, comando } = req.query;

    if (cliente_id !== undefined) {
      return res.json(await listarRelatoriosDoCliente(validarId(cliente_id)));
    }
    if (equilibrio_aura !== undefined) {
      const valor = Number(equilibrio_aura);
      if (!Number.isInteger(valor)) {
        throw erroHttp(400, "equilibrio_aura deve ser um número inteiro");
      }
      return res.json(await buscarPorEquiAura(valor));
    }
    if (comando !== undefined) {
      return res.json(await buscarPorComandos(comando));
    }
    res.json(await listarRelatorios());
  })
);

app.get(
  "/relatorios/:id",
  asyncHandler(async (req, res) => {
    const id = validarId(req.params.id);
    const relatorio = await buscarRelatorioPorId(id);
    if (!relatorio) throw erroHttp(404, "Relatório não encontrado");
    res.json(relatorio);
  })
);

app.post(
  "/relatorios",
  asyncHandler(async (req, res) => {
    const b = req.body;
    obrigatorio(b, [
      "cliente_id",
      "tratamento_id",
      "descricao_chakras",
      "equilibrio_aura",
      "comandos",
    ]);
    if (!Number.isInteger(b.equilibrio_aura)) {
      throw erroHttp(400, "equilibrio_aura deve ser um número inteiro");
    }

    const novo = await inserirRelatorio(
      validarId(b.cliente_id),
      validarId(b.tratamento_id),
      b.chakras,
      b.descricao_chakras,
      b.equilibrio_aura,
      b.comandos,
      b.relato_cliente
    );
    res.status(201).json(novo);
  })
);

app.put(
  "/relatorios/:id",
  asyncHandler(async (req, res) => {
    const id = validarId(req.params.id);
    const b = req.body;

    if (b.equilibrio_aura !== undefined && !Number.isInteger(b.equilibrio_aura)) {
      throw erroHttp(400, "equilibrio_aura deve ser um número inteiro");
    }

    const atualizado = await atualizarRelatorio(id, {
      clienteId: b.cliente_id,
      tratamentoId: b.tratamento_id,
      chakras: b.chakras,
      descricao_chakras: b.descricao_chakras,
      equilibrio_aura: b.equilibrio_aura,
      comandos: b.comandos,
      relato_cliente: b.relato_cliente,
    });
    if (!atualizado.length) throw erroHttp(404, "Relatório não encontrado");
    res.json(atualizado[0]);
  })
);

app.delete(
  "/relatorios/:id",
  asyncHandler(async (req, res) => {
    const id = validarId(req.params.id);
    const excluido = await excluirRelatorio(id);
    if (!excluido.length) throw erroHttp(404, "Relatório não encontrado");
    res.json({ mensagem: "Relatório excluído", relatorio: excluido[0] });
  })
);

app.use((req, res) => {
  res.status(404).json({ erro: "Rota não encontrada" });
});

app.use((err, req, res, next) => {

  if (err.status) {
    return res.status(err.status).json({ erro: err.message });
  }

  switch (err.code) {
    case "23503":
      return res.status(409).json({
        erro:
          "Operação bloqueada por vínculo entre registros (ex.: exclua os relatórios antes do cliente/tratamento, ou use um id existente)",
        detalhe: err.message,
      });
    case "23505":
      return res.status(409).json({ erro: "Registro duplicado", detalhe: err.message });
    case "22P02":
      return res.status(400).json({ erro: "Valor inválido", detalhe: err.message });
    case "23502":
      return res.status(400).json({ erro: "Campo obrigatório ausente", detalhe: err.message });
  }

  console.error("ERRO:", err);
  res.status(500).json({ erro: "Erro interno", detalhe: err.message || String(err) });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
  if (pastaInterface) {
    console.log(`Interface servida de: ${pastaInterface}`);
  } else {
    console.warn("ATENCAO: index.html nao encontrado. Procurei em:");
    pastasCandidatas.forEach((pasta) => console.warn(`  ${pasta}`));
  }
});