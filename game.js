/* =========================================================
   PÊNALTI RELÂMPAGO - Lógica do Jogo
   Autora: Emanuelly Feriato (Turma 9C - Matemática)
   ========================================================= */

// Opções de personalização dos jogadores e da bola
const OPCOES_CABELO = [
  { nome: "Curto Preto", cor: "#1e293b", estilo: "curto" },
  { nome: "Moicano Azul", cor: "#3b82f6", estilo: "moicano" },
  { nome: "Black Power", cor: "#451a03", estilo: "black" },
  { nome: "Loiro Tigela", cor: "#facc15", estilo: "curto" },
  { nome: "Coque Roxo", cor: "#a855f7", estilo: "coque" }
];

const OPCOES_UNIFORME = [
  { nome: "Verde Brasil", camisa: "#16a34a", calcao: "#1d4ed8" },
  { nome: "Vermelho Fogo", camisa: "#dc2626", calcao: "#0f172a" },
  { nome: "Azul Celeste", camisa: "#0284c7", calcao: "#f8fafc" },
  { nome: "Roxo Relâmpago", camisa: "#7e22ce", calcao: "#facc15" },
  { nome: "Preto Noturno", camisa: "#1e293b", calcao: "#22c55e" }
];

const OPCOES_CHUTEIRA = [
  { nome: "Neon", cor: "#a3e635" },
  { nome: "Dourada", cor: "#f59e0b" },
  { nome: "Rosa Choque", cor: "#ec4899" },
  { nome: "Branca Clássica", cor: "#f8fafc" }
];

const OPCOES_LUVA = [
  { nome: "Laranja Pro", cor: "#f97316" },
  { nome: "Ciano Elétrico", cor: "#06b6d4" },
  { nome: "Verde Limão", cor: "#84cc16" },
  { nome: "Vermelha", cor: "#ef4444" }
];

const OPCOES_BOLA = [
  { nome: "Clássica", fundo: "#ffffff", detalhe: "#0f172a" },
  { nome: "Ouro", fundo: "#facc15", detalhe: "#854d0e" },
  { nome: "Estelar", fundo: "#38bdf8", detalhe: "#1e3a8a" },
  { nome: "Fogo", fundo: "#f97316", detalhe: "#7f1d1d" }
];

// Estado geral da partida
const estado = {
  modo: "robo",
  somAtivo: true,
  tempoInicio: 0,
  visualJ1: { cabelo: 0, uniforme: 0, chuteira: 0, luva: 0 },
  visualJ2: { cabelo: 1, uniforme: 1, chuteira: 1, luva: 1 },
  bolaSelecionada: 0,

  // Controle das cobranças
  cobrancaAtual: 1,
  emAlternadas: false,
  golsJ1: 0,
  golsJ2: 0,
  historicoJ1: [],
  historicoJ2: [],
  acertosContaJ1: 0,
  totalTentativasJ1: 0,

  // Dados da rodada atual
  quemChuta: 1,
  contaAtual: null,
  jogadaEncerrada: false,
  timerRobo: null,
  ultimoCliqueJ1: null,
  ultimoCliqueJ2: null
};

// Contexto de áudio para efeitos sonoros simples sem precisar de arquivos externos
let contextoAudio = null;

