const params = new URLSearchParams(window.location.search);
const usuarioParam = params.get("user")?.trim();
const user = usuarioParam || "";
const basePath = `users/${user}`;
const elementoFoto = document.getElementById("foto");

let fotos = [];
let contornosPorFoto = {};
let emojisPorFoto = {};
let indiceAtual = 0;

function carregarFotosSequenciais(caminhoPasta, prefixo = "photo_", extensao = ".png") {
    return new Promise((resolve) => {
        const encontradas = [];
        let n = 0;

        function tentarProxima() {
            const nomeArquivo = `${prefixo}${n}${extensao}`;
            const caminho = `${caminhoPasta}/${nomeArquivo}`;
            const testeImg = new Image();

            testeImg.onload = () => {
                encontradas.push({ nome: nomeArquivo, caminho });
                n++;
                tentarProxima();
            };

            testeImg.onerror = () => {
                resolve(encontradas);
            };

            testeImg.src = caminho;
        }

        tentarProxima();
    });
}

async function carregarJsonOpcional(url) {
    try {
        const resposta = await fetch(url);
        if (!resposta.ok) {
            return {};
        }
        return await resposta.json();
    } catch (erro) {
        console.warn(`Não foi possível carregar ${url}:`, erro);
        return {};
    }
}

function pontoDentroPoligono(ponto, poligono) {
    if (!Array.isArray(poligono) || poligono.length < 3) return false;

    let dentro = false;
    for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
        const xi = poligono[i].x;
        const yi = poligono[i].y;
        const xj = poligono[j].x;
        const yj = poligono[j].y;

        const cruzaY = (yi > ponto.y) !== (yj > ponto.y);
        const intersecaoX = xi + ((ponto.y - yi) * (xj - xi)) / (yj - yi || 1e-9);

        if (cruzaY && ponto.x < intersecaoX) {
            dentro = !dentro;
        }
    }

    return dentro;
}

function obterPontoNormalizado(evento, elemento) {
    const rect = elemento.getBoundingClientRect();
    return {
        x: (evento.clientX - rect.left) / rect.width,
        y: (evento.clientY - rect.top) / rect.height
    };
}

function animarBounceClique() {
    elementoFoto.classList.remove("bounce-clique");
    void elementoFoto.offsetWidth; // Reinicia a animação em cliques rápidos
    elementoFoto.classList.add("bounce-clique");
}

function explodirEmojis(listaEmojis, quantidadePorEmoji = 4) {
    if (!Array.isArray(listaEmojis) || listaEmojis.length === 0) return;

    const rect = elementoFoto.getBoundingClientRect();
    const origemX = rect.left + rect.width / 2;
    const origemY = rect.top + rect.height / 2;

    listaEmojis.forEach((emoji) => {
        for (let i = 0; i < quantidadePorEmoji; i++) {
            const particula = document.createElement("span");
            particula.className = "emoji-particula";
            particula.textContent = emoji;

            const offsetX = (Math.random() - 0.5) * (rect.width * 0.3);
            const offsetY = (Math.random() - 0.5) * (rect.height * 0.3);
            particula.style.left = `${origemX + offsetX}px`;
            particula.style.top = `${origemY + offsetY}px`;

            const angulo = Math.random() * Math.PI * 2;
            const distancia = 90 + Math.random() * 140;
            const dx = Math.cos(angulo) * distancia;
            const dy = Math.sin(angulo) * distancia - 30;
            const rot = (Math.random() - 0.5) * 90;

            particula.style.setProperty("--dx", `${dx.toFixed(1)}px`);
            particula.style.setProperty("--dy", `${dy.toFixed(1)}px`);
            particula.style.setProperty("--rot", `${rot.toFixed(1)}deg`);
            particula.style.fontSize = `${22 + Math.floor(Math.random() * 14)}px`;

            document.body.appendChild(particula);

            particula.addEventListener("animationend", () => {
                particula.remove();
            });
        }
    });
}

function exibirFotoAtual() {
    const fotoAtual = fotos[indiceAtual];
    elementoFoto.src = fotoAtual.caminho;

    elementoFoto.onload = () => {
        explodirEmojis(emojisPorFoto[fotoAtual.nome]);
        elementoFoto.onload = null;
    };
}

elementoFoto.addEventListener("click", (evento) => {
    if (fotos.length === 0) return;

    const fotoAtual = fotos[indiceAtual];
    const contornoAtual = contornosPorFoto[fotoAtual.nome];
    const cliqueNorm = obterPontoNormalizado(evento, elementoFoto);

    if (contornoAtual && !pontoDentroPoligono(cliqueNorm, contornoAtual)) {
        return;
    }

    animarBounceClique();

    if (indiceAtual < fotos.length - 1) {
        indiceAtual++;
        exibirFotoAtual();
    }
});

async function iniciar() {
    const [fotosEncontradas, dadosContornos, dadosEmojis] = await Promise.all([
        carregarFotosSequenciais(basePath),
        carregarJsonOpcional(`${basePath}/contornos.json`),
        carregarJsonOpcional(`${basePath}/emojis.json`)
    ]);

    fotos = fotosEncontradas;
    contornosPorFoto = dadosContornos;
    emojisPorFoto = dadosEmojis;

    if (fotos.length === 0) {
        console.warn(`Nenhuma imagem encontrada em ${basePath}/`);
        return;
    }

    indiceAtual = 0;
    exibirFotoAtual();
}

iniciar();