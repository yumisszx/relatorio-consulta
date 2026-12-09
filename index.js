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
  
  const criados = { relatorios: [], clientes: [], tratamentos: [] };

  try {
    
    let tratamentos = await listarTratamentos();
    for (const nome of ["Mesa São Miguel Arcanjo", "Mesa Sagrado Feminino"]) {
      if (!tratamentos.some((t) => t.nome === nome)) {
        const novo = await inserirTratamento(nome);
        criados.tratamentos.push(novo.id);
        console.log(`Tratamento "${nome}" inserido (id ${novo.id})`);
      }
    }
    tratamentos = await listarTratamentos();
    console.log("Tratamentos:", tratamentos);

    const mesaSaoM = tratamentos.find((t) => t.nome === "Mesa São Miguel Arcanjo");
    const mesaSagF = tratamentos.find((t) => t.nome === "Mesa Sagrado Feminino");

    
    let clientes = await listarClientes();
    if (!clientes.some((c) => c.nome === "Ana Maria")) {
      const novo = await inserirCliente("Ana Maria", "1995-10-25");
      criados.clientes.push(novo.id);
      console.log("Cliente inserido com sucesso:", novo);
      clientes = await listarClientes();
    }
    console.log(`Total de clientes: ${clientes.length}`, clientes);

    const cliente = clientes.find((c) => c.nome === "Ana Maria");

    
    const relatorio1 = await inserirRelatorio(
      cliente.id,
      mesaSaoM.id,
      ["Básico", "Cardíaco"],
      "5% de desiquilibrio",
      90,
      "Retirada de inveja de amigo",
      "colega sempre minimiza conquista da cliente"
    );
    criados.relatorios.push(relatorio1.id);
    console.log("Relatório 1 inserido:", relatorio1);

    const relatorio2 = await inserirRelatorio(
      cliente.id,
      mesaSagF.id,
      ["Equilibrado"],
      "Sem desequilíbrios",
      100,
      "Limpeza geral",
      "cliente relatou sensação de leveza"
    );
    criados.relatorios.push(relatorio2.id);
    console.log("Relatório 2 inserido:", relatorio2);

    const relatorios = await listarRelatorios();
    console.log(`Total de relatórios: ${relatorios.length}`, relatorios);

    const atualizado = await atualizarRelatorio(relatorio1.id, {
      equilibrio_aura: 75,
    });
    console.log("Relatório atualizado:", atualizado);

    const relatoriosCliente = await listarRelatoriosDoCliente(cliente.id);
    console.log("Relatórios da cliente:", relatoriosCliente);
  } catch (err) {
    console.error("ERRO GERAL:", err.message || err);
  } finally {

    console.log("\nLimpando os dados inseridos por este script...");

    for (const id of criados.relatorios) {
      try {
        await excluirRelatorio(id);
        console.log(`Relatório ${id} excluído`);
      } catch (e) {
        console.error(`Falha ao excluir relatório ${id}:`, e.message || e);
      }
    }

    for (const id of criados.clientes) {
      try {
        await excluirCliente(id);
        console.log(`Cliente ${id} excluído`);
      } catch (e) {
        console.error(`Falha ao excluir cliente ${id}:`, e.message || e);
      }
    }

    for (const id of criados.tratamentos) {
      try {
        await excluirTratamentos(id);
        console.log(`Tratamento ${id} excluído`);
      } catch (e) {
        console.error(`Falha ao excluir tratamento ${id}:`, e.message || e);
      }
    }

    console.log("Limpeza concluída.");
  }
}

main(); 