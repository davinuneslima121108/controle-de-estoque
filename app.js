const form = document.getElementById("form-produto");
const inputNome = document.getElementById("nome");
const inputCodigo = document.getElementById("codigo");
const inputCategoria = document.getElementById("categoria");
const inputQuantidade = document.getElementById("quantidade");
const inputBusca = document.getElementById("busca");
const selectOrdenar = document.getElementById("ordenar");
const lista = document.getElementById("lista-produtos");
const listaVazia = document.getElementById("lista-vazia");
const toast = document.getElementById("toast");
const botaoTema = document.getElementById("tema");
const botaoExemplos = document.getElementById("exemplos");

const LIMITE_ESTOQUE_BAIXO = 5;
const CHAVE_SALVA = "controle-estoque-produtos";
const CHAVE_TEMA = "controle-estoque-tema";
const CHAVE_MOVIMENTOS = "controle-estoque-movimentacoes";

let produtos = carregarProdutos();
let movimentacoes = carregarMovimentacoes();
let filtroAtual = "todos";
let toastTimer;

function carregarProdutos() {
  try {
    const salvos = JSON.parse(localStorage.getItem(CHAVE_SALVA)) || [];
    return salvos.map((produto) => ({
      nome: produto.nome,
      codigo: produto.codigo,
      categoria: produto.categoria || "Outros",
      quantidade: Number(produto.quantidade) || 0,
    }));
  } catch {
    return [];
  }
}

function salvarProdutos() {
  localStorage.setItem(CHAVE_SALVA, JSON.stringify(produtos));
}

function carregarMovimentacoes() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_MOVIMENTOS)) || [];
  } catch {
    return [];
  }
}

function registrarMovimento(tipo, texto) {
  movimentacoes.unshift({ tipo, texto, quando: new Date().toISOString() });
  movimentacoes = movimentacoes.slice(0, 50);
  localStorage.setItem(CHAVE_MOVIMENTOS, JSON.stringify(movimentacoes));
  mostrarMovimentacoes();
}

function mostrarMovimentacoes() {
  const listaMov = document.getElementById("lista-movimentacoes");
  const vazia = document.getElementById("movimentacoes-vazia");
  if (!listaMov) return;
  listaMov.innerHTML = "";
  vazia.style.display = movimentacoes.length === 0 ? "block" : "none";
  const icones = { entrada: "⬆️", saida: "⬇️", cadastro: "🆕", exclusao: "🗑" };
  movimentacoes.forEach((mov) => {
    const item = document.createElement("li");
    item.className = "movimento " + mov.tipo;
    const icone = document.createElement("span");
    icone.className = "movimento-icone";
    icone.textContent = icones[mov.tipo] || "•";
    const info = document.createElement("div");
    info.className = "movimento-info";
    const titulo = document.createElement("strong");
    titulo.textContent = mov.texto;
    const quando = document.createElement("span");
    quando.textContent = new Date(mov.quando).toLocaleString("pt-BR");
    info.append(titulo, quando);
    item.append(icone, info);
    listaMov.append(item);
  });
}

// Navegação entre telas: mostra uma tela por vez e marca o menu ativo.
function mostrarTela(nome) {
  document.querySelectorAll(".tela").forEach((tela) => {
    tela.classList.toggle("ativa", tela.id === "tela-" + nome);
  });
  document.querySelectorAll(".menu-item").forEach((item) => {
    item.classList.toggle("ativo", item.dataset.tela === nome);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-tela]").forEach((botao) => {
  botao.addEventListener("click", () => mostrarTela(botao.dataset.tela));
});

document.querySelectorAll("[data-tela-link]").forEach((botao) => {
  botao.addEventListener("click", (evento) => {
    evento.preventDefault();
    mostrarTela(botao.dataset.telaLink);
  });
});

document.getElementById("limpar-historico").addEventListener("click", () => {
  movimentacoes = [];
  localStorage.setItem(CHAVE_MOVIMENTOS, JSON.stringify(movimentacoes));
  mostrarMovimentacoes();
  mostrarToast("Histórico de movimentações limpo");
});

function mostrarToast(mensagem) {
  toast.textContent = mensagem;
  toast.classList.add("mostrar");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("mostrar"), 2400);
}

function atualizarResumo() {
  document.getElementById("stat-produtos").textContent = produtos.length;
  document.getElementById("stat-unidades").textContent =
    produtos.reduce((total, produto) => total + produto.quantidade, 0);
  document.getElementById("stat-baixo").textContent =
    produtos.filter((produto) => produto.quantidade <= LIMITE_ESTOQUE_BAIXO).length;
}

