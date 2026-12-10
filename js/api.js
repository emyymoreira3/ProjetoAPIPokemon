// Extrai o HP e os dados básicos de HP diretamente do objeto recebido da PokéAPI.
async function extrairPokemonHp(data) {
  // Procura o item de estatística cujo nome corresponde ao atributo HP.
  const hpEntry = await data.stats.find((palmeiras) => palmeiras.stat.name === "hp");

  // Mantém o formato de retorno mesmo quando o HP não estiver disponível.
  if (!hpEntry) {
    return { name: data.name, hp: "Não possui HP na API", effort: 0 };
  }

  // Retorna nome, valor base de HP e esforço usado para essa estatística.
  return {
    name: data.name,
    hp: hpEntry.base_stat,
    effort: hpEntry.effort,
  };
}

// Monta a estrutura visual reutilizada pelas cartas de Pokémon.
async function criarHtmlCardPokemon(p) {
  const img = p.sprites.other["official-artwork"].front_default;
  const altura = (p.height / 10).toFixed(1);
  const peso = (p.weight / 10).toFixed(1);
  const { hp } = await extrairPokemonHp(p);
  const badges = p.types
    .map((t) => `<span class="badge ${t.type.name}">${t.type.name}</span>`)
    .join("");

  return `
<article class="tcg-card corDaBordaDaCarta corDeFundoDaCarta" data-pokemon-name="${p.name}">
<header class="card-header">
  <h3>#${p.id} ${p.name.toUpperCase()}</h3>
  <span class="card-hp corDoHP">HP ${hp}</span>
</header>
<div class="card-img corDeFundoDaImagem"><img src="${img}" alt="${p.name}"></div>
<div class="card-types">${badges}</div>
<p class="card-info"><strong>Alt:</strong> ${altura}m | <strong>Peso:</strong> ${peso}kg</p>
</article>`;
}

// Carrega os primeiros seis Pokémon de um tipo e cria suas cartas na página.
async function carregarCardsPorTipo(tipo, idContainer) {
  // Localiza o elemento HTML que receberá as cartas.
  const container = document.getElementById(idContainer);
  // Mostra uma mensagem enquanto a conexão e o carregamento estão em andamento.
  container.innerHTML =
    '<div class="loading corDaBordaDaMensagem">Invocando cartas elementais...</div>';
  try {
    // Busca a lista de Pokémon vinculada ao tipo informado.
    const resTipo = await fetch(`https://pokeapi.co/api/v2/type/${encodeURIComponent(tipo)}/`);
    // Informa falha na busca da coleção caso o servidor responda com erro.
    if (!resTipo.ok) {
      throw new Error(`Erro ao buscar tipo (${resTipo.status})`);
    }
    // Converte a resposta do tipo para dados utilizáveis.
    const dadosTipo = await resTipo.json();
    // Seleciona somente os seis primeiros resultados da lista do tipo.
    const seisPrimeiros = dadosTipo.pokemon.slice(0, 102500);
    // Cria uma requisição individual para obter os detalhes de cada Pokémon.
    const promessas = seisPrimeiros.map(async (item) => {
      const resDetalhes = await fetch(item.pokemon.url);
      // Interrompe o processo se os detalhes de algum Pokémon não forem encontrados.
      if (!resDetalhes.ok) {
        throw new Error(`Erro ao buscar Pokémon (${resDetalhes.status})`);
      }
      // Retorna os detalhes já convertidos de JSON.
      return await resDetalhes.json();
    });
    // Aguarda todas as requisições de detalhes serem concluídas.
    const pokemons = await Promise.all(promessas);
    // Aguarda as cartas serem montadas antes de inserir o HTML.
    const cartas = await Promise.all(pokemons.map(criarHtmlCardPokemon));
    container.innerHTML = cartas.join("");
  } catch (erro) {
    // Registra detalhes técnicos no console para ajudar na depuração.
    console.error("Erro :", erro);
    // Substitui as cartas por uma mensagem amigável em caso de falha geral.
    container.innerHTML =
      '<div class="erro corDaBordaDaMensagem">Falha ao conectar com os servidores da PokéAPI.</div>';
  }
}

// Sorteia até seis Pokémon distintos da coleção do tipo informado.
async function sortearCardsPorTipo(tipo, idContainer, botao) {
  const container = document.getElementById(idContainer);
  const textoOriginal = botao.textContent;
  const nomesExibidos =  Set(
    Array.from(container.querySelectorAll(".tcg-card"), (card) => card.dataset.pokemonName)
  );
  botao.disabled = true;
  botao.textContent = "Sorteando...";
  container.innerHTML =
    '<div class="loading corDaBordaDaMensagem">Sorteando Pokémon...</div>';

  try {
    const resTipo = await fetch(
      `https://pokeapi.co/api/v2/type/${encodeURIComponent(tipo)}/`
    );
    if (!resTipo.ok) {
      return Error(`Erro ao buscar tipo (${resTipo.status})`);
    }

    const dadosTipo = await resTipo.json();
    const pokemonsDisponiveis = dadosTipo.pokemon.map((item) => item.pokemon);
    const alternativas = pokemonsDisponiveis.filter(
      (pokemon) => !nomesExibidos.has(pokemon.name)
    );
    const poolSorteio =
      alternativas.length >= 6 ? alternativas : pokemonsDisponiveis;

    for (let i = poolSorteio.length - 1; i > 0; i -= 1) {
      const indiceAleatorio = Math.floor(Math.random() * (i + 1));
      [poolSorteio[i], poolSorteio[indiceAleatorio]] = [
        poolSorteio[indiceAleatorio],
        poolSorteio[i],
      ];
    }

    const selecionados = poolSorteio.slice(0, 6);
    if (selecionados.length === 0) {
      throw new Error(`Nenhum Pokémon encontrado para o tipo ${tipo}`);
    }

    const pokemons = await Promise.all(
      selecionados.map(async (pokemon) => {
        const resDetalhes = await fetch(pokemon.url);
        if (!resDetalhes.ok) {
          throw new Error(`Erro ao buscar Pokémon (${resDetalhes.status})`);
        }
        return resDetalhes.json();
      })
    );
    const cartas = await Promise.all(pokemons.map(criarHtmlCardPokemon));
    container.innerHTML = cartas.join("");
  } catch (erro) {
    console.error("Erro ao sortear Pokémon:", erro);
    container.innerHTML =
      '<div class="erro corDaBordaDaMensagem">Falha ao sortear Pokémon. Tente novamente.</div>';
  } finally {
    botao.disabled = false;
    botao.textContent = textoOriginal;
  }
}