function tocarSom(tipo) {
  if (!estado.somAtivo) return;
  try {
    if (!contextoAudio) {
      contextoAudio = new (window.AudioContext || window.webkitAudioContext)();
    }
    const oscilador = contextoAudio.createOscillator();
    const ganho = contextoAudio.createGain();
    oscilador.connect(ganho);
    ganho.connect(contextoAudio.destination);

    const agora = contextoAudio.currentTime;
    if (tipo === "gol") {
      oscilador.type = "triangle";
      oscilador.frequency.setValueAtTime(440, agora);
      oscilador.frequency.exponentialRampToValueAtTime(880, agora + 0.35);
      ganho.gain.setValueAtTime(0.2, agora);
      ganho.gain.exponentialRampToValueAtTime(0.01, agora + 0.4);
      oscilador.start(agora);
      oscilador.stop(agora + 0.4);
    } else if (tipo === "vaia") {
      oscilador.type = "sawtooth";
      oscilador.frequency.setValueAtTime(220, agora);
      oscilador.frequency.linearRampToValueAtTime(130, agora + 0.45);
      ganho.gain.setValueAtTime(0.15, agora);
      ganho.gain.exponentialRampToValueAtTime(0.01, agora + 0.45);
      oscilador.start(agora);
      oscilador.stop(agora + 0.45);
    } else {
      oscilador.type = "sine";
      oscilador.frequency.setValueAtTime(520, agora);
      ganho.gain.setValueAtTime(0.1, agora);
      ganho.gain.exponentialRampToValueAtTime(0.01, agora + 0.12);
      oscilador.start(agora);
      oscilador.stop(agora + 0.12);
    }
  } catch (e) {
    // Ignora caso o navegador bloqueie áudio antes de interação
  }
}

// Desenha o bonequinho SVG personalizado (usado na prévia e no campo)
function gerarSvgJogador(visual, mostrarLuvas) {
  const cabelo = OPCOES_CABELO[visual.cabelo];
  const uniforme = OPCOES_UNIFORME[visual.uniforme];
  const chuteira = OPCOES_CHUTEIRA[visual.chuteira];
  const luva = OPCOES_LUVA[visual.luva];

  let desenhoCabelo = `<path d="M26 22 Q40 8 54 22 Z" fill="${cabelo.cor}" />`;
  if (cabelo.estilo === "moicano") {
    desenhoCabelo = `<polygon points="36,6 44,6 42,20 38,20" fill="${cabelo.cor}" />`;
  } else if (cabelo.estilo === "black") {
    desenhoCabelo = `<circle cx="40" cy="20" r="16" fill="${cabelo.cor}" />`;
  } else if (cabelo.estilo === "coque") {
    desenhoCabelo = `<circle cx="40" cy="10" r="7" fill="${cabelo.cor}" /><path d="M26 22 Q40 10 54 22 Z" fill="${cabelo.cor}" />`;
  }

  const corMao = mostrarLuvas ? luva.cor : "#f1c27d";

  return `
    <svg width="76" height="100" viewBox="0 0 80 105" xmlns="http://www.w3.org/2000/svg">
      <!-- Cabeça e Cabelo -->
      ${desenhoCabelo}
      <circle cx="40" cy="25" r="12" fill="#f1c27d" />
      <circle cx="36" cy="24" r="1.8" fill="#0f172a" />
      <circle cx="44" cy="24" r="1.8" fill="#0f172a" />
      <!-- Camisa -->
      <rect x="24" y="38" width="32" height="28" rx="6" fill="${uniforme.camisa}" />
      <!-- Braços e Luvas/Mãos -->
      <rect x="13" y="40" width="9" height="20" rx="4" fill="${uniforme.camisa}" />
      <rect x="58" y="40" width="9" height="20" rx="4" fill="${uniforme.camisa}" />
      <circle cx="17" cy="62" r="5.5" fill="${corMao}" />
      <circle cx="63" cy="62" r="5.5" fill="${corMao}" />
      <!-- Calção -->
      <rect x="25" y="65" width="30" height="15" rx="3" fill="${uniforme.calcao}" />
      <!-- Pernas -->
      <rect x="27" y="80" width="9" height="14" fill="#f1c27d" />
      <rect x="44" y="80" width="9" height="14" fill="#f1c27d" />
      <!-- Chuteiras -->
      <rect x="23" y="92" width="15" height="7" rx="3" fill="${chuteira.cor}" />
      <rect x="42" y="92" width="15" height="7" rx="3" fill="${chuteira.cor}" />
    </svg>
  `;
}

