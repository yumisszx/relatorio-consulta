require("dotenv").config();

const { createClient } = require("@supabase/supabase-js");

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error("Configure SUPABASE_URL e SUPABASE_ANON_KEY no .env");
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

//cliente
async function inserirCliente(nome, dataNascimento) {
  const { data, error } = await supabase
    .from("clientes")
    .insert([{ nome, dataNascimento }])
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

//tratamentos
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

//relatorios
const COLUNAS =
  "id, cliente_id, tratamento_id, chakras, descricao_chakras, equilibrio_aura, comandos, relato_cliente, data_relatorio, cliente:clientes(id, nome, dataNascimento)tratamento:tratamentos(id,nome),";

async function inserirRelatorio(clienteId, tratamentoId, chakras, descricaoChakras, equilibrioAura, comandos, relato) {
  const { data, error } = await supabase
    .from("relatorios")
    .insert([
      {
        cliente_id: clienteId,
        tratamento_id: tratamentoId,
        chakras,
        descricaoChakras,
        equilibrioAura,
        comandos,
        relato,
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
    .order("nome", { ascending: true });

  if (error) throw error;
  return data;
}

async function buscarPorEquiAura(equilibrioAura) {
  const { data, error } = await supabase
    .from("relatorio")
    .select(COLUNAS)
    .eq("equilibrio_aura", equilibrioAura)
    .maybeSingle();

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

// equivalente a: UPDATE alunos SET nome = '...', curso_id = ... WHERE ra = '...'
async function atualizarRelatorio(clienteId, tratamentoId, chakras, descricaoChakras, equilibrioAura, comandos, relato) {
  const campos = {};
  if (clienteId) campos.cliente_id = clienteId;
  if (tratamentoId) campos.tratamento_id = tratamentoId;
  if (chakras) campos.chakras = chakras;
  if (descricaoChakras) campos.descricao_chakras = descricaoChakras;
  if (equilibrioAura) campos.equilibrio_aura = equilibrioAura;
  if (comandos) campos.comandos = comandos;
  if (relato) campos.relato_cliente = relato;

  if (!Object.keys(campos).length) {
    throw new Error("Informe os campos para atualizar");
  }

  const { data, error } = await supabase
    .from("alunos")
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
  inserirCliente,
  listarClientes,
  excluirCliente,

  inserirTratamento,
  listarTratamentos,
  excluirTratamentos,

  inserirRelatorio,
  listarRelatorios,
  listarRelatoriosDoCliente,
  buscarPorComandos,
  buscarPorEquiAura,
  atualizarRelatorio,
  excluirRelatorio,
};