function mostrarAtencao() {
  const listaAtencao = document.getElementById("lista-atencao");
  const vazia = document.getElementById("atencao-vazia");
  if (!listaAtencao) return;
  const baixos = produtos
    .filter((produto) => produto.quantidade <= LIMITE_ESTOQUE_BAIXO)
    .sort((a, b) => a.quantidade - b.quantidade);
  listaAtencao.innerHTML = "";
  vazia.style.display = baixos.length === 0 ? "block" : "none";
  baixos.forEach((produto) => {
    const item = document.createElement("li");
    item.className = "movimento saida";
    const icone = document.createElement("span");
    icone.className = "movimento-icone";
    icone.textContent = "⚠";
    const info = document.createElement("div");
    info.className = "movimento-info";
    const titulo = document.createElement("strong");
    titulo.textContent = produto.nome;
    const detalhe = document.createElement("span");
    detalhe.textContent = produto.quantidade === 0
      ? `Código ${produto.codigo} · sem estoque`
      : `Código ${produto.codigo} · restam ${produto.quantidade} unidades`;
    info.append(titulo, detalhe);
    item.append(icone, info);
    listaAtencao.append(item);
  });
}

function produtosVisiveis() {
  const termo = inputBusca.value.trim().toLowerCase();

  const filtrados = produtos.filter((produto) => {
    const combinaBusca =
      produto.nome.toLowerCase().includes(termo) ||
      produto.codigo.toLowerCase().includes(termo) ||
      produto.categoria.toLowerCase().includes(termo);

    const combinaFiltro =
      filtroAtual === "todos" ||
      (filtroAtual === "baixo" && produto.quantidade <= LIMITE_ESTOQUE_BAIXO) ||
      (filtroAtual === "ok" && produto.quantidade > LIMITE_ESTOQUE_BAIXO);

    return combinaBusca && combinaFiltro;
  });

  if (selectOrdenar.value === "menor") {
    filtrados.sort((a, b) => a.quantidade - b.quantidade);
  } else if (selectOrdenar.value === "maior") {
    filtrados.sort((a, b) => b.quantidade - a.quantidade);
  } else {
    filtrados.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }

  return filtrados;
}

function mostrarProdutos() {
  atualizarResumo();
  mostrarAtencao();
  const visiveis = produtosVisiveis();

  lista.innerHTML = "";
  listaVazia.style.display = visiveis.length === 0 ? "block" : "none";
  listaVazia.textContent = produtos.length === 0
    ? "Nenhum produto cadastrado ainda. Adicione o primeiro ou carregue os exemplos."
    : "Nenhum produto encontrado com essa busca ou filtro.";

  visiveis.forEach((produto) => {
    const indiceReal = produtos.indexOf(produto);
    const baixo = produto.quantidade <= LIMITE_ESTOQUE_BAIXO;

    const item = document.createElement("li");
    item.className = "produto" + (baixo ? " estoque-baixo" : "");

    const info = document.createElement("div");
    info.className = "produto-info";

    const nome = document.createElement("strong");
    nome.textContent = produto.nome;

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = produto.categoria;
    nome.append(tag);

    const codigo = document.createElement("span");
    codigo.textContent = `Código: ${produto.codigo}`;

    const barra = document.createElement("div");
    barra.className = "barra";
    const preenchimento = document.createElement("span");
    // Barra visual: 20 unidades ou mais = barra cheia.
    preenchimento.style.width = `${Math.min(100, (produto.quantidade / 20) * 100)}%`;
    barra.append(preenchimento);

    info.append(nome, codigo, barra);

    if (baixo) {
      const aviso = document.createElement("div");
      aviso.className = "aviso";
      aviso.textContent = produto.quantidade === 0
        ? "⚠ Sem estoque"
        : "⚠ Estoque baixo — hora de repor";
      info.append(aviso);
    }

    const controles = document.createElement("div");
    controles.className = "controles";

    const botaoMenos = document.createElement("button");
    botaoMenos.type = "button";
    botaoMenos.textContent = "−";
    botaoMenos.title = "Dar saída";
    botaoMenos.setAttribute("aria-label", `Dar saída de ${produto.nome}`);
    botaoMenos.addEventListener("click", () => {
      if (produto.quantidade > 0) {
        produto.quantidade -= 1;
        registrarMovimento("saida", `Saída: ${produto.nome} (restam ${produto.quantidade})`);
        salvarProdutos();
        mostrarProdutos();
        if (produto.quantidade <= LIMITE_ESTOQUE_BAIXO) {
          mostrarToast(`⚠ ${produto.nome} entrou em estoque baixo`);
        }
      } else {
        mostrarToast(`${produto.nome} já está sem estoque`);
      }
    });

    const quantidade = document.createElement("span");
    quantidade.className = "quantidade";
    quantidade.textContent = produto.quantidade;

    const botaoMais = document.createElement("button");
    botaoMais.type = "button";
    botaoMais.textContent = "+";
    botaoMais.title = "Dar entrada";
    botaoMais.setAttribute("aria-label", `Dar entrada de ${produto.nome}`);
    botaoMais.addEventListener("click", () => {
      produto.quantidade += 1;
      registrarMovimento("entrada", `Entrada: ${produto.nome} (agora ${produto.quantidade})`);
      salvarProdutos();
      mostrarProdutos();
    });

    const botaoExcluir = document.createElement("button");
    botaoExcluir.type = "button";
    botaoExcluir.className = "excluir";
    botaoExcluir.textContent = "🗑";
    botaoExcluir.title = "Excluir produto";
    botaoExcluir.setAttribute("aria-label", `Excluir ${produto.nome}`);
    botaoExcluir.addEventListener("click", () => {
      registrarMovimento("exclusao", `Excluído: ${produto.nome}`);
      produtos.splice(indiceReal, 1);
      salvarProdutos();
      mostrarProdutos();
      mostrarToast(`${produto.nome} excluído`);
    });

    controles.append(botaoMenos, quantidade, botaoMais, botaoExcluir);
    item.append(info, controles);
    lista.append(item);
  });
}

