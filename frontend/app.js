"use strict";

const API = "";

const estado = {
  view: "relatorios",
  clientes: [],
  tratamentos: [],
  relatorios: [],
  chakras: [],
  filtros: { cliente: "", tratamento: "", busca: "" },
};

const VIEWS = {
  relatorios: { titulo: "Relatórios", novo: "Novo relatório", abrir: () => abrirRelatorio() },
  clientes: { titulo: "Clientes", novo: "Novo cliente", abrir: () => abrirCliente() },
  tratamentos: { titulo: "Tratamentos", novo: "Novo tratamento", abrir: () => abrirTratamento() },
};

const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];

function esc(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function normaliza(texto) {
  return String(texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function formatarData(iso) {
  if (!iso) return "";
  const [ano, mes, dia] = String(iso).slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

function plural(n, singular, pluralTexto) {
  return `${n} ${n === 1 ? singular : pluralTexto}`;
}

let temporizadorAviso;
function aviso(mensagem, tipo = "ok") {
  const el = $("#aviso");
  el.textContent = mensagem;
  el.dataset.tipo = tipo;
  el.classList.add("visivel");
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => el.classList.remove("visivel"), 5000);
}

async function api(caminho, { metodo = "GET", corpo } = {}) {
  const opcoes = { method: metodo, headers: {} };
  if (corpo !== undefined) {
    opcoes.headers["Content-Type"] = "application/json";
    opcoes.body = JSON.stringify(corpo);
  }

  let resposta;
  try {
    resposta = await fetch(API + caminho, opcoes);
  } catch {
    throw new Error("Não foi possível falar com o servidor. Confira se o server.js está rodando (npm start).");
  }

  let dados = null;
  try { dados = await resposta.json(); } catch {}

  if (!resposta.ok) {
    if (resposta.status === 404 && (!dados || dados.erro === "Rota não encontrada")) {
      throw new Error(`Endereço não encontrado: ${caminho}. Abra a página por http://localhost:3000 e reinicie o servidor com npm start.`);
    }
    const detalhe = resposta.status === 400 && dados?.detalhe ? `: ${dados.detalhe}` : "";
    throw new Error((dados?.erro || `Erro ${resposta.status}`) + detalhe);
  }
  return dados;
}

async function seguro(acao) {
  try {
    await acao();
  } catch (erro) {
    aviso(erro.message || String(erro), "erro");
  }
}

function confirmar(titulo, texto, rotulo = "Excluir") {
  return new Promise((resolve) => {
    const dialogo = $("#dlg-confirmar");
    $("#confirmar-titulo").textContent = titulo;
    $("#confirmar-texto").textContent = texto;
    $("#confirmar-ok").textContent = rotulo;
    dialogo.returnValue = "";
    dialogo.addEventListener("close", () => resolve(dialogo.returnValue === "ok"), { once: true });
    dialogo.showModal();
  });
}

async function carregarTudo() {
  const [clientes, tratamentos, relatorios, chakras] = await Promise.all([
    api("/clientes"),
    api("/tratamentos"),
    api("/relatorios"),
    api("/chakras"),
  ]);
  Object.assign(estado, { clientes, tratamentos, relatorios, chakras });
  renderTudo();
}

function renderTudo() {
  renderSelects();
  renderChakrasForm();
  renderRelatorios();
  renderClientes();
  renderTratamentos();
}

function htmlOpcoes(lista, textoVazio) {
  const vazio = textoVazio ? `<option value="">${esc(textoVazio)}</option>` : "";
  return vazio + lista.map((i) => `<option value="${i.id}">${esc(i.nome)}</option>`).join("");
}

function renderSelects() {
  const f = estado.filtros;

  const filtroCliente = $("#filtro-cliente");
  filtroCliente.innerHTML = htmlOpcoes(estado.clientes, "Todos os clientes");
  filtroCliente.value = f.cliente;

  const filtroTratamento = $("#filtro-tratamento");
  filtroTratamento.innerHTML = htmlOpcoes(estado.tratamentos, "Todos os tratamentos");
  filtroTratamento.value = f.tratamento;

  $("#campo-cliente").innerHTML = htmlOpcoes(estado.clientes, "Selecione…");
  $("#campo-tratamento").innerHTML = htmlOpcoes(estado.tratamentos, "Selecione…");
}

function slugChakra(nome) {
  return normaliza(nome).replace(/\s+/g, "-");
}

function chipChakra(nome) {
  return `<li class="chip" data-cor="${slugChakra(nome)}">${esc(nome)}</li>`;
}

function renderChakrasForm() {
  $("#chakras-opcoes").innerHTML = estado.chakras
    .map(
      (c) => `<label class="chip-opcao" data-cor="${slugChakra(c)}">
        <input type="checkbox" name="chakras" value="${esc(c)}"><span>${esc(c)}</span>
      </label>`
    )
    .join("");
}

function relatoriosFiltrados() {
  const { cliente, tratamento, busca } = estado.filtros;
  const termo = normaliza(busca.trim());

  return estado.relatorios
    .filter((r) => {
      if (cliente && String(r.cliente_id) !== cliente) return false;
      if (tratamento && String(r.tratamento_id) !== tratamento) return false;
      if (termo) {
        const texto = normaliza([r.comandos, r.descricao_chakras, r.relato_cliente, r.cliente?.nome].join(" "));
        if (!texto.includes(termo)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const porData = String(b.data_relatorio ?? "").localeCompare(String(a.data_relatorio ?? ""));
      return porData || b.id - a.id;
    });
}

function htmlRelatorio(r) {
  const pct = Math.max(0, Math.min(100, Number(r.equilibrio_aura) || 0));
  const chips = (r.chakras || []).map(chipChakra).join("");
  const detalhes = [
    r.descricao_chakras ? `<dt>Descrição dos chakras</dt><dd>${esc(r.descricao_chakras)}</dd>` : "",
    r.relato_cliente ? `<dt>Relato da cliente</dt><dd>${esc(r.relato_cliente)}</dd>` : "",
  ].join("");

  return `<article class="rel">
    <div class="aura" style="--pct:${pct}" role="img" aria-label="Equilíbrio da aura: ${pct}%"><span>${pct}%</span></div>
    <div class="rel-corpo">
      <h3 class="rel-cliente">${esc(r.cliente?.nome ?? "Cliente removido")}</h3>
      <p class="rel-meta">
        <span>${esc(r.tratamento?.nome ?? "")}</span>
        <span>${formatarData(r.data_relatorio)}</span>
      </p>
      <p class="rel-comandos">${esc(r.comandos)}</p>
      ${chips ? `<ul class="chips" aria-label="Chakras">${chips}</ul>` : ""}
      ${detalhes ? `<details class="rel-detalhes"><summary>Descrição e relato</summary><dl>${detalhes}</dl></details>` : ""}
    </div>
    <div class="rel-acoes">
      <button type="button" class="btn-texto" data-acao="editar-relatorio" data-id="${r.id}">Editar</button>
      <button type="button" class="btn-texto perigo" data-acao="excluir-relatorio" data-id="${r.id}">Excluir</button>
    </div>
  </article>`;
}

function renderRelatorios() {
  const lista = relatoriosFiltrados();
  const total = estado.relatorios.length;
  const el = $("#lista-relatorios");

  $("#contagem").textContent =
    lista.length === total
      ? plural(total, "relatório", "relatórios")
      : `${lista.length} de ${plural(total, "relatório", "relatórios")}`;

  if (!lista.length) {
    el.innerHTML = total
      ? `<div class="vazio"><p>Nenhum relatório com esses filtros.</p>
           <button type="button" class="btn" data-acao="limpar-filtros">Limpar filtros</button></div>`
      : `<div class="vazio"><p>Nenhum relatório cadastrado ainda.</p>
           <button type="button" class="btn primario" data-acao="novo">Criar o primeiro relatório</button></div>`;
    return;
  }
  el.innerHTML = lista.map(htmlRelatorio).join("");
}

function renderClientes() {
  const el = $("#lista-clientes");
  if (!estado.clientes.length) {
    el.innerHTML = `<div class="vazio"><p>Nenhum cliente cadastrado ainda.</p>
      <button type="button" class="btn primario" data-acao="novo">Cadastrar o primeiro cliente</button></div>`;
    return;
  }
  el.innerHTML = estado.clientes
    .map(
      (c) => `<div class="linha">
        <div>
          <div class="linha-nome">${esc(c.nome)}</div>
          <p class="linha-info">${plural(c.total_relatorios, "relatório", "relatórios")}</p>
        </div>
        <div class="linha-acoes">
          ${c.total_relatorios ? `<button type="button" class="btn-texto" data-acao="ver-relatorios-cliente" data-id="${c.id}">Ver relatórios</button>` : ""}
          <button type="button" class="btn-texto" data-acao="editar-cliente" data-id="${c.id}">Editar</button>
          <button type="button" class="btn-texto perigo" data-acao="excluir-cliente" data-id="${c.id}">Excluir</button>
        </div>
      </div>`
    )
    .join("");
}

function renderTratamentos() {
  const el = $("#lista-tratamentos");
  if (!estado.tratamentos.length) {
    el.innerHTML = `<div class="vazio"><p>Nenhum tratamento cadastrado ainda.</p>
      <button type="button" class="btn primario" data-acao="novo">Cadastrar o primeiro tratamento</button></div>`;
    return;
  }
  el.innerHTML = estado.tratamentos
    .map((t) => {
      const qtd = estado.relatorios.filter((r) => r.tratamento_id === t.id).length;
      return `<div class="linha">
        <div>
          <div class="linha-nome">${esc(t.nome)}</div>
          <p class="linha-info">${plural(qtd, "relatório", "relatórios")}</p>
        </div>
        <div class="linha-acoes">
          <button type="button" class="btn-texto" data-acao="editar-tratamento" data-id="${t.id}">Editar</button>
          <button type="button" class="btn-texto perigo" data-acao="excluir-tratamento" data-id="${t.id}">Excluir</button>
        </div>
      </div>`;
    })
    .join("");
}

function rotear() {
  const nome = location.hash.slice(1);
  estado.view = VIEWS[nome] ? nome : "relatorios";

  for (const v of Object.keys(VIEWS)) {
    $(`#view-${v}`).hidden = v !== estado.view;
  }
  $$(".nav a").forEach((a) => {
    if (a.dataset.view === estado.view) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });

  $("#titulo").textContent = VIEWS[estado.view].titulo;
  $("#btn-novo").textContent = VIEWS[estado.view].novo;
  document.title = `${VIEWS[estado.view].titulo} - Relatórios de mesa`;
}

function limparFiltros() {
  estado.filtros = { cliente: "", tratamento: "", busca: "" };
  $("#filtro-busca").value = "";
  renderSelects();
  renderRelatorios();
}

function abrirRelatorio(id) {
  if (!estado.clientes.length || !estado.tratamentos.length) {
    aviso("Cadastre ao menos um cliente e um tratamento antes de criar um relatório.", "erro");
    location.hash = estado.clientes.length ? "#tratamentos" : "#clientes";
    return;
  }

  const r = id ? estado.relatorios.find((x) => x.id === id) : null;
  const form = $("#form-relatorio");

  form.reset();
  form.dataset.id = r ? r.id : "";
  $("#dlg-relatorio-titulo").textContent = r ? "Editar relatório" : "Novo relatório";

  $$('input[name="chakras"]', form).forEach((i) => {
    i.checked = r ? (r.chakras || []).includes(i.value) : false;
  });

  if (r) {
    form.elements.cliente_id.value = r.cliente_id;
    form.elements.tratamento_id.value = r.tratamento_id;
    form.elements.descricao_chakras.value = r.descricao_chakras ?? "";
    form.elements.equilibrio_aura.value = r.equilibrio_aura;
    form.elements.comandos.value = r.comandos ?? "";
    form.elements.relato_cliente.value = r.relato_cliente ?? "";
  } else if (estado.filtros.cliente) {
    form.elements.cliente_id.value = estado.filtros.cliente;
  }
  $("#aura-valor").textContent = form.elements.equilibrio_aura.value;

  $("#dlg-relatorio").showModal();
}

async function salvarRelatorio(ev) {
  ev.preventDefault();
  const form = ev.currentTarget;
  const id = form.dataset.id;
  const botao = $('[type="submit"]', form);

  const marcados = $$('input[name="chakras"]:checked', form).map((i) => i.value);
  const corpo = {
    cliente_id: Number(form.elements.cliente_id.value),
    tratamento_id: Number(form.elements.tratamento_id.value),
    chakras: marcados.length ? marcados : ["Equilibrado"],
    descricao_chakras: form.elements.descricao_chakras.value.trim(),
    equilibrio_aura: Number(form.elements.equilibrio_aura.value),
    comandos: form.elements.comandos.value.trim(),
    relato_cliente: form.elements.relato_cliente.value.trim() || null,
  };

  botao.disabled = true;
  try {
    await api(id ? `/relatorios/${id}` : "/relatorios", { metodo: id ? "PUT" : "POST", corpo });
    $("#dlg-relatorio").close();
    aviso(id ? "Relatório atualizado." : "Relatório criado.");
    await carregarTudo();
  } finally {
    botao.disabled = false;
  }
}

async function abrirCliente(id) {
  const form = $("#form-cliente");
  form.reset();
  form.dataset.id = id || "";
  $("#dlg-cliente-titulo").textContent = id ? "Editar cliente" : "Novo cliente";

  if (id) {

    const c = await api(`/clientes/${id}`);
    form.elements.nome.value = c.nome ?? "";
    form.elements.data_nascimento.value = c.data_nascimento ?? "";
  }
  $("#dlg-cliente").showModal();
}

async function salvarCliente(ev) {
  ev.preventDefault();
  const form = ev.currentTarget;
  const id = form.dataset.id;
  const botao = $('[type="submit"]', form);

  const corpo = {
    nome: form.elements.nome.value.trim(),
    data_nascimento: form.elements.data_nascimento.value,
  };

  botao.disabled = true;
  try {
    await api(id ? `/clientes/${id}` : "/clientes", { metodo: id ? "PUT" : "POST", corpo });
    $("#dlg-cliente").close();
    aviso(id ? "Cliente atualizado." : "Cliente cadastrado.");
    await carregarTudo();
  } finally {
    botao.disabled = false;
  }
}

async function abrirTratamento(id) {
  const form = $("#form-tratamento");
  form.reset();
  form.dataset.id = id || "";
  $("#dlg-tratamento-titulo").textContent = id ? "Editar tratamento" : "Novo tratamento";

  if (id) {
    const t = estado.tratamentos.find((x) => x.id === id) || (await api(`/tratamentos/${id}`));
    form.elements.nome.value = t.nome ?? "";
  }
  $("#dlg-tratamento").showModal();
}

async function salvarTratamento(ev) {
  ev.preventDefault();
  const form = ev.currentTarget;
  const id = form.dataset.id;
  const botao = $('[type="submit"]', form);

  const corpo = { nome: form.elements.nome.value.trim() };

  botao.disabled = true;
  try {
    await api(id ? `/tratamentos/${id}` : "/tratamentos", { metodo: id ? "PUT" : "POST", corpo });
    $("#dlg-tratamento").close();
    aviso(id ? "Tratamento atualizado." : "Tratamento cadastrado.");
    await carregarTudo();
  } finally {
    botao.disabled = false;
  }
}

async function excluirRegistro(tipo, id) {
  if (tipo === "relatorio") {
    const r = estado.relatorios.find((x) => x.id === id);
    if (!r) return;
    const ok = await confirmar(
      "Excluir relatório",
      `O relatório de ${r.cliente?.nome ?? "cliente removido"} em ${formatarData(r.data_relatorio)} será apagado. Essa ação não pode ser desfeita.`
    );
    if (!ok) return;
    await api(`/relatorios/${id}`, { metodo: "DELETE" });
    aviso("Relatório excluído.");
  }

  if (tipo === "cliente") {
    const c = estado.clientes.find((x) => x.id === id);
    if (!c) return;
    if (c.total_relatorios > 0) {
      aviso(`${c.nome} tem ${plural(c.total_relatorios, "relatório", "relatórios")}. Exclua os relatórios antes de excluir o cliente.`, "erro");
      return;
    }
    const ok = await confirmar("Excluir cliente", `${c.nome} será removido. Essa ação não pode ser desfeita.`);
    if (!ok) return;
    await api(`/clientes/${id}`, { metodo: "DELETE" });
    aviso("Cliente excluído.");
  }

  if (tipo === "tratamento") {
    const t = estado.tratamentos.find((x) => x.id === id);
    if (!t) return;
    const qtd = estado.relatorios.filter((r) => r.tratamento_id === id).length;
    if (qtd > 0) {
      aviso(`"${t.nome}" tem ${plural(qtd, "relatório", "relatórios")}. Exclua os relatórios antes de excluir o tratamento.`, "erro");
      return;
    }
    const ok = await confirmar("Excluir tratamento", `"${t.nome}" será removido. Essa ação não pode ser desfeita.`);
    if (!ok) return;
    await api(`/tratamentos/${id}`, { metodo: "DELETE" });
    aviso("Tratamento excluído.");
  }

  await carregarTudo();
}

function ligarEventos() {
  window.addEventListener("hashchange", rotear);

  $("#btn-novo").addEventListener("click", () => seguro(() => VIEWS[estado.view].abrir()));

  $("#filtro-cliente").addEventListener("change", (e) => {
    estado.filtros.cliente = e.target.value;
    renderRelatorios();
  });
  $("#filtro-tratamento").addEventListener("change", (e) => {
    estado.filtros.tratamento = e.target.value;
    renderRelatorios();
  });
  $("#filtro-busca").addEventListener("input", (e) => {
    estado.filtros.busca = e.target.value;
    renderRelatorios();
  });
  $("#limpar-filtros").addEventListener("click", limparFiltros);

  $("#campo-aura").addEventListener("input", (e) => {
    $("#aura-valor").textContent = e.target.value;
  });
  $("#form-relatorio").addEventListener("submit", (e) => seguro(() => salvarRelatorio(e)));
  $("#form-cliente").addEventListener("submit", (e) => seguro(() => salvarCliente(e)));
  $("#form-tratamento").addEventListener("submit", (e) => seguro(() => salvarTratamento(e)));

  document.addEventListener("click", (ev) => {
    const fechar = ev.target.closest("[data-fechar]");
    if (fechar) {
      fechar.closest("dialog").close();
      return;
    }

    const el = ev.target.closest("[data-acao]");
    if (!el) return;
    const id = Number(el.dataset.id);

    seguro(async () => {
      switch (el.dataset.acao) {
        case "novo":
          await VIEWS[estado.view].abrir();
          break;
        case "limpar-filtros":
          limparFiltros();
          break;
        case "editar-relatorio":
          abrirRelatorio(id);
          break;
        case "excluir-relatorio":
          await excluirRegistro("relatorio", id);
          break;
        case "editar-cliente":
          await abrirCliente(id);
          break;
        case "excluir-cliente":
          await excluirRegistro("cliente", id);
          break;
        case "ver-relatorios-cliente":
          estado.filtros = { cliente: String(id), tratamento: "", busca: "" };
          $("#filtro-busca").value = "";
          renderSelects();
          renderRelatorios();
          location.hash = "#relatorios";
          break;
        case "editar-tratamento":
          await abrirTratamento(id);
          break;
        case "excluir-tratamento":
          await excluirRegistro("tratamento", id);
          break;
      }
    });
  });
}

async function iniciar() {
  ligarEventos();
  rotear();
  try {
    await carregarTudo();
  } catch (erro) {
    aviso(erro.message, "erro");
    for (const id of ["#lista-relatorios", "#lista-clientes", "#lista-tratamentos"]) {
      $(id).innerHTML = `<p class="vazio">Não foi possível carregar os dados. ${esc(erro.message)}</p>`;
    }
  }
}

iniciar();