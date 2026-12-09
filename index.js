const {
  inserirCliente,
  listarClientes,
  excluirCliente,
  inserirTratamento,
  listarTratamentos,
  excluirTratamentos,
  inserirRelatorio,
  listarRelatorios,
  listarRelatoriosDoCliente,
  atualizarRelatorio,
  excluirRelatorio,
} = require("./supabase");

async function main() {
  try {
    let tratamentos = await listarTratamentos();
    for (const nome of ["Mesa São Miguel Arcanjo", "Mesa Sagrado Feminino"]) {
      if (!tratamentos.some((t) => t.nome === nome)) {
        await inserirTratamento(nome);
        console.log(`Tratamento "${nome}" inserido`);
      }
    }
    tratamentos = await listarTratamentos();
    console.log("Tratamentos:", tratamentos);

    const mesaSaoM = tratamentos.find(
      (t) => t.nome === "Mesa São Miguel Arcanjo",
    );
    const mesaSagF = tratamentos.find(
      (t) => t.nome === "Mesa Sagrado Feminino",
    );

    let clientes = await listarClientes();
    if (!clientes.some((c) => c.nome === "Ana Maria")) {
      const novo = await inserirCliente("Ana Maria", "1995-10-25");
      console.log("Cliente inserido com sucesso:", novo);
      clientes = await listarClientes();
    }
    console.log(`Total de clientes: ${clientes.length}`, clientes);

    const cliente = clientes.find((c) => c.nome === "Ana Maria");

    const relatorioCriado = await inserirRelatorio(
      cliente.id,
      mesaSaoM.id,
      ["Básico"],
      "5% de desiquilibrio",
      90,
      "Retirada de inveja de amigo",
      "colega sempre minimiza cosquista da cliente",
    );
    console.log("Relatório inserido com sucesso:", relatorioCriado);

    const relatorios = await listarRelatorios();
    console.log(`Total de relatórios: ${relatorios.length}`, relatorios);

    const atualizado = await atualizarRelatorio(relatorioCriado.id, {
      equilibrio_aura: 75,
    });
    console.log("Relatório atualizado:", atualizado);

    const relatoriosCliente = await listarRelatoriosDoCliente(cliente.id);
    console.log("Relatórios da cliente:", relatoriosCliente);

    const relatorioExcluido = await excluirRelatorio(relatorioCriado.id);
    console.log("Relatório excluído:", relatorioExcluido);

    const clienteExcluido = await excluirCliente(cliente.id);
    console.log("Cliente excluído:", clienteExcluido);

    for (const t of [mesaSaoM, mesaSagF]) {
      const excluido = await excluirTratamentos(t.id);
      console.log("Tratamento excluído:", excluido);
    }
  } catch (err) {
    console.error("ERRO GERAL:", err.message || err);
  }
}

main();
