# Minha Despensa (novo) — Entrega v1.0.4 (ícone: carrinho de compras)

Data: 10/12/2026. Troca do ícone do aplicativo conforme decisão do Marcio: agora é um carrinho de compras, no mesmo estilo verde do app.

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v11.apk`
- **Tamanho:** 2.701.897 bytes (~2,6 MB) · **MD5:** `38d78bf9e6b61b4a696dce8cb9698e2e`
- **Versão:** 1.0.4 · **versionCode:** 11 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (CN=Marcio Campos, SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v9/v10), instala por cima da v1.0.3 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1NP-u1VyWEWZyJ3D6xqCCT_BKdruOwVtg/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 48592712637 (workflow `build-apk.yml`, verde)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (v1.0.4)

1. **Ícone do aplicativo — carrinho de compras verde:** gerado a partir da imagem final `icon-options/media-generation-icone-carrinho-0-9ccce243-7a46-4113-b25c-a7a54a17c33a.webp` (conferida visualmente: carrinho verde-claro ~(181,222,157) com cestinha de grades, alça e duas rodinhas, sobre fundo verde-escuro #013F1F, sem texto, sem folhas, centralizado e legível em tamanho pequeno). O fundo da imagem gerada já é #013F1F exato nos cantos; mesmo assim, os PNGs foram compostos com máscara do carrinho sobre #013F1F sólido, para o ícone nunca sair com canto branco.
2. **Ícones Android (15 PNGs):** `ic_launcher.png` e `ic_launcher_round.png` em 48/72/96/144/192px e `ic_launcher_foreground.png` (adaptativo) em 108/162/216/324/432px. O foreground é o carrinho recortado com fundo transparente, centralizado e com largura de 44% do canvas — a diagonal do carrinho cabe dentro do círculo seguro de 66dp, então nenhuma máscara de launcher corta o carrinho.
3. **Fundo adaptativo:** sem mudança — continua #013F1F (`res/values/ic_launcher_background.xml` e `res/drawable/ic_launcher_background.xml`); os XMLs `mipmap-anydpi-v26/ic_launcher.xml` e `ic_launcher_round.xml` continuam apontando para foreground/background.
4. **Logo do cabeçalho trocado da sacola para o carrinho:** o SVG do cabeçalho (`www/index.html`) foi redesenhado — cesta com alça, grades verticais, barra inferior e duas rodinhas, no mesmo traço creme (#f7f3ea) sobre o tile verde do cabeçalho. Os caminhos da sacola foram removidos e o `aria-label` passou de "sacolinha de compras" para "carrinho de compras". Nada mais da interface foi tocado.
5. **Versão:** 1.0.4 / versionCode 11 (`package.json`, `android/app/build.gradle`, rodapé "Versão 1.0.4 (v11)", `APP_VERSION='1.0.4'`). O `npx cap sync android` copiou o `www` novo para os assets e NÃO apagou os ícones do `res/` (conferido depois do sync).

## Testes (v1.0.4)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Plugins: 24 · Ícone (atualizado): 80 — total **797 checks "ok", 0 falhas**.
- **`test/test-icon.js` atualizado para o carrinho (80 checks):** o detector de verde mudou para o verde-claro do carrinho (g>150 e g−r>30, antes g>100 e g−r>60 da sacola); os checks de centro passaram a varrer a vizinhança 25×25 do centro, porque o centro exato do ícone cai num vão da cesta do carrinho (a grade mais próxima fica a 11px do centro no foreground xxxhdpi) — medido nos PNGs gerados, não chutado; o teste confere que o cabeçalho tem o carrinho (cesta + alça, rodinhas, aria-label "carrinho de compras") e que não resta nenhum caminho da sacola.
- **Verificação dentro do APK v11 (obrigatória, feita antes de entregar):** `ic_launcher.png` (192px) extraído do APK e conferido VISUALMENTE — carrinho verde, cantos verde-escuros; foreground (432px) extraído e composto sobre #013F1F — carrinho verde, centralizado; `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 11, versionName 1.0.4, label "Minha Despensa"; `apksigner verify` OK (esquema v2, CN=Marcio Campos, mesmo SHA-256 da v9/v10 — foi preciso instalar o Java no ambiente para rodar o apksigner, que não estava disponível); `assets/capacitor.plugins.json` presente com os 4 plugins (Filesystem, LocalNotifications, Share, NativeBiometric) — sem regressão da v1.0.2; `assets/public/index.html` dentro do APK byte-idêntico ao `www/index.html`.
- **Commit:** `6b3a25c` (release v1.0.4).
- **Observação:** o artefato do workflow ainda se chama `minha-despensa-nova-v1.0.2` (nome fixo no `build-apk.yml`, herdado da v1.0.2) — só o nome do artefato, o APK dentro é a v11. Vale renomear o `name:` do artefato no workflow na próxima release.