// Desenha a bola SVG personalizada
function gerarSvgBola(indiceBola, tamanho) {
  const bola = OPCOES_BOLA[indiceBola];
  return `
    <svg width="${tamanho}" height="${tamanho}" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
      <circle cx="20" cy="20" r="18" fill="${bola.fundo}" stroke="#0f172a" stroke-width="2" />
      <polygon points="20,10 28,16 25,25 15,25 12,16" fill="${bola.detalhe}" />
    </svg>
  `;
}

// Atualiza as prévias na tela inicial
function atualizarPrevias() {
  document.getElementById("previa-j1").innerHTML = gerarSvgJogador(estado.visualJ1, true);
  document.getElementById("previa-j2").innerHTML = gerarSvgJogador(estado.visualJ2, true);
  document.getElementById("previa-bola").innerHTML = gerarSvgBola(estado.bolaSelecionada, 54);
}

// Gera uma conta de matemática com dificuldade crescente conforme a rodada
function gerarContaMatematica(numeroCobranca) {
  const nivel = numeroCobranca <= 3 ? 1 : numeroCobranca <= 7 ? 2 : 3;
  const operacoes = ["+", "-", "×", "÷"];
  const operacao = operacoes[Math.floor(Math.random() * operacoes.length)];

  let a = 0;
  let b = 0;
  let respostaCerta = 0;
  let explicacao = "";

  if (operacao === "+") {
    a = nivel === 1 ? aleatorio(5, 20) : nivel === 2 ? aleatorio(15, 45) : aleatorio(35, 85);
    b = nivel === 1 ? aleatorio(4, 15) : nivel === 2 ? aleatorio(12, 35) : aleatorio(25, 65);
    respostaCerta = a + b;
    explicacao = `Somando ${a} + ${b}, chegamos exatamente em ${respostaCerta}.`;
  } else if (operacao === "-") {
    b = nivel === 1 ? aleatorio(3, 15) : nivel === 2 ? aleatorio(10, 30) : aleatorio(20, 55);
    respostaCerta = nivel === 1 ? aleatorio(4, 18) : nivel === 2 ? aleatorio(12, 35) : aleatorio(18, 60);
    a = b + respostaCerta;
    explicacao = `Subtraindo ${b} de ${a} (${a} - ${b}), sobram ${respostaCerta}.`;
  } else if (operacao === "×") {
    a = nivel === 1 ? aleatorio(2, 6) : nivel === 2 ? aleatorio(4, 9) : aleatorio(6, 12);
    b = nivel === 1 ? aleatorio(2, 7) : nivel === 2 ? aleatorio(5, 9) : aleatorio(6, 12);
    respostaCerta = a * b;
    explicacao = `Multiplicando ${a} vezes ${b}, o resultado é ${respostaCerta}.`;
  } else {
    b = nivel === 1 ? aleatorio(2, 5) : nivel === 2 ? aleatorio(3, 8) : aleatorio(4, 11);
    respostaCerta = nivel === 1 ? aleatorio(2, 6) : nivel === 2 ? aleatorio(4, 9) : aleatorio(6, 12);
    a = b * respostaCerta;
    explicacao = `Dividindo ${a} por ${b}, encontramos ${respostaCerta} (pois ${b} × ${respostaCerta} = ${a}).`;
  }

  const opcoes = new Set([respostaCerta]);
  while (opcoes.size < 4) {
    const variacao = aleatorio(-6, 6);
    const candidata = respostaCerta + variacao;
    if (candidata > 0 && candidata !== respostaCerta) {
      opcoes.add(candidata);
    }
  }

  const listaOpcoes = Array.from(opcoes).sort(() => Math.random() - 0.5);

  return {
    texto: `${a} ${operacao} ${b} = ?`,
    correta: respostaCerta,
    opcoes: listaOpcoes,
    explicacao: explicacao
  };
}

