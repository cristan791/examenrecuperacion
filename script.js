const API_BASE = 'https://pokeapi.co/api/v2';
const LIMIT = 20;
let offset = 0;
let pokemons = [];
let currentType = 'all';
let sortBy = 'id';
let showOnlyFavs = false;

const grid = document.getElementById('pokemonGrid');
const status = document.getElementById('status');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const pageInfo = document.getElementById('pageInfo');
const typeSelect = document.getElementById('typeSelect');
const sortSelect = document.getElementById('sortSelect');
const searchInput = document.getElementById('search');
const showFavsBtn = document.getElementById('showFavs');
const backdrop = document.getElementById('backdrop');
const modalContent = document.getElementById('modalContent');
const closeModal = document.getElementById('closeModal');

const LS_KEY = 'pokedex_favs_v1';

function getFavs(){
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); }
  catch(e){ return []; }
}

function toggleFav(id){
  const favs = getFavs();
  const i = favs.indexOf(id);
  if(i >= 0) favs.splice(i,1);
  else favs.push(id);
  localStorage.setItem(LS_KEY, JSON.stringify(favs));
  render();
}

async function loadTypes(){
  try{
    const res = await fetch(`${API_BASE}/type`);
    const j = await res.json();
    j.results.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.name;
      opt.textContent = t.name;
      typeSelect.appendChild(opt);
    });
  } catch(e){ console.error(e); }
}

async function loadPage(){
  status.textContent = 'Cargando pokémon...';
  grid.innerHTML = '';

  try{
    if(currentType === 'all'){
      const url = `${API_BASE}/pokemon?limit=${LIMIT}&offset=${offset}`;
      const res = await fetch(url);
      const data = await res.json();

      const details = await Promise.all(
        data.results.map(r => fetch(r.url).then(x => x.json()))
      );

      pokemons = details;
    } else {
      const res = await fetch(`${API_BASE}/type/${currentType}`);
      const data = await res.json();
      const slice = data.pokemon.slice(offset, offset + LIMIT).map(p => p.pokemon);

      const details = await Promise.all(
        slice.map(r => fetch(r.url).then(x => x.json()))
      );

      pokemons = details;
    }

    status.textContent = 'Mostrando resultados';
    render();

  } catch(err){
    console.error(err);
    status.textContent = 'Error al cargar.';
  }
}

function render(){
  grid.innerHTML = '';
  const favs = getFavs();
  let list = pokemons.slice();
  const q = searchInput.value.trim().toLowerCase();

  if(q){
    list = list.filter(p => p.name.includes(q) || String(p.id) === q);
  }

  if(showOnlyFavs){
    list = list.filter(p => favs.includes(p.id));
  }

  if(sortBy === 'name') list.sort((a,b)=>a.name.localeCompare(b.name));
  else list.sort((a,b)=>a.id - b.id);

  pageInfo.textContent = `offset ${offset} — items ${list.length}`;

  if(list.length === 0){
    grid.innerHTML = '<div class="small">Sin resultados</div>';
    return;
  }

  for(const p of list){
    const card = document.createElement('article');
    card.className = 'card';

    const img = document.createElement('img');
    img.className='thumb';
    img.alt = p.name;
    img.src = p.sprites?.other?.['official-artwork']?.front_default || p.sprites?.front_default || '';

    const title = document.createElement('div');
    title.innerHTML = `<strong>#${p.id}</strong> ${p.name}`;

    const types = document.createElement('div');
    types.className='types';
    p.types.forEach(t=>{
      const sp = document.createElement('span');
      sp.className='type';
      sp.textContent = t.type.name;
      types.appendChild(sp);
    });

    const meta = document.createElement('div');
    meta.className='meta';
    meta.textContent = `HP: ${p.stats.find(s=>s.stat.name==='hp')?.base_stat || '-'} — Ataque: ${p.stats.find(s=>s.stat.name==='attack')?.base_stat || '-'}`;

    const btns = document.createElement('div');
    btns.style.display='flex';
    btns.style.gap='8px';

    const detailsBtn = document.createElement('button');
    detailsBtn.textContent = 'Detalles';
    detailsBtn.onclick = ()=>openModal(p);

    const favBtn = document.createElement('button');
    favBtn.className='fav';
    favBtn.innerHTML = favs.includes(p.id) ? '★' : '☆';
    favBtn.onclick = ()=>toggleFav(p.id);

    btns.appendChild(detailsBtn);
    btns.appendChild(favBtn);

    card.appendChild(img);
    card.appendChild(title);
    card.appendChild(types);
    card.appendChild(meta);
    card.appendChild(btns);

    grid.appendChild(card);
  }
}

function openModal(p){
  backdrop.style.display='flex';
  backdrop.setAttribute('aria-hidden','false');

  modalContent.innerHTML = `
    <h2>#${p.id} ${p.name}</h2>
    <img src="${p.sprites?.other?.['official-artwork']?.front_default || p.sprites?.front_default || ''}" style="width:160px">
    <p><strong>Tipos:</strong> ${p.types.map(t=>t.type.name).join(', ')}</p>
    <p><strong>Altura:</strong> ${p.height} — <strong>Peso:</strong> ${p.weight}</p>
    <p><strong>Habilidades:</strong> ${p.abilities.map(a=>a.ability.name).join(', ')}</p>
    <h3>Stats</h3>
    <ul>${p.stats.map(s=>`<li>${s.stat.name}: ${s.base_stat}</li>`).join('')}</ul>
  `;
}

prevBtn.onclick = ()=>{
  if(offset - LIMIT >= 0){
    offset -= LIMIT;
    loadPage();
  }
};

nextBtn.onclick = ()=>{
  offset += LIMIT;
  loadPage();
};

typeSelect.onchange = ()=>{
  currentType = typeSelect.value;
  offset = 0;
  loadPage();
};

sortSelect.onchange = ()=>{
  sortBy = sortSelect.value;
  render();
};

searchInput.oninput = ()=>{
  offset = 0;
  render();
};

showFavsBtn.onclick = ()=>{
  showOnlyFavs = !showOnlyFavs;
  showFavsBtn.textContent = showOnlyFavs ? 'Mostrar todos' : 'Favoritos';
  render();
};

backdrop.onclick = (e)=>{
  if(e.target === backdrop) close();
};

closeModal.onclick = close;

document.addEventListener('keydown', e=>{
  if(e.key === 'Escape') close();
});

function close(){
  backdrop.style.display='none';
  backdrop.setAttribute('aria-hidden','true');
}

(async function(){
  await loadTypes();
  await loadPage();
})();
