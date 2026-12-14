# Minha Despensa — Biblioteca de Ícones (padrão visual v1)

Coleção própria de ícones do app, criada na v1.2.0 a pedido de Marcio
(comando definitivo de 2026-12-14, análise cruzada com o ChatGPT).
Substitui os emojis do sistema nos produtos sem representação adequada;
os demais itens continuam com emoji (reaproveitados). Na v1.3.0 a
biblioteca cresceu para 102 arquivos: linguiça, salsicha, peito de
frango e mamão (fechado) refeitos a pedido dele; cupim marmorizado,
picanha com capinha de gordura, óleo de soja e azeite em garrafa; e
ícones dos 88 itens novos da pré-lista expandida (169 itens no total,
103 com desenho próprio).

## Arquivos

- Pasta: `www/icons/` — um SVG por ícone, nome claro ligado ao produto
  (ex.: `aipim.svg`, `linguica.svg`, `agua-sanitaria.svg`).
- Associação produto → ícone: regras `ICON_LIBRARY_RULES` em
  `www/index.html` (palavra-chave sobre o nome normalizado, do mais
  específico para o mais geral). `itemIconHtml(name)` devolve `<img>`
  da biblioteca quando existe ícone próprio; senão, o emoji de
  `itemIcon(name)`. Contextos de texto puro (toast, mensagem
  compartilhada) continuam com emoji.
- Para adicionar/trocar um ícone: colocar o SVG na pasta e acrescentar
  (ou ajustar) a regra de palavra-chave. Não precisa mexer na interface.

## Padrão visual (obrigatório para todo ícone novo)

- SVG vetorial, `viewBox="0 0 64 64"`, fundo transparente, arquivo
  autossuficiente (gradientes com ids próprios: `g1`, `g2`, ...).
- Conteúdo dentro da caixa aproximada x 5–59, y 5–59.
- Estilo ilustrado amigável, "emoji 3D suave": formas arredondadas,
  preenchimento com gradiente linear vertical (topo mais claro → base →
  fundo levemente mais escuro), brilho suave branco (opacidade
  0,22–0,35) no alto-esquerda, contorno sutil da mesma cor escurecida
  (`stroke-width` 1,4, `stroke-linejoin`/`linecap` round) para
  definição em tamanho pequeno.
- Sombra de chão: elipse `cx=32 cy=57.5 rx=16 ry=3` preta opacidade
  0,10 sob o objeto (ajustar rx à largura do objeto).
- Cores naturais e reconhecíveis, saturação média-alta, sem neon.
  Luz vem do alto-esquerda.
- Detalhes mínimos e grossos: nada com menos de ~2,2px de espessura no
  viewBox 64 (some quando exibido a 24px). Boa identificação em
  tamanho pequeno é requisito.
- Sem texto, sem letras, sem marcas/logotipos: embalagens genéricas,
  rótulos são blocos de cor e pictogramas simples (ex.: tomate no
  ketchup, bolhas no detergente, chama no álcool).
- Arquivo leve: mirar menos de 3 KB por ícone.
- O desenho representa o próprio produto: nunca outro alimento como
  substituto, nunca prato pronto no lugar do ingrediente, sem
  confundir cortes de carne nem embalagens. Mesma família pode
  compartilhar quando correto (linguiça calabresa = toscana).

## Diferenciações críticas (conferir lado a lado)

- aipim (raiz de mandioca marrom, corte branco) × batata-doce 🍠 × gengibre
- tangerina (mandarina: mais achatada, laranja avermelhado) × laranja 🍊
- asinha × coxa/sobrecoxa × peito de frango
- linguiça (elo grosso em U, amarrado) × salsicha (fina, reta, lisa)
- cupim (marmoreio de gordura) × picanha (capinha de gordura) × cortes 🥩
- óleo de soja (garrafa PET transparente, óleo dourado) × azeite (vidro verde)
- coentro (folhas redondas lobadas) × salsa (folhas recortadas) × cheiro-verde 🌿
- atum em lata (redonda) × sardinha em lata (oval)
- leite (caixa) × leite em pó (lata) × leite condensado × creme de leite
- mortadela (rosa, cubinhos) × salame (vermelho escuro, pontinhos) × presunto (fatias)
- queijo ralado × coalho (no palito) × minas (redondo branco) × mussarela (fatias)
- tapioca (beiju) × polvilho (raiz no rótulo) × farinhas (mandioca/trigo/rosca)
- desengordurante (laranja) × desinfetante (roxo) × limpa-vidros (azul)
- papel toalha (rolo alto) × papel higiênico 🧻
- margarina × requeijão × queijo 🧀
- farinha de mandioca × farinha de trigo
- macarrão lasanha (folhas) × sopa (pequeno) × tradicional (espaguete)
- ketchup × maionese × mostarda
- álcool × amaciante × água sanitária × desinfetante × detergente
  (5 embalagens distinguíveis)
- pano de chão × vassoura 🧹; sabão em pó × sabão em barra/sabonete 🧼
- creme dental (tubo) × escova 🪥