form.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const nome = inputNome.value.trim();
  produtos.push({
    nome,
    codigo: inputCodigo.value.trim(),
    categoria: inputCategoria.value,
    quantidade: Number(inputQuantidade.value) || 0,
  });

  registrarMovimento("cadastro", `Cadastro: ${nome} (${inputCodigo.value.trim()})`);
  salvarProdutos();
  form.reset();
  inputQuantidade.value = 0;
  mostrarProdutos();
  mostrarToast(`✅ ${nome} adicionado ao estoque`);
  mostrarTela("produtos");
});

inputBusca.addEventListener("input", mostrarProdutos);
selectOrdenar.addEventListener("change", mostrarProdutos);

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".chip").forEach((c) => c.classList.remove("ativo"));
    chip.classList.add("ativo");
    filtroAtual = chip.dataset.filtro;
    mostrarProdutos();
  });
});

botaoExemplos.addEventListener("click", () => {
  const exemplos = [
    { nome: "Filtro de óleo", codigo: "FO-001", categoria: "Peças", quantidade: 18 },
    { nome: "Pastilha de freio", codigo: "PF-014", categoria: "Peças", quantidade: 4 },
    { nome: "Lâmpada H7", codigo: "EL-220", categoria: "Elétrica", quantidade: 32 },
    { nome: "Mangueira hidráulica", codigo: "HI-087", categoria: "Hidráulica", quantidade: 2 },
    { nome: "Chave combinada 13mm", codigo: "FE-013", categoria: "Ferramentas", quantidade: 9 },
  ];

  const codigosExistentes = new Set(produtos.map((p) => p.codigo.toLowerCase()));
  const novos = exemplos.filter((p) => !codigosExistentes.has(p.codigo.toLowerCase()));

  if (novos.length === 0) {
    mostrarToast("Os produtos de exemplo já estão na lista");
    return;
  }

  produtos.push(...novos);
  salvarProdutos();
  mostrarProdutos();
  mostrarToast(`✅ ${novos.length} produtos de exemplo carregados`);
});

function aplicarTema(tema) {
  document.documentElement.dataset.theme = tema;
  botaoTema.textContent = tema === "dark" ? "☀️" : "🌙";
  localStorage.setItem(CHAVE_TEMA, tema);
}

botaoTema.addEventListener("click", () => {
  const atual = document.documentElement.dataset.theme;
  aplicarTema(atual === "dark" ? "light" : "dark");
});

aplicarTema(localStorage.getItem(CHAVE_TEMA) || "light");
mostrarProdutos();
mostrarMovimentacoes();