## O que Marcio deve testar no celular (v1.0.4)

- **Ícone novo na tela inicial:** depois de instalar por cima da v1.0.3, o ícone tem que ser o carrinho de compras verde sobre fundo verde-escuro (nada de sacola nem de ícone padrão do Capacitor). Se o ícone antigo continuar aparecendo, limpar o cache do launcher ou reiniciar o celular.
- **Cabeçalho do app:** o carrinho ao lado de "Minha Despensa" está no lugar da sacolinha.
- **O resto continua igual à v1.0.3:** Exportar backup em Documentos, "Sincronizar com Google Drive", notificações às 9h e digital — se algo disso falhar, anotar a mensagem exata.

---

# Minha Despensa (novo) — Entrega v1.0.3 (ícone: sacola verde sem folhas)

Data: 10/12/2026. Troca do ícone do aplicativo conforme decisão do Marcio: sacolinha verde da opção 1, SEM as folhas.

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/minha-despensa-nova-release-v10.apk`
- **Tamanho:** 2.753.113 bytes (~2,6 MB) · **MD5:** `4a9cc57fcf5460086b4d9e0224b33c92`
- **Versão:** 1.0.3 · **versionCode:** 10 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (CN=Marcio Campos, SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v9), instala por cima da v1.0.2 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1SpKtNrQVx64XV6_7cbJGtq4MOMkEDZo2/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 48586578603 (workflow `build-apk.yml`, verde)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (v1.0.3)

1. **Ícone do aplicativo — sacola verde SEM folhas:** gerado a partir da imagem final `icon-options/media-generation-icone-final-sacola-sem-folhas-0-9e379fcf-b490-45de-829f-d5c77713d7e7.webp` (conferida visualmente: mesma sacolinha verde da opção 1, alça em arco, fundo verde-escuro, sem folhas, sem texto). A imagem original tem os cantos brancos fora do quadrado arredondado — os cantos foram preenchidos com o verde-escuro do fundo (#013F1F, amostrado do pixel do fundo) para o ícone não sair com cantos brancos.
2. **Ícones Android (15 PNGs):** `ic_launcher.png` e `ic_launcher_round.png` em 48/72/96/144/192px e `ic_launcher_foreground.png` (adaptativo) em 108/162/216/324/432px. O foreground é a sacola recortada com fundo transparente, centralizada e com largura de 44% do canvas — a diagonal da sacola cabe dentro do círculo seguro de 66dp, então nenhuma máscara de launcher (círculo, quadrado arredondado) corta a sacola. Na primeira tentativa a sacola estava com 60% de largura e os cantos dela saíam do círculo seguro — o teste apontou e foi corrigido para 44%.
3. **Fundo adaptativo:** `res/values/ic_launcher_background.xml` e `res/drawable/ic_launcher_background.xml` agora na cor #013F1F (antes #FFFFFF e o vetor verde-água #26A69A do padrão Capacitor). Os XMLs `mipmap-anydpi-v26/ic_launcher.xml` e `ic_launcher_round.xml` já apontavam para foreground/background e foram mantidos.
4. **Logo do cabeçalho sem folhas:** removidos do SVG do cabeçalho (`www/index.html`) os dois caminhos das folhas (fills #86efac e #4ade80); ficaram o corpo da sacola, a alça e o detalhe central. O `aria-label` passou de "sacolinha de compras com folhinha" para "sacolinha de compras". Nada mais da interface foi tocado.
5. **Versão:** 1.0.3 / versionCode 10 (`package.json`, `android/app/build.gradle`, rodapé "Versão 1.0.3 (v10)", `APP_VERSION='1.0.3'`). O `npx cap sync android` copiou o `www` novo para os assets e NÃO apagou os ícones do `res/` (conferido depois do sync).

## Testes (v1.0.3)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Plugins: 24 · Ícone (novo): 77 — total **794 checks "ok", 0 falhas**.
- **Novo `test/test-icon.js` (77 checks):** decodificador PNG próprio (só zlib do Node) que confere as dimensões dos 15 PNGs, canto do legacy sem branco (= #013F1F), centro verde da sacola, foreground RGBA com canto transparente e sacola opaca no centro, arte dentro do círculo seguro de 66dp, fundo adaptativo #013F1F, XMLs anydpi e cabeçalho sem folhas.
- **Verificação dentro do APK v10 (obrigatória, feita antes de entregar):** `ic_launcher.png` (192px) extraído do APK e conferido VISUALMENTE — sacola verde SEM folhas, cantos verde-escuros; foreground (432px) extraído e composto sobre #013F1F — sacola SEM folhas, centralizada; `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 10, versionName 1.0.3, label "Minha Despensa"; `apksigner verify` OK (esquema v2, 1 assinante, CN=Marcio Campos, mesmo SHA-256 da v9); `assets/capacitor.plugins.json` presente com os 4 plugins (Filesystem, LocalNotifications, Share, NativeBiometric) — sem regressão da v1.0.2; `assets/public/index.html` dentro do APK byte-idêntico ao `www/index.html` (md5 `18deb6bd5e453de1b925fb0fb3397cba`).
- **Commit:** `1b3835d` (release v1.0.3).
- **Observação:** o artefato do workflow ainda se chama `minha-despensa-nova-v1.0.2` (nome fixo no `build-apk.yml`, herdado da v1.0.2) — só o nome do artefato, o APK dentro é a v10. Vale renomear o `name:` do artefato no workflow na próxima release.