function aleatorio(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Inicia uma nova partida completa
function iniciarPartida() {
  tocarSom("clique");
  estado.tempoInicio = Date.now();
  estado.cobrancaAtual = 1;
  estado.emAlternadas = false;
  estado.golsJ1 = 0;
  estado.golsJ2 = 0;
  estado.historicoJ1 = [];
  estado.historicoJ2 = [];
  estado.acertosContaJ1 = 0;
  estado.totalTentativasJ1 = 0;

  document.getElementById("nome-placar-j1").textContent = "Jogador 1";
  document.getElementById("nome-placar-j2").textContent = estado.modo === "robo" ? "Robô" : "Jogador 2";

  const areaRespostas = document.getElementById("area-respostas");
  const painelJ2 = document.getElementById("painel-botoes-j2");
  if (estado.modo === "robo") {
    areaRespostas.classList.add("um-jogador");
    painelJ2.classList.add("escondido");
  } else {
    areaRespostas.classList.remove("um-jogador");
    painelJ2.classList.remove("escondido");
  }

  mostrarTela("tela-jogo");
  prepararCobranca();
}

// Prepara cada cobrança de pênalti
function prepararCobranca() {
  clearTimeout(estado.timerRobo);
  estado.jogadaEncerrada = false;
  estado.ultimoCliqueJ1 = null;
  estado.ultimoCliqueJ2 = null;

  estado.quemChuta = estado.cobrancaAtual % 2 === 1 ? 1 : 2;

  const numeroPar = Math.ceil(estado.cobrancaAtual / 2);
  const textoRodada = estado.emAlternadas
    ? `Alternadas • Cobrança ${numeroPar}`
    : `Cobrança ${numeroPar} de 5`;

  document.getElementById("indicador-rodada").textContent = textoRodada;

  const nomeBatedor = estado.quemChuta === 1 ? "Jogador 1" : (estado.modo === "robo" ? "Robô" : "Jogador 2");
  const nomeGoleiro = estado.quemChuta === 1 ? (estado.modo === "robo" ? "Robô" : "Jogador 2") : "Jogador 1";
  document.getElementById("papel-turno").textContent = `${nomeBatedor} Chuta • ${nomeGoleiro} Defende`;

  const visualBatedor = estado.quemChuta === 1 ? estado.visualJ1 : estado.visualJ2;
  const visualGoleiro = estado.quemChuta === 1 ? estado.visualJ2 : estado.visualJ1;

  const elGoleiro = document.getElementById("boneco-goleiro");
  const elBatedor = document.getElementById("boneco-batedor");
  const elBola = document.getElementById("bola-campo");

  elGoleiro.innerHTML = gerarSvgJogador(visualGoleiro, true);
  elBatedor.innerHTML = gerarSvgJogador(visualBatedor, false);
  elBola.innerHTML = gerarSvgBola(estado.bolaSelecionada, 24);

  elGoleiro.style.left = "50%";
  elGoleiro.style.transform = "translateX(-50%) scale(0.75)";
  elBola.style.bottom = "22px";
  elBola.style.left = "50%";
  elBola.style.transform = "translateX(-50%) scale(1)";

  const balao = document.getElementById("balao-torcida");
  const torcida = document.getElementById("torcida-faixa");
  torcida.classList.remove("torcida-agitada");
  balao.textContent = estado.quemChuta === 1
    ? "📣 Torcida rival: Buuuu! Vai errar!"
    : "📣 Sua torcida: Defende! Defende!";

  estado.contaAtual = gerarContaMatematica(estado.cobrancaAtual);
  document.getElementById("expressao-matematica").textContent = estado.contaAtual.texto;
  document.getElementById("caixa-feedback").classList.add("escondido");

  document.getElementById("rotulo-botoes-j1").textContent =
    estado.quemChuta === 1 ? "Jogador 1 (Chutar no Gol)" : "Jogador 1 (Defender Pênalti)";
  document.getElementById("rotulo-botoes-j2").textContent =
    estado.quemChuta === 2 ? "Jogador 2 (Chutar no Gol)" : "Jogador 2 (Defender Pênalti)";

  renderizarBotoesResposta("botoes-j1", 1);
  if (estado.modo === "amigos") {
    renderizarBotoesResposta("botoes-j2", 2);
  } else {
    const tempoRoboMs = aleatorio(2400, 4200);
    estado.timerRobo = setTimeout(() => {
      if (!estado.jogadaEncerrada) {
        const roboAcerta = Math.random() < 0.8;
        const escolhaRobo = roboAcerta
          ? estado.contaAtual.correta
          : estado.contaAtual.opcoes.find(n => n !== estado.contaAtual.correta);
        processarResposta(2, escolhaRobo);
      }
    }, tempoRoboMs);
  }

  atualizarPlacarVisual();
  avisarAlturaPortal();
}

function renderizarBotoesResposta(idConteiner, numeroJogador) {
  const conteiner = document.getElementById(idConteiner);
  conteiner.innerHTML = "";
  estado.contaAtual.opcoes.forEach((valor) => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "botao-resposta";
    botao.textContent = valor;
    botao.addEventListener("click", () => processarResposta(numeroJogador, valor));
    conteiner.appendChild(botao);
  });
}

