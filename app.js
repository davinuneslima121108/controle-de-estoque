const form = document.getElementById("form-produto");
const inputNome = document.getElementById("nome");
const inputCodigo = document.getElementById("codigo");
const inputQuantidade = document.getElementById("quantidade");
const inputBusca = document.getElementById("busca");
const lista = document.getElementById("lista-produtos");
const listaVazia = document.getElementById("lista-vazia");

const LIMITE_ESTOQUE_BAIXO = 5;
const CHAVE_SALVA = "controle-estoque-produtos";

// Estado do projeto: a lista de produtos que aparece na tela.
let produtos = carregarProdutos();

function carregarProdutos() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_SALVA)) || [];
  } catch {
    return [];
  }
}

function salvarProdutos() {
  localStorage.setItem(CHAVE_SALVA, JSON.stringify(produtos));
}

function mostrarProdutos() {
  const termo = inputBusca.value.trim().toLowerCase();
  const visiveis = produtos.filter((produto) => {
    return (
      produto.nome.toLowerCase().includes(termo) ||
      produto.codigo.toLowerCase().includes(termo)
    );
  });

  lista.innerHTML = "";
  listaVazia.style.display = visiveis.length === 0 ? "block" : "none";
  listaVazia.textContent = produtos.length === 0
    ? "Nenhum produto cadastrado ainda."
    : "Nenhum produto encontrado nessa busca.";

  visiveis.forEach((produto) => {
    const item = document.createElement("li");
    item.className = "produto";
    if (produto.quantidade <= LIMITE_ESTOQUE_BAIXO) {
      item.classList.add("estoque-baixo");
    }

    const info = document.createElement("div");
    info.className = "produto-info";

    const nome = document.createElement("strong");
    nome.textContent = produto.nome;

    const codigo = document.createElement("span");
    codigo.textContent = `Código: ${produto.codigo}`;

    info.append(nome, codigo);

    if (produto.quantidade <= LIMITE_ESTOQUE_BAIXO) {
      const aviso = document.createElement("div");
      aviso.className = "aviso";
      aviso.textContent = "⚠ Estoque baixo";
      info.append(aviso);
    }

    const controles = document.createElement("div");
    controles.className = "controles";

    const botaoMenos = document.createElement("button");
    botaoMenos.type = "button";
    botaoMenos.textContent = "−";
    botaoMenos.setAttribute("aria-label", `Dar saída de ${produto.nome}`);
    botaoMenos.addEventListener("click", () => {
      if (produto.quantidade > 0) {
        produto.quantidade -= 1;
        salvarProdutos();
        mostrarProdutos();
      }
    });

    const quantidade = document.createElement("span");
    quantidade.className = "quantidade";
    quantidade.textContent = produto.quantidade;

    const botaoMais = document.createElement("button");
    botaoMais.type = "button";
    botaoMais.textContent = "+";
    botaoMais.setAttribute("aria-label", `Dar entrada de ${produto.nome}`);
    botaoMais.addEventListener("click", () => {
      produto.quantidade += 1;
      salvarProdutos();
      mostrarProdutos();
    });

    controles.append(botaoMenos, quantidade, botaoMais);
    item.append(info, controles);
    lista.append(item);
  });
}

form.addEventListener("submit", (evento) => {
  evento.preventDefault();

  produtos.push({
    nome: inputNome.value.trim(),
    codigo: inputCodigo.value.trim(),
    quantidade: Number(inputQuantidade.value) || 0,
  });

  salvarProdutos();
  form.reset();
  inputQuantidade.value = 0;
  mostrarProdutos();
  inputNome.focus();
});

inputBusca.addEventListener("input", mostrarProdutos);

mostrarProdutos();