## O que Marcio deve testar no celular (v1.0.3)

- **Ícone novo na tela inicial:** depois de instalar por cima da v1.0.2, o ícone tem que ser a sacolinha verde SEM folhas sobre fundo verde-escuro (nada de ícone padrão do Capacitor nem folhas). Se o ícone antigo continuar aparecendo, limpar o cache do launcher ou reiniciar o celular.
- **Cabeçalho do app:** a sacolinha ao lado de "Minha Despensa" está sem as folhinhas, igual ao ícone.
- **O resto continua igual à v1.0.2:** Exportar backup em Documentos, "Sincronizar com Google Drive", notificações às 9h e digital — se algo disso falhar, anotar a mensagem exata.

---

# Minha Despensa (novo) — Entrega v1.0.2 (backup sem plugin: causa raiz)

Data: 10/12/2026. Corrige a causa raiz da falha de Exportar backup da v1.0.1, encontrada por Marcio no celular dele.

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/minha-despensa-nova-release-v9.apk`
- **Tamanho:** 2.711.501 bytes (~2,6 MB) · **MD5:** `a672cff41409afb7ca92b6026beb0a0b`
- **Versão:** 1.0.2 · **versionCode:** 9 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (CN=Marcio Campos, SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v8), instala por cima da v1.0.1 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1gCyCXTREk0l_xdMk_9OnxRJRwwo6pyWj/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 48581622543 (workflow `build-apk.yml`, verde)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## Causa raiz (comprovada)

- Marcio testou a v1.0.1 no celular: Exportar backup falhou com **"Falhou ao gravar: no-filesystem"** e o Compartilhar também falhou. Ou seja, `window.Capacitor.Plugins.Filesystem` não existia no app instalado.
- **Mecanismo:** o `BridgeActivity.onCreate` chama `PluginManager.loadPluginClasses()`, que lê `assets/capacitor.plugins.json` do APK e registra cada plugin. Sem esse arquivo, **NENHUM** plugin nativo é registrado (Filesystem, Share, LocalNotifications, NativeBiometric).
- **Prova:** `unzip -l` no APK v8 (v1.0.1) NÃO lista `assets/capacitor.plugins.json` nem `assets/capacitor.config.json`. No projeto local os dois existem e listam os 4 plugins.
- **Culpa do `android/.gitignore`:** as linhas 100–102 tinham as negações `!app/src/main/assets/capacitor.config.json` e `!app/src/main/assets/capacitor.plugins.json`, mas as linhas 105–106, na seção "# Generated Config files", listavam os mesmos arquivos SEM `!` — e no gitignore a regra posterior vence. `git check-ignore -v` apontava as linhas 105 e 106; `git ls-files android/app/src/main/assets/` (fora de `public/`) retornava vazio.
- **Consequência além do backup:** digital (biometria) e notificações locais (alertas de validade às 9h) também estavam sem plugin no app instalado.

## O que foi corrigido (v1.0.2)

1. **`android/.gitignore`:** removidas as linhas 105–106 que re-ignoravam os dois JSONs; as negações `!` das linhas 100–102 continuam válidas e `app/src/main/res/xml/config.xml` continua ignorado. Confirmado: `git check-ignore` não ignora mais nenhum dos dois e `git ls-files` mostra os dois rastreados.
2. **Workflow `build-apk.yml` (defesa em profundidade):** passo novo `npx cap sync android` logo depois do `npm ci`, para o build da nuvem regenerar `capacitor.plugins.json`, `capacitor.config.json` e os assets mesmo se o gitignore falhar de novo; e passo novo que **falha o build** se o APK não contiver os dois JSONs com os 4 plugins (`unzip -l` + `grep`).
3. **Node 24 no workflow:** o primeiro run da v1.0.2 (48581429016) falhou porque o Capacitor CLI exige Node ≥ 24 e o workflow fixava Node 22 (`[fatal] The Capacitor CLI requires NodeJS >=24.0.0`). Subido para Node 24; o run seguinte (48581622543) ficou verde.
4. **Teste de regressão `test/test-plugins.js`:** garante que (a) o gitignore não ignora os dois JSONs, (b) os dois estão rastreados pelo git, (c) o `capacitor.plugins.json` lista exatamente os 4 plugins, (d) o `config.json` dos assets é igual ao da raiz, (e) o workflow roda `cap sync` e verifica os JSONs no APK, (f) a versão 1.0.2/v9 está consistente em `package.json`, `build.gradle` e no rodapé.
5. **Versão:** 1.0.2 / versionCode 9 (rodapé "Versão 1.0.2 (v9)", `APP_VERSION='1.0.2'`). Nada mais mudou na tela — só a correção.

## Testes (v1.0.2)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Plugins (novo): 24 — total **716 checks "ok", 0 falhas**.
- **Verificação dentro do APK v9:** `unzip -l` lista `assets/capacitor.plugins.json` (448 bytes, com os 4 plugins — conferido o conteúdo com `unzip -p`) e `assets/capacitor.config.json`; `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 9, versionName 1.0.2; `apksigner verify` OK (esquema v2, 1 assinante, CN=Marcio Campos, mesmo SHA-256 da v8); `assets/public/index.html` dentro do APK byte-idêntico ao `www/index.html` (md5 `927a87dbc35f6ab331269fee43b99424`) e com "Versão 1.0.2 (v9)".
- **Commits:** `fe73320` (fix gitignore + cap sync no workflow + teste de regressão), `2d27d09` (release v1.0.2), `c9bdcc5` (workflow com Node 24).