// Avalia quem clicou primeiro, se acertou ou errou e o empate simultâneo (50%/50%)
function processarResposta(jogadorQueClicou, valorEscolhido) {
  if (estado.jogadaEncerrada) return;

  const agora = performance.now();
  const acertouConta = valorEscolhido === estado.contaAtual.correta;

  if (jogadorQueClicou === 1) {
    estado.totalTentativasJ1++;
    if (acertouConta) estado.acertosContaJ1++;
  }

  if (estado.modo === "amigos") {
    if (jogadorQueClicou === 1) estado.ultimoCliqueJ1 = { tempo: agora, certa: acertouConta };
    if (jogadorQueClicou === 2) estado.ultimoCliqueJ2 = { tempo: agora, certa: acertouConta };

    if (estado.ultimoCliqueJ1 && estado.ultimoCliqueJ2) {
      const diferenca = Math.abs(estado.ultimoCliqueJ1.tempo - estado.ultimoCliqueJ2.tempo);
      if (diferenca <= 80 && estado.ultimoCliqueJ1.certa && estado.ultimoCliqueJ2.certa) {
        const batedorVenceuSorteio = Math.random() < 0.5;
        finalizarCobranca(batedorVenceuSorteio, "Empate na velocidade! Na sorte de 50%, ");
        return;
      }
    }
  }

  let foiGol = false;
  let motivo = "";
  const nomeClicou = jogadorQueClicou === 1 ? "Jogador 1" : (estado.modo === "robo" ? "O Robô" : "Jogador 2");

  if (acertouConta) {
    foiGol = jogadorQueClicou === estado.quemChuta;
    motivo = foiGol
      ? `${nomeClicou} acertou a conta primeiro e mandou no ângulo!`
      : `${nomeClicou} acertou a conta primeiro e fez uma defesaça!`;
  } else {
    foiGol = jogadorQueClicou !== estado.quemChuta;
    motivo = jogadorQueClicou === estado.quemChuta
      ? `${nomeClicou} clicou no número errado (${valorEscolhido}) e isolou a bola!`
      : `${nomeClicou} clicou no número errado (${valorEscolhido}) e pulou para o lado errado!`;
  }

  finalizarCobranca(foiGol, motivo);
}

