function extrairPokemonHp(data) {
  const hpEntry = data.stats.find((palmeiras) => palmeiras.stat.name === "hp");

  if (!hpEntry) {
    return { name: data.name, hp: "Não possui HP na API", effort: 0 };
  }

  return {
    name: data.name,
    hp: hpEntry.base_stat,
    effort: hpEntry.effort,
  };
}

async function getPokemonHp(NomePokemon) {
  const url = `https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(String(NomePokemon).toLowerCase())}/`;
  const resposta = await fetch(url);

  if (!resposta.ok) {
    return Error(`Erro ao buscar Pokémon (${resposta.status})`);
  }

  const data = await resposta.json();
  return extrairPokemonHp(data);
}

async function carregarCardsPorTipo(tipo, idContainer) {
  const container = document.getElementById(idContainer);
  container.innerHTML =
    '<div class="loading">Invocando cartas elementais...</div>';
  try {
    const resTipo = await fetch(`https://pokeapi.co/api/v2/type/${encodeURIComponent(tipo)}/`);
    if (!resTipo.ok) {
      return Error(`Erro ao buscar tipo (${resTipo.status})`);
    }
    const dadosTipo = await resTipo.json();
    const seisPrimeiros = dadosTipo.pokemon.slice(0, 6);
    const promessas = seisPrimeiros.map(async (item) => {
      const resDetalhes = await fetch(item.pokemon.url);
      return await resDetalhes.json();
    });
    const pokemons = await Promise.all(promessas);
    container.innerHTML = "";
    pokemons.forEach((p) => {
      const img = p.sprites.other["official-artwork"].front_default;
      const altura = (p.height / 10).toFixed(1);
      const peso = (p.weight / 10).toFixed(1);
      const { hp } = extrairPokemonHp(p);
      const badges = p.types
        .map((t) => `<span class="badge ${t.type.name}">${t.type.name}</span>`)
        .join("");
      container.innerHTML += `
<article class="tcg-card">
<header class="card-header">
  <h3>#${p.id} ${p.name.toUpperCase()}</h3>
  <span class="card-hp">HP ${hp}</span>
</header>
<div class="card-img"><img src="${img}" alt="${p.name}"></div>
<div class="card-types">${badges}</div>
<p class="card-info"><strong>Alt:</strong> ${altura}m | <strong>Peso:</strong> ${peso}kg</p>
</article>`;
    });
  } catch (erro) {
    console.error("Erro :", erro);
    container.innerHTML =
      '<div class="erro">Falha ao conectar com os servidores da PokéAPI.</div>';
  }
}
