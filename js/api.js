
// Extrai o HP do Pokémon.
function extrairPokemonHp(data) {
  const hpEntry = data.stats.find(
    (stat) => stat.stat.name === "hp"
  );

  if (!hpEntry) {
    return "Não possui HP na API";
  }

  return hpEntry.base_stat;
}

// Monta a estrutura visual das cartas de Pokémon.
function criarHtmlCardPokemon(p) {
  const img = p.sprites.other["official-artwork"].front_default; // Imagem oficial do Pokémon
  const altura = (p.height / 10).toFixed(1);
  const peso = (p.weight / 10).toFixed(1);
  const hp = extrairPokemonHp(p);

  const badges = p.types
    .map((t) => `<span class="badge ${t.type.name}">${t.type.name}</span>`)
    .join("");

  return `
    <article class="tcg-card corDaBordaDaCarta corDeFundoDaCarta">
      <header class="card-header">
        <h3>#${p.id} ${p.name.toUpperCase()}</h3>
        <span class="card-hp corDoHP">HP ${hp}</span>
      </header>

      <div class="card-img corDeFundoDaImagem">
        <img src="${img}" alt="${p.name}">
      </div>

      <div class="card-types">${badges}</div>

      <p class="card-info">
        <strong>Alt:</strong> ${altura}m |
        <strong>Peso:</strong> ${peso}kg
      </p>
    </article>`;
}

// Carrega os seis primeiros Pokémon de um tipo.
async function carregarCardsPorTipo(tipo, idContainer) {

  const container = document.getElementById(idContainer);

  if (!container) {
    console.error("Container não encontrado:", idContainer);
    return;
  }

  container.innerHTML =
    '<div class="loading corDaBordaDaMensagem">Invocando cartas elementais...</div>';

  try {
    // Busca os Pokémon do tipo informado.
    const resTipo = await fetch(
      `https://pokeapi.co/api/v2/type/${(tipo)}/`
    );

    if (!resTipo.ok) {
      return Error(`Erro ao buscar tipo (${resTipo.status})`);
    }

    const dadosTipo = await resTipo.json();

    // Seleciona somente os seis primeiros Pokémon.
    const seisPrimeiros = dadosTipo.pokemon.slice(0, 6);

    // Busca os detalhes de cada Pokémon.
    const promessas = seisPrimeiros.map(async (item) => {
      const resDetalhes = await fetch(item.pokemon.url);

      if (!resDetalhes.ok) {
        return Error(`Erro ao buscar Pokémon (${resDetalhes.status})`);
      }

      return resDetalhes.json();
    });

    const pokemons = await Promise.all(promessas);

    // Cria as cartas e coloca na página.
    const cartas = pokemons.map(criarHtmlCardPokemon);

    container.innerHTML = cartas.join("");

  } catch (erro) {
    console.error("Erro:", erro);

    container.innerHTML =
      '<div class="erro corDaBordaDaMensagem">Falha ao conectar com os servidores da PokéAPI.</div>';
  }
}