// Anima o chute/defesa, atualiza placar e mostra explicação da conta
function finalizarCobranca(foiGol, textoMotivo) {
  estado.jogadaEncerrada = true;
  clearTimeout(estado.timerRobo);

  document.querySelectorAll(".botao-resposta").forEach(b => b.disabled = true);

  if (estado.quemChuta === 1) {
    if (foiGol) estado.golsJ1++;
    estado.historicoJ1.push(foiGol);
  } else {
    if (foiGol) estado.golsJ2++;
    estado.historicoJ2.push(foiGol);
  }

  const elBola = document.getElementById("bola-campo");
  const elGoleiro = document.getElementById("boneco-goleiro");
  const canto = Math.random() < 0.5 ? "38%" : "62%";

  elBola.style.bottom = foiGol ? "102px" : "92px";
  elBola.style.left = canto;
  elBola.style.transform = "translateX(-50%) scale(0.65)";

  const cantoGoleiro = foiGol ? (canto === "38%" ? "60%" : "40%") : canto;
  elGoleiro.style.left = cantoGoleiro;

  const balao = document.getElementById("balao-torcida");
  const torcida = document.getElementById("torcida-faixa");
  torcida.classList.add("torcida-agitada");

  const j1SeDeuBem = (estado.quemChuta === 1 && foiGol) || (estado.quemChuta === 2 && !foiGol);
  if (j1SeDeuBem) {
    tocarSom("gol");
    balao.textContent = "🎉 SUA TORCIDA EXPLODE: GOOOOOL / DEFENDEU!";
  } else {
    tocarSom("vaia");
    balao.textContent = "📣 Torcida adversária comemora e vaia!";
  }

  atualizarPlacarVisual();

  const caixa = document.getElementById("caixa-feedback");
  const titulo = document.getElementById("titulo-feedback");
  const explicacao = document.getElementById("explicacao-feedback");

  caixa.classList.remove("escondido", "erro");
  if (!j1SeDeuBem) caixa.classList.add("erro");

  titulo.textContent = foiGol ? "⚽ GOOOOOL!" : "🧤 DEFENDEU / PARA FORA!";
  explicacao.textContent = `${textoMotivo} ${estado.contaAtual.explicacao}`;

  avisarAlturaPortal();
}

function atualizarPlacarVisual() {
  document.getElementById("gols-j1").textContent = estado.golsJ1;
  document.getElementById("gols-j2").textContent = estado.golsJ2;

  desenharBolinhas("bolinhas-j1", estado.historicoJ1);
  desenharBolinhas("bolinhas-j2", estado.historicoJ2);
}

function desenharBolinhas(idElemento, lista) {
  const el = document.getElementById(idElemento);
  el.innerHTML = "";
  const totalExibir = Math.max(5, lista.length);
  for (let i = 0; i < totalExibir; i++) {
    const bolinha = document.createElement("span");
    bolinha.className = "bolinha";
    if (i < lista.length) {
      bolinha.classList.add(lista[i] ? "gol" : "erro");
    }
    el.appendChild(bolinha);
  }
}

// Avança para a próxima cobrança ou encerra a disputa
function avancarDisputa() {
  tocarSom("clique");

  const parCompleto = estado.cobrancaAtual % 2 === 0;

  if (estado.cobrancaAtual >= 10 && parCompleto) {
    if (estado.golsJ1 !== estado.golsJ2) {
      encerrarPartida();
      return;
    } else {
      estado.emAlternadas = true;
    }
  } else if (estado.cobrancaAtual < 10) {
    const restantesJ1 = 5 - estado.historicoJ1.length;
    const restantesJ2 = 5 - estado.historicoJ2.length;
    if (estado.golsJ1 > estado.golsJ2 + restantesJ2 || estado.golsJ2 > estado.golsJ1 + restantesJ1) {
      encerrarPartida();
      return;
    }
  }

  estado.cobrancaAtual++;
  prepararCobranca();
}

function encerrarPartida() {
  mostrarTela("tela-fim");
  const nomeJ2 = estado.modo === "robo" ? "Robô" : "Jogador 2";
  const venceuJ1 = estado.golsJ1 > estado.golsJ2;

  document.getElementById("titulo-vencedor").textContent = venceuJ1
    ? "🏆 Vitória do Jogador 1!"
    : `🏆 Vitória de ${nomeJ2}!`;

  document.getElementById("resumo-placar-final").textContent =
    `Placar Final: Jogador 1 (${estado.golsJ1}) x (${estado.golsJ2}) ${nomeJ2}`;

  document.getElementById("estatisticas-finais").textContent =
    `Jogador 1 acertou ${estado.acertosContaJ1} de ${estado.totalTentativasJ1} contas respondidas.`;

  const tempoEmMs = Date.now() - estado.tempoInicio;
  const pontosFinais = estado.golsJ1 * 20 + estado.acertosContaJ1 * 10;
  const maximoPontos = 200;

  window.parent.postMessage({
    type: "vrgame:finish",
    score: Math.min(pontosFinais, maximoPontos),
    maxScore: maximoPontos,
    timeMs: tempoEmMs,
    detail: { jogo: "penalti-relampago" }
  }, "*");

  avisarAlturaPortal();
}

