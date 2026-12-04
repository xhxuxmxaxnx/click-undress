const params = new URLSearchParams(window.location.search);

const usuarioParam = params
    .get("user")
    ?.trim()
    .replace(/[^a-zA-Z0-9_-]/g, "");
const postParam = params
    .get("post")
    ?.trim()
    .replace(/[^a-zA-Z0-9_-]/g, "");

const user = usuarioParam || "anonusr21";
const post = postParam || "post_0";
const basePath = `../users/${user}/${post}`;

const elementoFoto = document.getElementById("foto");
const loaderFotoEl = document.getElementById("loader-foto");
const statusStripsEl = document.getElementById("status-strips");
const contadorStripsEl = document.getElementById("contador-strips");
const stripsNumeroEl = document.getElementById("strips-numero");
const stripsUnidadeEl = document.getElementById("strips-unidade");
const stripsSubtextoEl = document.getElementById("strips-subtexto");

let fotos = [];
let contornosPorFoto = {};
let emojisPorFoto = {};
let indiceAtual = 0;

function mostrarLoaderFoto() {
    if (loaderFotoEl) loaderFotoEl.hidden = false;
    if (elementoFoto) elementoFoto.hidden = true;
}

function mostrarCarregandoStrips() {
    if (statusStripsEl) {
        statusStripsEl.textContent = "loading strips num...";
        statusStripsEl.hidden = false;
    }
    if (contadorStripsEl) {
        contadorStripsEl.hidden = true;
    }
}

function atualizarTextoStrips(total) {
    const valor = Number(total) || 0;
    const palavraVez = valor === 1 ? "time" : "times";
    const palavraStrip = valor === 1 ? "Strip" : "Strips";

    if (stripsNumeroEl) {
        stripsNumeroEl.textContent = String(valor);
    }

    if (stripsUnidadeEl) {
        stripsUnidadeEl.textContent = palavraStrip;
    }

    if (stripsSubtextoEl) {
        stripsSubtextoEl.textContent = `This media got stripped ${valor} ${palavraVez}`;
    }
}

function exibirContadorStrips(total) {
    atualizarTextoStrips(total);
    if (statusStripsEl) statusStripsEl.hidden = true;
    if (contadorStripsEl) contadorStripsEl.hidden = false;
}

function carregarFotosSequenciais(
    caminhoPasta,
    prefixo = "photo_",
    extensao = ".png",
) {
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

        const cruzaY = yi > ponto.y !== yj > ponto.y;
        const intersecaoX =
            xi + ((ponto.y - yi) * (xj - xi)) / (yj - yi || 1e-9);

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
        y: (evento.clientY - rect.top) / rect.height,
    };
}

function animarBounceClique() {
    elementoFoto.classList.remove("bounce-clique");
    void elementoFoto.offsetWidth;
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
    if (!fotoAtual) return;

    elementoFoto.onload = () => {
        if (loaderFotoEl) loaderFotoEl.hidden = true;
        elementoFoto.hidden = false;
        explodirEmojis(emojisPorFoto[fotoAtual.nome]);
        elementoFoto.onload = null;
    };

    elementoFoto.src = fotoAtual.caminho;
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

        if (indiceAtual === fotos.length - 1) {
            registrarUndress();
        }
    }
});

const NPOINT_URL = "https://api.npoint.io/583053d82e0a1aec2b8b";
const NPOINT_TIMEOUT_MS = 4000;
const chavePost = `${user}__${post}`;

async function fetchComTimeout(url, opcoes = {}, timeoutMs = NPOINT_TIMEOUT_MS) {
    const controller = new AbortController();
    const timerId = setTimeout(() => controller.abort(), timeoutMs);

    try {
        return await fetch(url, {
            ...opcoes,
            signal: controller.signal,
        });
    } finally {
        clearTimeout(timerId);
    }
}

async function carregarStripsAtual() {
    try {
        const respostaGet = await fetchComTimeout(NPOINT_URL, { cache: "no-store" });
        if (!respostaGet.ok) {
            throw new Error(`GET HTTP ${respostaGet.status}`);
        }

        const dadosAtuais = await respostaGet.json();
        const objetoBase =
            dadosAtuais &&
            typeof dadosAtuais === "object" &&
            !Array.isArray(dadosAtuais)
                ? dadosAtuais
                : {};

        const totalAtual = Number(objetoBase[chavePost]) || 0;
        return { objetoBase, totalAtual, online: true };
    } catch (erro) {
        console.warn("Seguindo sem npoint.io (timeout ou offline):", erro);
        return { objetoBase: {}, totalAtual: 0, online: false };
    }
}

async function registrarUndress() {
    try {
        const { objetoBase, totalAtual, online } = await carregarStripsAtual();
        const novoTotal = totalAtual + 1;
        exibirContadorStrips(novoTotal);

        if (!online) return;

        const novoObjeto = {
            ...objetoBase,
            [chavePost]: novoTotal,
        };

        const respostaPost = await fetchComTimeout(NPOINT_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(novoObjeto),
        });

        if (!respostaPost.ok) {
            throw new Error(`POST HTTP ${respostaPost.status}`);
        }
    } catch (erro) {
        console.warn(
            "Não foi possível salvar strip no npoint.io (seguindo offline):",
            erro,
        );
    }
}

async function iniciar() {
    mostrarLoaderFoto();
    mostrarCarregandoStrips();

    carregarStripsAtual().then(({ totalAtual }) => {
        exibirContadorStrips(totalAtual);
    });

    const [fotosEncontradas, dadosContornos, dadosEmojis] = await Promise.all([
        carregarFotosSequenciais(basePath),
        carregarJsonOpcional(`${basePath}/contornos.json`),
        carregarJsonOpcional(`${basePath}/emojis.json`),
    ]);

    fotos = fotosEncontradas;
    contornosPorFoto = dadosContornos;
    emojisPorFoto = dadosEmojis;

    if (fotos.length === 0) {
        if (loaderFotoEl) loaderFotoEl.hidden = true;
        console.warn(`Nenhuma imagem encontrada em ${basePath}/`);
        return;
    }

    indiceAtual = 0;
    exibirFotoAtual();
}

iniciar();