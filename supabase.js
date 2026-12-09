require("dotenv").config();

const { createClient } = require("@supabase/supabase-js");

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error("Configure SUPABASE_URL e SUPABASE_ANON_KEY no .env");
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ---------- clientes ----------
async function inserirCliente(nome, data_nascimento) {
  const { data, error } = await supabase
    .from("clientes")
    .insert([{ nome, data_nascimento }])
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function listarClientes() {
  const { data, error } = await supabase
    .from("clientes")
    .select("id, nome, relatorios(count)")
    .order("nome", { ascending: true });

  if (error) throw error;
  return data.map((cliente) => ({
    id: cliente.id,
    nome: cliente.nome,
    total_relatorios: cliente.relatorios[0]?.count ?? 0,
  }));
}

async function excluirCliente(id) {
  const { data, error } = await supabase
    .from("clientes")
    .delete()
    .eq("id", id)
    .select();
  if (error) throw error;
  return data;
}

async function buscarClientePorId(id) {
  const { data, error } = await supabase
    .from("clientes")
    .select("id, nome, data_nascimento")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function atualizarCliente(id, { nome, data_nascimento } = {}) {
  const campos = {};
  if (nome !== undefined) campos.nome = nome;
  if (data_nascimento !== undefined) campos.data_nascimento = data_nascimento;

  if (!Object.keys(campos).length) {
    const e = new Error("Informe os campos para atualizar (nome, data_nascimento)");
    e.status = 400;
    throw e;
  }

  const { data, error } = await supabase
    .from("clientes")
    .update(campos)
    .eq("id", id)
    .select();
  if (error) throw error;
  return data;
}

// ---------- tratamentos ----------
async function inserirTratamento(nome) {
  const { data, error } = await supabase
    .from("tratamentos")
    .insert([{ nome }])
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function listarTratamentos() {
  const { data, error } = await supabase
    .from("tratamentos")
    .select("id, nome")
    .order("nome", { ascending: true });

  if (error) throw error;
  return data;
}

async function excluirTratamentos(id) {
  const { data, error } = await supabase
    .from("tratamentos")
    .delete()
    .eq("id", id)
    .select();
  if (error) throw error;
  return data;
}

async function buscarTratamentoPorId(id) {
  const { data, error } = await supabase
    .from("tratamentos")
    .select("id, nome")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function atualizarTratamento(id, { nome } = {}) {
  if (nome === undefined) {
    const e = new Error("Informe o campo para atualizar (nome)");
    e.status = 400;
    throw e;
  }

  const { data, error } = await supabase
    .from("tratamentos")
    .update({ nome })
    .eq("id", id)
    .select();
  if (error) throw error;
  return data;
}

// ---------- relatorios ----------
const COLUNAS =
  "id, cliente_id, tratamento_id, chakras, descricao_chakras, equilibrio_aura, comandos, relato_cliente, data_relatorio, cliente:clientes(id, nome, data_nascimento), tratamento:tratamentos(id, nome)";

const CHAKRAS = [
  "Equilibrado",
  "Básico",
  "Umbilical",
  "Plexo Solar",
  "Cardíaco",
  "Laríngeo",
  "Frontal",
  "Coronário",
];

function validarChakras(chakras) {
  if (!Array.isArray(chakras)) {
    const e = new Error('chakras deve ser um array, ex.: ["Básico"]');
    e.status = 400;
    throw e;
  }
  const invalidos = chakras.filter((c) => !CHAKRAS.includes(c));
  if (invalidos.length) {
    const e = new Error(
      `Chakras inválidos: ${invalidos.join(", ")}. Valores aceitos: ${CHAKRAS.join(", ")}`
    );
    e.status = 400;
    throw e;
  }
}

async function inserirRelatorio(
  clienteId,
  tratamentoId,
  chakras,
  descricao_chakras,
  equilibrio_aura,
  comandos,
  relato_cliente
) {

  if (chakras !== undefined) validarChakras(chakras);

  const { data, error } = await supabase
    .from("relatorios")
    .insert([
      {
        cliente_id: clienteId,
        tratamento_id: tratamentoId,
        chakras,
        descricao_chakras,
        equilibrio_aura,
        comandos,
        relato_cliente,
      },
    ])
    .select(COLUNAS)
    .single();
  if (error) throw error;
  return data;
}

async function listarRelatorios() {
  const { data, error } = await supabase
    .from("relatorios")
    .select(COLUNAS)
    .order("id", { ascending: true });
  if (error) throw error;
  return data;
}

async function listarRelatoriosDoCliente(clienteId) {
  const { data, error } = await supabase
    .from("relatorios")
    .select(COLUNAS)
    .eq("cliente_id", clienteId)
    .order("data_relatorio", { ascending: false });

  if (error) throw error;
  return data;
}

async function buscarRelatorioPorId(id) {
  const { data, error } = await supabase
    .from("relatorios")
    .select(COLUNAS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function buscarPorEquiAura(equilibrioAura) {
  const { data, error } = await supabase
    .from("relatorios")
    .select(COLUNAS)
    .eq("equilibrio_aura", equilibrioAura)
    .order("id", { ascending: true });

  if (error) throw error;
  return data;
}

async function buscarPorComandos(parteComando) {
  const { data, error } = await supabase
    .from("relatorios")
    .select(COLUNAS)
    .ilike("comandos", `%${parteComando}%`)
    .order("comandos", { ascending: true });

  if (error) throw error;
  return data;
}

async function atualizarRelatorio(
  id,
  {
    clienteId,
    tratamentoId,
    chakras,
    descricao_chakras,
    equilibrio_aura,
    comandos,
    relato_cliente,
  } = {}
) {
  if (id === undefined || id === null) {
    throw new Error("Informe o id do relatório");
  }

  if (chakras !== undefined) validarChakras(chakras);

  const campos = {};
  if (clienteId !== undefined) campos.cliente_id = clienteId;
  if (tratamentoId !== undefined) campos.tratamento_id = tratamentoId;
  if (chakras !== undefined) campos.chakras = chakras;
  if (descricao_chakras !== undefined) campos.descricao_chakras = descricao_chakras;
  if (equilibrio_aura !== undefined) campos.equilibrio_aura = equilibrio_aura;
  if (comandos !== undefined) campos.comandos = comandos;
  if (relato_cliente !== undefined) campos.relato_cliente = relato_cliente;

  if (!Object.keys(campos).length) {
    throw new Error("Informe os campos para atualizar");
  }

  const { data, error } = await supabase
    .from("relatorios")
    .update(campos)
    .eq("id", id)
    .select(COLUNAS);
  if (error) throw error;
  return data;
}

async function excluirRelatorio(id) {
  const { data, error } = await supabase
    .from("relatorios")
    .delete()
    .eq("id", id)
    .select();
  if (error) throw error;
  return data;
}

module.exports = {
  supabase,
  CHAKRAS,
  validarChakras,
  inserirCliente,
  listarClientes,
  excluirCliente,
  buscarClientePorId,
  atualizarCliente,

  inserirTratamento,
  listarTratamentos,
  excluirTratamentos,
  buscarTratamentoPorId,
  atualizarTratamento,

  inserirRelatorio,
  listarRelatorios,
  listarRelatoriosDoCliente,
  buscarRelatorioPorId,
  buscarPorComandos,
  buscarPorEquiAura,
  atualizarRelatorio,
  excluirRelatorio,
};