function mostrarTela(idTela) {
  document.querySelectorAll(".tela").forEach(t => t.classList.remove("ativa"));
  document.getElementById(idTela).classList.add("ativa");
}

// =========================================================
// INTEGRAÇÃO COM O PORTAL (Contrato obrigatório)
// =========================================================
function avisarAlturaPortal() {
  const altura = document.documentElement.scrollHeight;
  window.parent.postMessage({ type: "vrgame:resize", height: altura }, "*");
}

window.addEventListener("message", (evento) => {
  const dados = evento.data;
  if (!dados || typeof dados !== "object") return;

  if (dados.type === "vrgame:theme") {
    if (dados.theme === "light" || dados.theme === "claro") {
      document.body.classList.add("tema-claro");
    } else {
      document.body.classList.remove("tema-claro");
    }
  }

  if (dados.type === "vrgame:fullscreen") {
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }
});

window.addEventListener("resize", avisarAlturaPortal);

// =========================================================
// EVENTOS DOS BOTÕES DA INTERFACE
// =========================================================
document.addEventListener("DOMContentLoaded", () => {
  const btnRobo = document.getElementById("modo-robo");
  const btnAmigos = document.getElementById("modo-amigos");

  btnRobo.addEventListener("click", () => {
    estado.modo = "robo";
    btnRobo.classList.add("selecionado");
    btnAmigos.classList.remove("selecionado");
    document.getElementById("titulo-j2").textContent = "Robô Rival";
    tocarSom("clique");
  });

  btnAmigos.addEventListener("click", () => {
    estado.modo = "amigos";
    btnAmigos.classList.add("selecionado");
    btnRobo.classList.remove("selecionado");
    document.getElementById("titulo-j2").textContent = "Jogador 2 (Amigo)";
    tocarSom("clique");
  });

  document.querySelectorAll(".botao-opcao[data-jogador]").forEach((botao) => {
    botao.addEventListener("click", () => {
      const numJogador = botao.getAttribute("data-jogador");
      const item = botao.getAttribute("data-item");
      const visualAlvo = numJogador === "1" ? estado.visualJ1 : estado.visualJ2;

      const limites = {
        cabelo: OPCOES_CABELO.length,
        uniforme: OPCOES_UNIFORME.length,
        chuteira: OPCOES_CHUTEIRA.length,
        luva: OPCOES_LUVA.length
      };

      visualAlvo[item] = (visualAlvo[item] + 1) % limites[item];
      atualizarPrevias();
      tocarSom("clique");
    });
  });

  document.getElementById("botao-trocar-bola").addEventListener("click", () => {
    estado.bolaSelecionada = (estado.bolaSelecionada + 1) % OPCOES_BOLA.length;
    atualizarPrevias();
    tocarSom("clique");
  });

  document.getElementById("botao-tema").addEventListener("click", () => {
    document.body.classList.toggle("tema-claro");
    const claroAtivo = document.body.classList.contains("tema-claro");
    document.getElementById("botao-tema").textContent = claroAtivo ? "🌙" : "☀️";
  });

  document.getElementById("botao-som").addEventListener("click", () => {
    estado.somAtivo = !estado.somAtivo;
    document.getElementById("botao-som").textContent = estado.somAtivo ? "🔊" : "🔇";
  });

  document.getElementById("botao-iniciar").addEventListener("click", iniciarPartida);
  document.getElementById("botao-proxima").addEventListener("click", avancarDisputa);
  document.getElementById("botao-jogar-novamente").addEventListener("click", () => {
    mostrarTela("tela-inicio");
    avisarAlturaPortal();
  });

  atualizarPrevias();

  window.parent.postMessage({ type: "vrgame:ready" }, "*");
  avisarAlturaPortal();
});
