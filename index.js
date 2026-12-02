const feedEl = document.getElementById("feed");

function sanitizarSegmento(valor) {
  return String(valor || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
}

function redirecionarUrlAntigaSeNecessario() {
  const params = new URLSearchParams(window.location.search);
  const usuarioParam = sanitizarSegmento(params.get("user"));
  const postParam = sanitizarSegmento(params.get("post"));

  if (!usuarioParam && !postParam) {
    return false;
  }

  const userDestino = usuarioParam || "anonusr21";
  const postDestino = postParam || "post_0";
  const destino = `post/post.html?user=${encodeURIComponent(userDestino)}&post=${encodeURIComponent(postDestino)}`;

  window.location.replace(destino);
  return true;
}

function criarCardPost(user, postNome, tituloTexto) {
  const basePost = `users/${user}/${postNome}`;
  const urlDestino = `post/post.html?user=${encodeURIComponent(user)}&post=${encodeURIComponent(postNome)}`;

  const link = document.createElement("a");
  link.className = "card-post";
  link.href = urlDestino;

  const img = document.createElement("img");
  img.src = `${basePost}/photo_0.png`;
  img.alt = tituloTexto;
  img.loading = "lazy";

  img.onerror = () => {
    link.remove();
  };

  const titulo = document.createElement("div");
  titulo.className = "card-titulo";
  titulo.textContent = tituloTexto;

  link.appendChild(img);
  link.appendChild(titulo);
  return link;
}

async function carregarFeed() {
  if (redirecionarUrlAntigaSeNecessario()) {
    return;
  }

  try {
    const resposta = await fetch("posts.json", { cache: "no-store" });
    if (!resposta.ok) {
      throw new Error(`HTTP ${resposta.status}`);
    }

    const dadosUsuarios = await resposta.json();
    if (!Array.isArray(dadosUsuarios) || dadosUsuarios.length === 0) {
      feedEl.textContent = "Nenhum post encontrado.";
      return;
    }

    const fragmento = document.createDocumentFragment();

    dadosUsuarios.forEach((item) => {
      const user = sanitizarSegmento(item.user);
      const quantidade = Math.max(0, Number(item.postsLength) || 0);
      if (!user || quantidade === 0) return;

      for (let i = 0; i < quantidade; i++) {
        const postNome = `post_${i}`;
        const tituloPadrao = `${user} — Post ${i}`;
        fragmento.appendChild(criarCardPost(user, postNome, tituloPadrao));
      }
    });

    feedEl.replaceChildren(fragmento);
  } catch (erro) {
    console.error("Erro ao carregar posts.json:", erro);
    feedEl.textContent = "Erro ao carregar os posts.";
  }
}

carregarFeed();