## O que Marcio deve testar no celular (v1.0.2)

- **Exportar backup salvando em Documentos:** exportar e achar o arquivo `minha-despensa-backup-DD-MM-AAAA-HH-MM.json` na pasta Documentos, com o toast de sucesso (o mesmo do Minhas Finanças). Se falhar de novo, o modal dirá o passo exato e o erro — anotar a mensagem.
- **"Sincronizar com Google Drive":** tocar no botão grande laranja e ver se abre a folha de compartilhamento (Drive ou Gmail).
- **Digital e alertas de validade às 9h:** com os plugins de volta no APK, a digital de verdade e as notificações locais devem voltar a funcionar — testar os dois.
- O resto da v1.0.0/v1.0.1 continua pendente de teste no celular (instalação ao lado do app antigo, barra de status, menu fixo, deslize, importar o backup de volta).
- Minhas Finanças e o Despensa antigo não foram tocados.

---

# Minha Despensa (novo) — Entrega v1.0.1 (correção do backup)

Data: 10/12/2026. Correção da falha de Exportar backup encontrada por Marcio no teste da v1.0.0 no celular dele.

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/minha-despensa-nova-release-v8.apk`
- **Tamanho:** 2.710.603 bytes (~2,6 MB) · **MD5:** `b8a8bb639b6f3775f22d2a95eb5e479e`
- **Versão:** 1.0.1 · **versionCode:** 8 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave da v1.0.0 (CN=Marcio Campos), instala por cima da v1.0.0 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1QzlLNx7gvwmHjTwQTGf-_vDdRDEvHmoo/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 48575126656 (workflow `build-apk.yml`, verde)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que causou a falha (v1.0.0, evidência)

- No teste no celular de Marcio (10/12/2026, 11:47), o **Exportar backup falhou**: apareceu o modal honesto "Não consegui salvar em Documentos" — o modal funcionou como projetado, mas a gravação não aconteceu. No mesmo celular, no mesmo dia, o Exportar do Minhas Finanças funcionou (toast "Backup salvo em Documentos: minhas-financas-backup-10-12-2026-11-48.json").
- **Diferença encontrada no código:** o Despensa novo gravava com `FS.writeFile({..., recursive: true})` e depois fazia uma verificação estrita em 3 passos (stat / readFile / comparação do conteúdo). O Minhas Finanças grava com `writeFile` simples, **sem `recursive`**, e funciona no mesmo celular. Plugin do Filesystem e versão do Capacitor idênticos nos dois projetos — ou seja, a diferença está na chamada, não no ambiente.
- **Diagnóstico honesto:** a verificação estrita não distingue "a gravação falhou" de "a verificação falhou" — qualquer erro no stat/readFile/comparação caía no mesmo modal de falha, sem dizer em qual passo nem com qual erro. Não dá para afirmar, só com o que se viu, se a gravação em si falhou ou se foi a conferência que falhou. A correção ataca os dois lados: gravação igual à do MF e erro que diz o passo exato.

## O que foi corrigido (v1.0.1)

1. **Gravação igual à do Minhas Finanças:** removido o `recursive: true` do `writeFile` do backup (e do Excel). A gravação agora é a mesma chamada simples que funciona no MF no mesmo celular.
2. **Export com 3 desfechos, em vez de 2:** antes só havia "salvo e conferido" ou "falhou". Agora há um terceiro desfecho — **"salvo, mas não conferido"**: quando a gravação parece ter ido, mas a conferência (stat/readFile/comparação) não confirma, o app mostra o modal `showBackupSavedNotVerified` com o título "Backup salvo, mas não consegui conferir", dizendo **em qual passo falhou e com qual erro**, em vez de declarar falha total ou sucesso falso. O usuário pode então conferir o arquivo em Documentos por conta própria.
3. **Toast no mesmo padrão do MF:** mensagem de sucesso no formato do Minhas Finanças, para Marcio reconhecer o comportamento que já funciona no outro app.
4. **Layout da seção refeito no padrão do MF** (como Marcio pediu — ele disse que gosta do jeito do MF): botão grande **"☁️ Sincronizar com Google Drive"** em destaque no topo (abre a folha de compartilhamento — Drive ou Gmail; sem sincronização automática na v1), abaixo **Exportar backup** e **Importar backup lado a lado**, **Exportar para Excel** embaixo, linha **"📅 Último backup: …"** (ou "Nenhum backup feito ainda") e bloco **"Saiba mais"** dobrável explicando onde fica o arquivo, que o Excel é só consulta e que a importação só acrescenta sem duplicar.
5. **Versão:** 1.0.1 / versionCode 8 (rodapé "Versão 1.0.1 (v8)", `APP_VERSION='1.0.1'`).

## Testes (v1.0.1)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 — total 693 checks "ok", 0 falhas. (As expectativas de versão nos testes das Etapas 1, 2 e 6 foram atualizadas para 1.0.1/v8.)
- **Verificação dentro do APK:** pacote `com.marcioconcampos.minhadespensa2`, versionCode 8, versionName 1.0.1 (`aapt2 dump badging`); `apksigner verify` OK; `assets/public/index.html` dentro do APK contém `syncBackup`, `showBackupSavedNotVerified` e "Versão 1.0.1 (v8)", com md5 igual ao do `www/index.html`.

## O que ainda depende de teste no celular do Marcio

- **Confirmar o Exportar salvando em Documentos:** exportar o backup e achar o arquivo `minha-despensa-backup-DD-MM-AAAA-HH-MM.json` na pasta Documentos do celular, e ver o toast de sucesso.
- **Se falhar de novo, o modal agora dirá o passo exato** (ex.: falhou ao gravar, ao conferir se existe, ao reler ou ao comparar) e o erro — anotar essa mensagem e me passar, que é ela que aponta a causa real.
- O resto da v1.0.0 continua pendente de teste no celular (instalação ao lado do app antigo, barra de status, menu fixo, deslize, digital de verdade, notificações às 9h, importar o backup de volta).
- Minhas Finanças e o Despensa antigo não foram tocados.

---

# Minha Despensa (novo) — Entrega final v1.0.0

Data: 10/12/2026. Projeto construído do zero com autorização total de Marcio para as 6 etapas.

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/minha-despensa-nova-release-v7.apk`
- **Tamanho:** 2.709.203 bytes (~2,6 MB) · **MD5:** `9c0f91103d690fd0ffffc18fbee7ce90`
- **Versão:** 1.0.0 · **versionCode:** 7 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** válida (esquema v2), certificado CN=Marcio Campos, SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04` — a mesma chave do Despensa antigo.
- **Drive:** https://drive.google.com/file/d/1285nXTZ4nwuVJb7OHgOzafN2RuOStocs/view?usp=drivesdk (pasta "Minha Despensa")
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)
- **Verificação independente:** `assets/public/index.html` dentro do APK é idêntico ao `www/index.html` (md5 `337b4e24b4f8c7645459871c0489e7c2`); ponte Capacitor presente.

## O que foi construído (por etapa)

**Etapa 0 — Setup:** projeto Capacitor 9 do zero, repo novo, 4 segredos de assinatura (mesma chave do app antigo), workflow GitHub Actions (JDK 21, Node 22, npm ci), pipeline provado (run 48552434933 verde de primeira). APK v1 (placeholder).

**Etapa 1 — Base, identidade, navegação e temas (APK v2):** arquivo único offline; cabeçalho com logo SVG (sacolinha verde), "Despensa do Márcio" (proprietário editável), controle de mês; 6 abas (Início, Lista, Estoque, Receitas, Preços, Ajustes); menu lateral fixo no computador, menu horizontal fixo com sticky no celular, sem barra inferior; toque e deslize com trava; viewport sem cover + safe-area; Inter embutida de verdade (4 woff2 locais); 4 temas (Padrão, Horta, Feira, Fresco) com as paletas do MF; começo guiado; PIN de 4 dígitos (só hash) + digital (mesma do celular, PIN do app separado); camada de dados `minhaDespensa_v1` com proteções (cópia antes de gravar, verificação depois, recuperação de dado corrompido). App começa vazio.

**Etapa 2 — Listas e compras (APK v3):** Lista do mês + "O resto deste mês"; listas Mercado/Feira/Farmácia; cadastro rápido; ícones por tipo (~130 regras, com guardas contra falsos positivos); modo mercado; "Não tinha"; preço por unidade; quantidade por pessoa; corredor; preço teto; troca saudável (14 regras); repetir mês passado; fechar compra (nota vs soma, produto extra, desconto, pagamento dividido que precisa fechar, Pix/Dinheiro/Cartão); gastos por tipo; orçamento mensal; voz; compartilhar lista como texto.

**Etapa 3 — Estoque, lotes e validade (APK v4):** estoque por lotes (FIFO por validade); Usei 1 (1 unidade; kg/L abre campo com sugestão 100 g / 250 ml, nunca 1 kg num toque); Acabou (consumo) e Joguei fora (perda, separados); nunca baixar mais do que existe; baixa parcial entre lotes; desfazer; locais Geladeira/Congelador/Dispensa; validade sugerida; alertas 3/1/0 dias às 9h; "Usar primeiro"; estoque mínimo; "Está acabando" (⚠️ só no cabeçalho) com "Jogar na lista"; busca; histórico de movimentações; botões inteiros com quebra de linha.

**Etapa 4 — Preços, histórico e orçamento (APK v5):** histórico completo por produto (menor/maior/médio, gráfico); comparação sempre por preço por unidade de referência (teste do café: 500 g R$ 15 = R$ 30/kg perde para 1 kg R$ 27); mercado mais barato para a lista atual; aviso de alta >10% por referência; preço teto; gasto por categoria e por tipo; média por ida; busca de compras antigas; orçamento mensal completo; últimas conferências no caixa.

**Etapa 5 — Receitas (APK v6):** cadastro pelo usuário (ingredientes, porções, preparo, dieta, sem fritura, congelar); app começa sem receitas; sugestões "Dá para fazer" / "Quase lá" / "Falta muito" priorizando o que vence primeiro; "O que cozinhar com isto?"; o que falta vai para a lista; porções recalculam ingredientes; Fazer receita baixa do estoque (FIFO, motivo "receita"); favoritas; cardápio da semana; aba Dieta (só dieta, calorias, selo leve/sem fritura, marmitas); troca saudável na receita.

**Etapa 6 — Backup, restauração e Excel (APK v7, final):** Ajustes → "Backup e sincronização" (Exportar, Importar, Excel, E-mail, Drive); exportar salva em Documentos via ponte com confirmação em 3 passos (existe, relê, valida conteúdo) antes de avisar sucesso; falha abre aviso honesto com Compartilhar/Copiar e dica de permissão — nunca aviso falso; nome `minha-despensa-backup-DD-MM-AAAA-HH-MM.json`; PIN fora do backup; importar valida, só acrescenta sem duplicar, conflito pelo `updatedAt` mais recente com aviso de quantos foram atualizados, duplicidade por nome pergunta antes de juntar; restauração integral testada; Excel .xlsx real com abas Compras/Estoque/Preços, números como números, datas como datas; lembrete mensal de backup (30 dias, 9h); sem sincronização automática com Drive na v1.

## Testes realizados

- **649 testes automatizados, todos passando** (`npm test`, exit 0): Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 142. Arquivos em `test/test-etapa1.js` a `test/test-etapa6.js`.
- Cobertura inclui: volume (300 produtos, 1500 lotes, 500 movimentos), falha de gravação e dado corrompido, conversão de unidades (g→kg, ml→L), lotes/FIFO, comparação de preços (teste do café), fechamento (nota, extra, desconto, pagamento dividido), conflitos de backup e round-trip exportar→limpar→importar.
- **Excel validado em programa real:** openpyxl (3 abas, datas como datetime, preços/quantidades como números) e LibreOffice headless (conversão para CSV conferida).
- **Testado no código, NÃO testado no aparelho real (pendente):** instalação no celular de Marcio (instalar ao lado do app antigo, sem perder dados), barra de status visível, menu fixo ao rolar, deslize sem espaço branco, digital de verdade, notificações às 9h, e o teste que define o backup pronto (achar o arquivo em Documentos, importar de volta, repetir com a permissão negada). Nada disso foi declarado como testado — está pendente do teste dele no celular.

## Decisões técnicas registradas

1. **Pacote `com.marcioconcampos.minhadespensa2`:** o briefing pedia `com.marcioconcampos.minhadespensa`, mas esse é o id do app antigo; reutilizá-lo faria o novo SUBSTITUIR o antigo em vez de instalar AO LADO, como Marcio exigiu. A instalação inicial é ao lado dos dois apps atuais; "por cima" só vale para versões futuras do app novo.
2. **PIN e digital incluídos:** o documento de arquitetura dizia que não entram sem pedido novo, mas a autorização de construção listava PIN/digital na Etapa 1 (como no irmão gêmeo antigo) — incluídos.
3. **Inter embutida:** o MF só nomeia a fonte; no novo app ela é real (woff2 locais).
4. **Backup à frente do MF:** confirmação em 3 passos e erro honesto (o MF 1.4.7 não confirma a gravação); Excel com botão funcionando (no MF a função existe sem botão).
5. **Preservação:** Minhas Finanças e o Despensa antigo não foram tocados em nada (só leitura como referência); nenhum arquivo deles foi copiado como base.

## Instruções de instalação

1. Baixar o APK pelo Drive (link acima), abrir o arquivo e tocar em **Instalar**.
2. O app instala AO LADO do Minhas Finanças e do Despensa antigo (pacote diferente, `...minhadespensa2`) — não substitui nenhum dos dois e não lê os dados deles.
3. Na primeira abertura: começo guiado (3 telas) e opção de criar o PIN de 4 dígitos (opcional; a digital usa a mesma já cadastrada no celular).
4. Atualizações futuras do app novo instalam por cima (mesmo pacote, mesma chave) sem perder dados.

## Instruções de backup e restauração

- **Exportar:** Ajustes → "Backup e sincronização" → Exportar backup. O arquivo `minha-despensa-backup-DD-MM-AAAA-HH-MM.json` é salvo na pasta **Documentos** do celular; o app só diz que salvou depois de conferir que o arquivo existe, foi relido e é válido. Se não conseguir salvar, aparece um aviso honesto com Compartilhar e Copiar backup.
- **Restaurar:** Ajustes → "Backup e sincronização" → Importar backup → escolha o arquivo `.json` em Documentos. O app valida o arquivo, mostra o que será importado e só acrescenta o que não existe (sem duplicar). Se um registro existir com dados diferentes, prevalece o alterado mais recentemente e o app avisa quantos foram atualizados. Para restaurar tudo do zero (app vazio), confirme a restauração total.
- **Excel:** Ajustes → "Backup e sincronização" → Exportar para Excel (abas Compras, Estoque e Preços). Serve só para consulta fora do app — quem restaura dados é o backup JSON.
- **Lembrete:** se passar de 30 dias sem backup, o app avisa na tela e agenda notificação mensal às 9h.
- **Sem sincronização automática com Drive na v1:** para guardar na nuvem, use Compartilhar (Drive ou Gmail) a partir do backup exportado.

## Limitações conhecidas

- Comportamento no aparelho real (tela, notificações, digital, backup com permissão negada) ainda não testado — depende do teste no celular de Marcio.
- localStorage tem teto de poucos megabytes: para uso doméstico é folgado; se o histórico crescer perto do limite, o app avisa e sugere exportar e arquivar compras antigas.
- Notificações locais podem atrasar em aparelhos que restringem apps em segundo plano; os avisos também aparecem na tela Início.
- Avisos de depreciação no GitHub Actions (Node 20 / setup-java v4) — não afetam o build.
