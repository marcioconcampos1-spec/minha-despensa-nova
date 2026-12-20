# Minha Despensa (novo) — Entrega v2.4.7 (organização do Drive: subpasta APK com todas as versões e backup em Minha Despensa › Backup)

Data: 20/12/2026. Pedido do Marcio: dentro da pasta "Minha Despensa" do Drive, uma pasta **APK** com todas as versões juntas (sem pasta por versão; recente/antiga pelo nome do arquivo, toda versão nova com cópia salva lá) e uma pasta **Backup** onde cai todo backup do Drive, sempre na mesma pasta. Mesma chave `minhaDespensa_v1`, instala por cima da v2.4.6 sem perder dados. Testes automatizados (Drive simulado/mock com estado, **não** no aparelho real nem na conta real): **2.890 checks, 100% verde** (`npm test` exit 0, 46 suítes, incluindo a nova `test/test-v247.js` com 42 checks).

## Organização do Drive (como ficou)

Existem **duas** pastas "Minha Despensa" no Drive dele, e o escopo `drive.file` não permite ao app enxergar/mexer na pasta dos APKs — cada uma foi organizada no desenho pedido, sem prometer unificação:

1. **Pasta dos APKs** (a que ele abre para baixar as versões): "Minha Despensa", ID `1Mk2qqOAicT5vXT_ouxcWlD4ytrw8Ioy1`. Dentro dela foi criada a subpasta **APK**, ID `1r1Kt8J7xxD6Gne8OJltLPvQ0LEgVH6YM` (https://drive.google.com/drive/folders/1r1Kt8J7xxD6Gne8OJltLPvQ0LEgVH6YM), e **35 APKs já enviados foram movidos para dentro dela** (v14 a v48, `minha-despensa-nova-release-vNN.apk`, todos juntos, sem pasta por versão; mover não muda ID nem link de nenhum). A v49 já subiu direto para a subpasta APK (36 versões no total). Na raiz da pasta ficaram só a subpasta APK e dois PDFs de análise (`analise-completa-minha-despensa.pdf` e `analise-profunda-layout-minha-despensa.pdf`), que não são APK nem documento de versão e não foram movidos. Nada foi apagado.
   - **Regra daqui para frente: todo APK de versão nova vai para a subpasta APK (ID `1r1Kt8J7xxD6Gne8OJltLPvQ0LEgVH6YM`), nunca solto na raiz da pasta Minha Despensa.**
2. **Pasta do app** (a que o próprio app cria na conta dele, só com backup): a partir da v2.4.7 o app cria/usa a subpasta **Backup** dentro dela e todo backup novo cai em **Minha Despensa › Backup**, sempre na mesma pasta. Backups antigos soltos na raiz dessa pasta continuam encontráveis na restauração, sem mover nem apagar nada.

## APK instalável (v2.4.7)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v49.apk`
- **Tamanho:** 12.670.331 bytes (~12,1 MB) · **MD5:** `4e6d3bbcb9f9a178847c7e5b8485cd87` (conferido igual no Drive)
- **Versão:** 2.4.7 · **versionCode:** 49 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (certificado SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v48, conferido no bloco de assinatura do APK), instala por cima da v2.4.6 sem perder dados.
- **Drive:** https://drive.google.com/file/d/10IYCujUepbKwx7wsUZe8t4FpgHGxuP2y/view?usp=drivesdk (pasta "Minha Despensa" › subpasta "APK")
- **Build:** GitHub Actions, run 50622020726 (workflow `build-apk.yml`, verde; artefato `minha-despensa-nova-v2.4.7`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `5493d27`)
- **Verificado dentro do APK:** manifesto (pacote `com.marcioconcampos.minhadespensa2`, versionCode 49, versionName 2.4.7), permissões `RECORD_AUDIO` e `CAMERA` presentes, mesma chave da v48, 6 plugins npm em `capacitor.plugins.json` e os plugins locais `NfceWebViewPlugin` e `VoiceInputPlugin` presentes no dex, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `a488a6520f5c68311bd5908eccf16e88`, com `DRIVE_BACKUP_FOLDER_NAME`/`driveFindOrCreateBackupFolder`), Client ID do projeto Google próprio presente 1× (nenhum outro Client ID no arquivo, o do Minhas Finanças ausente), 102 ícones SVG e logo inalterado (615 dos 617 arquivos idênticos aos da v48; mudaram só manifesto e `index.html`), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## O que mudou no app

1. **Destino novo do backup:** "Sincronizar com Google Drive" procura/cria a pasta "Minha Despensa" como sempre e, dentro dela, procura/cria a subpasta "Backup" (busca pelo nome **dentro** da pasta-mãe — uma pasta "Backup" solta em outro lugar do Drive nunca é usada). O envio cai em Minha Despensa › Backup. O id da subpasta fica guardado (amarrado à conta e à pasta-mãe) e é reutilizado: nenhum backup cria pasta duplicada. Se a subpasta for apagada por fora, o próximo envio percebe (404), esquece os ids velhos, recria e tenta de novo uma vez.
2. **Restaurar procura nos dois lugares:** "Restaurar do Google Drive" lista os backups da subpasta Backup **e** os antigos soltos na raiz de "Minha Despensa", juntos, mais novo primeiro, sem duplicar (arquivo nos dois lugares aparece uma vez só) e mostrando onde cada um está. Restaurar não cria pasta à toa: se a subpasta ainda não existir, só os antigos aparecem. Nada é movido nem apagado.
3. **Mensagens da tela:** confirmação do envio, "último envio ao Drive", lista de restauração e o "Saiba mais" de Ajustes mostram o caminho **Minha Despensa › Backup** e explicam que backup antigo solto continua encontrável.
4. **Estado do aparelho:** desconectar a conta Google limpa também os ids da subpasta; restaurar dados (substituir tudo) preserva conta e ids das pastas deste aparelho, como já fazia com a pasta principal. Não há sincronização automática no app — o envio é o botão "Sincronizar", que já segue o destino novo.

## Checks novos (42, em `test/test-v247.js`)

Drive falso com estado (pastas/arquivos com parents de verdade): primeiro backup cria Minha Despensa + subpasta Backup dentro dela e o upload cai na subpasta (não na raiz), ids guardados e último envio registrado na subpasta, confirmação e texto do último envio com o caminho; segundo backup reusa as pastas sem criar de novo e cai na mesma subpasta; Backup já existente reutilizada sem criar nada e backup antigo solto intacto; "Backup" de outro lugar ignorada e a de dentro criada; restauração juntando antigo da raiz + novo da subpasta (ordem, sem duplicar arquivo nos dois lugares, localização de cada um na lista e na tela, origem certa ao restaurar o antigo, nenhuma pasta criada ao listar); sem subpasta, antigo encontrável e listar não cria a subpasta; subpasta apagada por fora recriada no envio seguinte; falha ao preparar a subpasta não marca backup feito; desconectar limpa conta e ids; substituir tudo preserva ids do aparelho; textos/constantes na tela e no código; versão 2.4.7/v49 consistente. As asserções antigas de versão foram atualizadas para 2.4.7/v49, sem afrouxar comportamento.

## Limites honestos (v2.4.7)

- **O login Google real ainda está pendente de confirmação dele** — nada desta entrega foi testado no celular nem na conta real; os testes usam Drive simulado. A subpasta Backup só aparece no Drive dele depois do primeiro "Sincronizar com Google Drive" na v2.4.7 (antes disso, na pasta do app pode não haver subpasta nenhuma — é esperado).
- As duas pastas "Minha Despensa" continuam sendo duas: a dos APKs (organizada com a subpasta APK) e a que o app cria na conta dele (onde nasce a subpasta Backup). Pelo escopo `drive.file`, o app só enxerga o que ele mesmo criou; ele não vê a pasta dos APKs e não dá para unificar as duas pelo app.
- Os dois PDFs de análise continuam soltos na raiz da pasta dos APKs, ao lado da subpasta APK — não foram movidos porque não são APK nem documento de versão.

## Checklist de testes reais para o Marcio

1. **Conferir a organização dos APKs:** abrir a pasta **Minha Despensa** no Drive — tem que aparecer a pasta **APK** (e os dois PDFs de análise). Dentro de APK: todas as versões juntas, da v14 à v49; a mais recente é `minha-despensa-nova-release-v49.apk`.
2. **Instalar a v49 por cima da versão atual** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.4.7 (v49)".
3. **Fazer backup:** em Ajustes › Backup e sincronização, tocar em **☁️ Sincronizar com Google Drive** e entrar com a conta Google. A confirmação tem que dizer **Pasta: Minha Despensa › Backup**.
4. **Conferir no Drive:** abrir a pasta "Minha Despensa" que o app usa (a do backup) — dentro dela tem que estar a pasta **Backup** com o arquivo `minha-despensa-backup-...json` que acabou de enviar. Enviar de novo: cai na **mesma** pasta Backup, sem criar outra.
5. **Restaurar:** tocar em **☁️ Restaurar do Google Drive** — a lista tem que mostrar o backup novo (Minha Despensa › Backup) e, se houver, os antigos soltos (Minha Despensa), cada um com o lugar escrito. Não precisa restaurar de verdade para conferir a lista.
6. Se algo falhar, anotar a **mensagem exata** que apareceu e mandar.

---

# Minha Despensa (novo) — Entrega v2.4.6 (botão 🎤 Falar com reconhecedor de voz nativo do Android)

Data: 20/12/2026. O Marcio relatou: tocava no botão de falar, o app dizia que não escutou, mas na verdade não ativava nada. Causa no código: o único botão de voz do app — "🎤 Falar", ao lado do campo Item no formulário "Adicionar item" da Lista — usava a Web Speech API (`window.SpeechRecognition`/`webkitSpeechRecognition`), que a WebView do Android não implementa de forma utilizável: o microfone nunca abria e qualquer erro virava "Não consegui ouvir". Mesma chave `minhaDespensa_v1`, instala por cima da v2.4.5 sem perder dados. Testes automatizados (reconhecedor simulado/mock, **não** no aparelho real): **2.848 checks, 100% verde** (`npm test` exit 0, 45 suítes, incluindo a nova `test/test-v246.js` com 54 checks).

## APK instalável (v2.4.6)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v48.apk`
- **Tamanho:** 12.668.987 bytes (~12,1 MB) · **MD5:** `f34bea6f79aaeefbcf1560ece40811dc` (conferido igual no Drive)
- **Versão:** 2.4.6 · **versionCode:** 48 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (certificado SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v47, conferido com apksigner), instala por cima da v2.4.5 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1jZ8i7kRmP7IdflHFoGwr6riSeZQYNyvB/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50618055204 (workflow `build-apk.yml`, verde; artefato `minha-despensa-nova-v2.4.6`). O primeiro build (run 50617608283) falhou só na conferência nova do workflow: o manifesto binário guarda as strings em UTF-16 e o grep comum não achava `RECORD_AUDIO` (nem acharia `CAMERA`); conferência corrigida com `strings -e l` e rebuild verde.
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commits `a7f30ed` + `7c7f2bc`)
- **Verificado dentro do APK:** manifesto (pacote `com.marcioconcampos.minhadespensa2`, versionCode 48, versionName 2.4.6), permissão `RECORD_AUDIO` presente (além de `CAMERA` e das demais de sempre), mesma chave da v47, 6 plugins npm em `capacitor.plugins.json` e os plugins locais `NfceWebViewPlugin` e o novo `VoiceInputPlugin` (nome `VoiceInput`) presentes no dex, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `7d8a9a4988afefd96f2a5cfe3d7e3477`), Client ID do projeto Google próprio presente 1× (o do Minhas Finanças ausente), 102 ícones SVG e logo inalterado (612 dos 617 arquivos idênticos aos da v47; mudaram manifesto, `index.html`, dex e baseline), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## O que foi corrigido

1. **Reconhecimento nativo:** plugin local próprio `VoiceInput` (sem dependência nova; mesmo padrão do `NfceWebView`) usando o reconhecedor de fala do Android (`SpeechRecognizer`), idioma pt-BR, resultado parcial ligado. Permissão `RECORD_AUDIO` declarada no manifesto e pedida na hora do uso, ao tocar no 🎤. A Web Speech API ficou só como reserva fora do app (navegador de computador); dentro do app quem ouve é o nativo.
2. **Estados claros na tela:** ao tocar, "🎤 Abrindo o microfone…" (com aviso se o celular pedir permissão); com o microfone aberto de verdade, o botão vira "🔴 Ouvindo… toque para cancelar" e o texto parcial aparece no campo Item enquanto ele fala; segundo toque cancela. O texto final entra na lista da aba aberta, como sempre foi; se não entrar (ex.: item repetido), o texto fica no campo para conferir.
3. **Cada falha com a sua mensagem, nunca "não escutei" sem o microfone abrir:** permissão negada explica o caminho para liberar (Ajustes › Aplicativos › Minha Despensa › Permissões › Microfone); aparelho sem reconhecedor, falta de internet/serviço de voz sem resposta, silêncio, não-entendeu, microfone que não abre, reconhecedor ocupado e português indisponível têm textos próprios.
4. **Workflow:** a verificação dentro do APK agora também exige a classe `VoiceInputPlugin` no dex e `RECORD_AUDIO` no manifesto — sem isso o build falha em vez de entregar botão morto.

## Checks novos (54, em `test/test-v246.js`)

Sucesso com reconhecedor simulado (start em pt-BR, "ouvindo" visível no botão e no estado, parcial preenchendo o campo Item, final entrando na lista, toast de confirmação, listener removido); permissão negada com caminho para liberar e nada adicionado; silêncio, não-entendeu, sem internet, serviço sem resposta, sem reconhecedor, microfone que não abre e português indisponível, cada um com mensagem própria e sem adicionar item; final vazio; segundo toque cancelando; sem plugin e sem Web Speech o botão avisa em vez de fingir ouvir; origem do plugin (registro no MainActivity, `RECORD_AUDIO` no plugin e no manifesto, permissão na hora do uso, reconhecedor nativo, pt-BR, parcial, queries do serviço de voz, códigos de erro próprios, JS chamando o nativo antes da Web Speech, workflow conferindo dentro do APK); versão 2.4.6/v48 consistente. As asserções antigas de versão foram atualizadas para 2.4.6/v48, sem afrouxar comportamento.

## Limites honestos (v2.4.6)

- **O microfone real só o aparelho dele confirma** — nada desta entrega foi testado no celular; os testes usam reconhecedor simulado e a verificação do APK prova que o plugin e a permissão foram dentro do arquivo, não que o reconhecedor do aparelho dele responde.
- O reconhecedor de voz do Android pode precisar de internet (depende do aparelho/serviço); sem conexão, o app agora diz isso com clareza em vez de "não escutei".
- Observação fora do escopo, sem alteração: o Minha Despensa antigo também tem botão de voz com Web Speech API (mesmo problema); no Minhas Finanças não foi encontrado botão de voz. Nenhum dos dois foi tocado.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da versão atual** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.4.6 (v48)".
2. **Falar um item:** na Lista, abrir "➕ Adicionar item" e tocar em **🎤 Falar**. Se o celular pedir permissão de microfone, tocar em **Permitir**. O botão tem que virar **"🔴 Ouvindo… toque para cancelar"** — falar um item (ex.: "banana"): o texto aparece no campo enquanto fala e o item entra na lista com o aviso de confirmação.
3. **Cancelar:** tocar no 🎤 de novo enquanto estiver ouvindo — tem que avisar que cancelou, sem adicionar nada.
4. Se algo falhar, anotar a **mensagem exata** que apareceu e mandar — cada falha agora tem texto próprio, e é ele que diz onde parou (permissão, internet, silêncio…).

---

# Minha Despensa (novo) — Entrega v2.4.5 (nota fiscal sem duplicar itens 5× e pagamento certo: 01-Dinheiro, sem Pix chutado)

Data: 19/12/2026. O Marcio retestou a v2.4.4 no aparelho com a nota real de R$ 16,42 (3 itens: pão 0,346 kg = 4,15; pão 0,494 kg = 5,92; refrigerante 6,35; pagamento em dinheiro código 01, pago 20,00 com troco 3,58): os itens chegaram, mas a conferência mostrou "Itens marcados (15) R$ 82,10", "Total: R$ 82,10" (exatamente 5× os itens e 5× o total) e pagamento "Pix 16,42". Ele foi orientado a cancelar sem confirmar. Diagnóstico no código: cada uma das 5 abas percorridas (NFC-e, Emitente, Produtos e Serviços, Totais, Cobrança) extraía o texto inteiro da página, e a trava anti-duplicação do plugin comparava o texto cru — que muda a cada leitura pelo contador da sessão do ATF — então nunca casava e entraram 5 cópias do painel. O Pix veio do pagamento não lido caindo no padrão (e, com as cópias, o Dinheiro repetido gerava troco inventado que apagava o pagamento). Mesma chave `minhaDespensa_v1`, instala por cima da v2.4.4 sem perder dados. Testes automatizados (fixture/mock e página ATF simulada, **não** no aparelho real): **2.794 checks, 100% verde** (`npm test` exit 0, 44 suítes, incluindo a nova `test/test-v245.js` com 43 checks).

## APK instalável (v2.4.5)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v47.apk`
- **Tamanho:** 12.666.915 bytes (~12,1 MB) · **MD5:** `dc3fd80fa52ad6465641a7617ab3f022` (conferido igual no Drive)
- **Versão:** 2.4.5 · **versionCode:** 47 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (certificado SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v46, conferido no bloco de assinatura do APK), instala por cima da v2.4.4 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1C73WUXXj1blwr4K3sbeRDjKx-biwbgv5/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50560951264 (workflow `build-apk.yml`, verde; artefato `minha-despensa-nova-v2.4.5`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `3eebf99`)
- **Verificado dentro do APK:** manifesto (pacote `com.marcioconcampos.minhadespensa2`, versionCode 47, versionName 2.4.5, label do recurso inalterado — `resources.arsc` idêntico ao da v46), mesma chave da v46, 6 plugins npm em `capacitor.plugins.json` e o plugin local `NfceWebViewPlugin` com `openConsulta`/`cancelConsulta` e as correções (`clippedOut`, `joinWithoutDuplicate`) presentes no dex, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `0876f8d3e70474f3fc78fb7131689c7a`), Client ID do projeto Google próprio presente 1× (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (613 dos 617 arquivos idênticos aos da v46; mudaram manifesto, `index.html`, dex e baseline), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## O que foi corrigido

1. **Origem da multiplicação, no plugin:** o snapshot de cada aba agora é deduplicado pela impressão sem contador/relógio da sessão (a comparação antiga era do texto cru, que muda a cada leitura); a extração de texto visível pula painel escondido/recortado (display/visibility e altura ~0 com overflow hidden, que o `innerText` incluía) e documento repetido/clone; reler limpa os snapshots da tentativa anterior; a leitura manual e o estouro de espera juntam texto visível + completo sem duplicar painel; clique de aba com mousedown/mouseup antes do click (aba antiga pode escutar só mousedown e nunca trocar de painel).
2. **Trava no leitor da nota:** item deduplicado por número + descrição + quantidade + valor, mantendo a primeira ocorrência — item repetido de verdade tem número diferente e fica (o mesmo pão nos itens 1 e 2; PIPPOS e COCA repetidos na nota de 28,72). Item sem número só deduplica se a soma for múltiplo exato do total da nota e a soma deduplicada fechar com ele. Pagamento repetido pelas cópias também é deduplicado conferindo com o total, antes de inferir o troco.
3. **Validação cruzada soma × total:** a conferência mostra o "Total da nota" ao lado da soma; se divergir com todos os itens marcados, avisa com clareza e o rodapé mostra o total da nota, não a soma errada como certa.
4. **Forma de pagamento:** mapeamento inteiro conferido (01 dinheiro, 02 cheque, 03 crédito, 04 débito, 05 crediário, 10 vale alimentação, 11 vale refeição, 12 vale presente, 13 vale combustível, 15 boleto, 16 depósito, 17 Pix, 18 transferência, 19 fidelidade, 20 Pix, 21 crédito em loja, 22 débito em loja, 90 sem pagamento, 99 outros). Leitura da Cobrança pareando forma e valor pela ordem (campo no meio do cartão, valor antes da forma e código sem hífen não quebram), e a reserva não fecha mais a seção no "Forma de Pagamento: -" da aba NFC-e. **Forma não lida nunca vira Pix chutado:** vem sem forma escolhida, com aviso, e confirmar sem escolher é recusado; forma lida sem lançamento direto (cheque, crediário etc.) vem com o rótulo e o código da nota para ele escolher a mais parecida. Troco inferido continua: Dinheiro 20,00 numa nota de 16,42 vira pagamento 16,42 com troco 3,58.

## Checks novos (43, em `test/test-v245.js`)

Painel repetido 5× com contador mudando (formato exato da junção das 5 abas) resultando em 3 itens, soma/total 16,42, 12 cópias removidas, Dinheiro com troco e conferência sem 82,10; DOM com 5 cópias (4 ocultas) idem; nota de 28,72 repetida 5× resultando em 9 itens, total 28,72, débito código 04 uma vez só, confirmação e aviso de duplicidade ao reler; mapeamento inteiro dos códigos (01–99) e 90 sem pagamento; Cobrança com campo no meio, valor antes da forma, código sem hífen, pagamento dividido e reserva com "Forma de Pagamento: -" antes; forma não lida sem Pix (aviso, confirmação recusada até escolher, depois confirma) e cheque com rótulo/código; divergência soma × total com aviso e rodapé no total da nota; item sem número só deduplicando em múltiplo exato (linha idêntica legítima preservada); origem no plugin (impressão, snapshots limpos, junção sem duplicar, painel recortado fora, clique com mouse) e script de automação real extraindo só o painel visível, com clone oculto fora e troca de aba funcionando; versão 2.4.5/v47 consistente. As asserções antigas de versão foram atualizadas para 2.4.5/v47, sem afrouxar comportamento. Nenhuma chave real das notas do Marcio está no código, nas fixtures ou neste documento.

## Limites honestos (v2.4.5)

- **Só o aparelho dele confirma contra o site real** — nada desta entrega foi testado no celular, e o servidor da SEFAZ não responde deste ambiente. A causa da multiplicação é a que o código sustenta (5 abas × página inteira, trava derrotada pelo contador), e as correções são em camadas (origem no plugin + trava no leitor + validação cruzada), mas o reteste com as duas notas é a validação.
- Se a forma de pagamento não for lida, a conferência agora pede a escolha dele em vez de chutar Pix — isso é de propósito, não é erro novo.
- Se aparecer captcha, ele resolve na própria janelinha ou cancela; nada é contornado.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da versão atual** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.4.5 (v47)".
2. **Nota de R$ 16,42 (17:39, dinheiro):** no Estoque, "Ler QR code da nota", escanear o QR dela. A conferência tem que mostrar **3 itens** (pão 0,346 kg = 4,15; pão 0,494 kg = 5,92; refrigerante 6,35), **total R$ 16,42** e pagamento **Dinheiro R$ 16,42** (troco dos 20,00 já descontado). Confirmar e ver os itens no estoque e a compra fechada.
3. **Nota de R$ 28,72 (15:38, débito):** escanear o QR dela e conferir itens e total contra o papel (cartão de débito R$ 28,72, sem itens repetidos) antes de confirmar.
4. **Duplicidade:** escanear de novo uma das duas já guardadas — o app deve avisar que ela já foi importada, sem duplicar.
5. Se alguma falhar, anotar a **mensagem exata** (ela começa com "Etapa: …") e o que a conferência mostrou (quantos itens, total e forma de pagamento) e mandar. Se a forma vier sem escolha com aviso, é só escolher como pagou — o app não chuta mais.

---

# Minha Despensa (novo) — Entrega v2.4.4 (extração da nota na janelinha WebView: iframe de outra origem, leitura manual e falha por etapa)

Data: 19/12/2026. O Marcio retestou a v2.4.3 no aparelho: a janelinha abriu, a nota até apareceu, mas nenhum item chegou ao aplicativo. Diagnóstico no código: o endereço carregado já era o do conteúdo (`www4.sefaz.pb.gov.br`), mas a casca ATF embute a consulta num iframe — e a automação da v2.4.3 descartava em silêncio qualquer iframe de outra origem (`collect()` capturava o erro de acesso e seguia sem relatar), então, se o conteúdo está em outro subdomínio, o script injetado no quadro principal não enxerga formulário, botão Consultar nem abas: a nota aparece para ele, mas nada é clicado nem lido, até o limite de tempo fechar tudo com erro genérico — e o app ainda descartava a mensagem do plugin, mostrando um texto genérico sem dizer onde travou. Somavam-se a busca de botões só por texto exato, a sondagem sem resposta reagendando até o prazo total e nenhuma saída manual quando a nota estava na tela. Mesma chave `minhaDespensa_v1`, instala por cima da v2.4.3 sem perder dados. Testes automatizados (script de automação real extraído do plugin e executado sobre página ATF simulada + fixture/mock, **não** no aparelho real): **2.751 checks, 100% verde** (`npm test` exit 0, 43 suítes, incluindo a nova `test/test-v244.js` com 34 checks).

## APK instalável (v2.4.4)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v46.apk`
- **Tamanho:** 12.663.747 bytes (~12,1 MB) · **MD5:** `1661d593d8e68a165d4f810c73f9b017` (conferido igual no Drive)
- **Versão:** 2.4.4 · **versionCode:** 46 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (certificado SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v45, conferido no bloco de assinatura do APK), instala por cima da v2.4.3 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1MUdVSv0o2hUBK0v5gD39dR1PBov4KRhI/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50556972416 (workflow `build-apk.yml`, verde; artefato `minha-despensa-nova-v2.4.4`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `e5e717c`)
- **Verificado dentro do APK:** manifesto (pacote `com.marcioconcampos.minhadespensa2`, versionCode 46, versionName 2.4.4, label do recurso inalterado — `resources.arsc` idêntico ao da v45), mesma chave da v45, 6 plugins npm em `capacitor.plugins.json` e o plugin local `NfceWebViewPlugin` com `openConsulta`/`cancelConsulta`, botão manual e mensagens de etapa presentes no dex, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `706e644ae47bb4dfb247b51cf328efd0`), Client ID do projeto Google próprio presente 1× (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (612 dos 617 arquivos idênticos aos da v45; mudaram manifesto, `index.html`, dex e baseline), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## O que mudou na janelinha

1. **Iframe de outra origem relatado e contornado pela navegação:** a sondagem agora relata os iframes que não consegue ler (host, caminho, tamanho e — só se for https `.gov.br` oficial — o endereço). Se o conteúdo principal da consulta está num iframe grande de outra origem e ainda não houve clique de consulta, o quadro principal navega direto para esse conteúdo oficial, onde formulário, botões e abas ficam na mesma origem e a automação enxerga tudo. No máximo 3 navegações, nunca repete o mesmo endereço, nunca navega para fora do `.gov.br` e nunca depois de consultar (não perde o resultado já aberto).
2. **Busca tolerante de Consultar/"Exibir em abas"/abas:** texto normalizado sem acento/caixa, aceitando o rótulo com enfeite ("Consultar »", "Exibir em abas (detalhes)"), qualquer elemento clicável (button, input — inclusive botão-imagem pelo `alt` —, a, li, div/span com onclick, role=tab/button), title/aria-label, e tamanho/opacidade estranhos viram penalidade de placar, não rejeição. "Consultar" continua sem casar com "Nova Consulta". Clique que não pega é percebido pelo retorno e tentado de novo já na sondagem seguinte. Esperas por sondagem do conteúdo (700 ms) com limites generosos por etapa (abrir/consultar 90 s, exibir em abas 45 s, prazo total 180 s) e limite próprio para sondagem sem resposta.
3. **Falha sempre diz a etapa, e a janela não fecha sem dizer nada:** toda mensagem de erro começa com a etapa — "Etapa: abrir a consulta — …", "Etapa: consultar a nota — …", "Etapa: exibir em abas — …", "Etapa: ler os itens — …" — e o app preserva essa mensagem em vez de trocar por texto genérico. Se a página carregou mas a automação travou numa etapa, a janela **fica aberta** com a orientação na tela e o botão verde **"Já estou vendo os itens — ler agora"** (visível desde a abertura, com dica no rodapé): ele deixa os itens visíveis na página (tocando em "Exibir em abas" e na aba "Produtos e Serviços" se precisar) e toca no botão, que extrai do estado atual — percorre as abas se elas estiverem lá, clica em "Exibir em abas" se só ele estiver, lê o texto visível se os itens já estiverem na tela, ou abre o conteúdo oficial direto se ele estiver preso num iframe de outra origem. Se ainda não der, a janela continua aberta dizendo o que falta. A sondagem continua na espera manual: se as abas aparecerem, a leitura retoma sozinha.
4. **Casca ATF como no computador:** user-agent de Chrome de computador (mesma versão do Chrome do aparelho), porque o próprio portal avisa que os serviços do ATF não estão disponíveis em dispositivos móveis e o fluxo confirmado foi o de navegador de computador; subrecurso http liberado só do host oficial `.gov.br` (arquivo antigo do ATF em http não mata mais o JavaScript da página; navegação continua só https `.gov.br`, subrecursos só `.gov.br`/reCAPTCHA, cookies limpos antes e ao fechar, nada além da chave é enviado e só para o site oficial, captcha de verdade pausa para ele resolver na janelinha — nunca contornado).
5. **Resto inalterado:** conferência antes de salvar, estoque + fechamento da compra, duplicidade pela chave, nome do mercado lembrado por CNPJ e reserva HTTP quando a WebView falha (com a mensagem de etapa preservada se a reserva também falhar).

## Checks novos (34, em `test/test-v244.js`)

O script de automação real é extraído do `NfceWebViewPlugin.java` e executado sobre páginas ATF simuladas: casca com iframe de conteúdo de outra origem (a automação não enxerga formulário/Consultar — o defeito —, a sondagem relata o iframe oficial grande, iframe fora do `.gov.br` não manda o endereço inteiro, e carregando o conteúdo direto o formulário aparece); máquina de passos no conteúdo direto (preenche 44 dígitos, clica "Consultar »", acha "Exibir em abas (detalhes)" sem confundir "Nova Consulta", clica nas 5 abas e extrai os painéis com os cartões de itens e a Cobrança 01-Dinheiro); botão-imagem pelo `alt` com campo pré-preenchido; falha do plugin com etapa preservada até a mensagem final (inclusive timeout e texto sem itens), prazo de 180 s e título da etapa manual; presença no plugin do botão verde, espera manual, navegação ao iframe oficial só antes de consultar, limite de sondagem sem resposta, as quatro etapas, clique percebido, UA de computador, subrecurso http só oficial, cookies limpos e bloqueio fora do `.gov.br`; versão 2.4.4/v46 consistente. As asserções antigas de versão foram atualizadas para 2.4.4/v46, sem afrouxar comportamento. Nenhuma chave real das notas do Marcio está no código, nas fixtures ou neste documento.

## Limites honestos (v2.4.4)

- **Só o aparelho dele confirma contra o site real** — nada desta entrega foi testado no celular, e o servidor da SEFAZ não responde deste ambiente. A causa do iframe de outra origem é a explicação que o código sustenta (descarte silencioso + nota visível sem leitura), mas se o conteúdo real estiver na mesma origem e o travamento for outro, o botão verde e a mensagem de etapa são o caminho: a janela não fecha mais sem dizer onde parou.
- Se o ATF depender de subrecurso fora de `.gov.br`/reCAPTCHA, esse arquivo continua bloqueado por segurança e a leitura pode cair na espera manual com a etapa nomeada.
- Se aparecer captcha, ele resolve na própria janelinha ou cancela; nada é contornado.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da versão atual** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.4.4 (v46)".
2. **Nota de R$ 16,42 (17:39, dinheiro):** no Estoque, "Ler QR code da nota", escanear o QR dela. A janelinha deve abrir a SEFAZ, consultar sozinha ("Abrindo a SEFAZ…" → "Consultando a nota…" → "Lendo os itens…") e chegar na conferência: pão francês 0,346 kg = 4,15 e 0,494 kg = 5,92, refrigerante 6,35, total 16,42 e pagamento em dinheiro 16,42 (troco dos 20,00 já descontado). Confirmar e ver os itens no estoque e a compra fechada. Se a nota aparecer na tela e nada acontecer, tocar no botão verde **"Já estou vendo os itens — ler agora"** (se precisar, antes tocar em "Exibir em abas" e na aba "Produtos e Serviços" na página).
3. **Nota de R$ 28,72 (15:38, débito):** escanear o QR dela e conferir itens e total contra o papel (cartão de débito 28,72) antes de confirmar, usando o botão verde se a automação não trouxer sozinha.
4. **Duplicidade:** escanear de novo uma das duas já guardadas — o app deve avisar que ela já foi importada, sem duplicar.
5. Se alguma falhar, anotar a **mensagem exata** (ela agora começa com "Etapa: …") e **em que ponto a janelinha parou** (o que estava escrito no topo da janela e o que a página mostrava) e mandar.

---

# Minha Despensa (novo) — Entrega v2.4.3 (nota fiscal PB por janelinha WebView dentro do app)

Data: 19/12/2026. O Marcio retestou a v2.4.2 no aparelho e continuou o mesmo erro: “Não reconheci os itens nessa página da SEFAZ”. A inspeção da consulta real em navegador mostrou por quê: a SEFAZ-PB é uma casca ATF com iframes, o envio é postback/AJAX dentro do iframe, o resultado inicial é o DANFE como imagem e os itens só existem como texto depois do clique JavaScript em “Exibir em abas”, um painel ativo por vez. O HTTP por fora recebia a casca e não tinha como enxergar os itens. Esta versão abre a consulta oficial numa janelinha de navegador (WebView) dentro do próprio app e faz os cliques na página real. Mesma chave `minhaDespensa_v1`, instala por cima da v2.4.2 sem perder dados. Testes automatizados (fixture/mock e página ATF simulada, **não** no aparelho real): **2.717 checks, 100% verde** (`npm test` exit 0, 42 suítes, incluindo a nova `test/test-v243.js` com 31 checks).

## APK instalável (v2.4.3)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v45.apk`
- **Tamanho:** 12.663.347 bytes (~12,1 MB) · **MD5:** `fd943892df91981eb7721e65dd9ef91a` (conferido igual no Drive)
- **Versão:** 2.4.3 · **versionCode:** 45 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (certificado SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v44), instala por cima da v2.4.2 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1bUDo2Ut07oz6KCAaG4EKfVZAQeVSvLVl/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50554230493 (workflow `build-apk.yml`, verde; artefato `minha-despensa-nova-v2.4.3`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `c2cb8fe`)
- **Verificado dentro do APK:** manifesto (pacote, versionCode 45, versionName 2.4.3, label do recurso inalterado), mesma chave da v44, 6 plugins npm em `capacitor.plugins.json` e o plugin local `NfceWebViewPlugin` com `openConsulta`/`cancelConsulta` presentes no dex (plugin local não entra no JSON de plugins), permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `f606be0223298c4d3da9b9cf6e5a34ca`), Client ID do projeto Google próprio presente 1× (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (612 dos 617 arquivos idênticos aos da v44; mudaram manifesto, `index.html`, dex e baseline), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## Como ficou a janelinha

1. **Caminho principal na Paraíba:** ao escanear/digitar a chave, o app abre a consulta oficial do ATF já com a chave pré-preenchida numa janela em tela cheia dentro do app (“Consulta da nota na SEFAZ”), aguarda o formulário, clica em “Consultar”, aguarda o resultado, clica em “Exibir em abas” e percorre as abas NFC-e, Emitente, Produtos e Serviços, Totais e Cobrança, extraindo o texto visível de cada painel (atravessando os iframes da mesma origem) para o leitor de abas já existente. Progresso claro na tela e na janela: “Abrindo a SEFAZ…”, “Consultando a nota…”, “Lendo os itens…”.
2. **Cancelar e tempo limite:** botão “Cancelar consulta” sempre visível na janela, botão voltar do Android cancela, botão “Cancelar leitura” na tela do app e tempo limite generoso (150 segundos). Cancelar não cai silenciosamente no caminho reserva.
3. **Captcha de verdade:** se a SEFAZ apresentar um desafio visível, a automação pausa, a janela mostra a página para ele resolver ali mesmo ou cancelar, e retoma quando a página avança. Nunca contorna proteção; o selo invisível do reCAPTCHA não é confundido com desafio.
4. **Segurança:** navegação só em HTTPS `.gov.br` oficial da consulta; subrecursos só `.gov.br` e hosts do reCAPTCHA; esquemas como `intent:`, `file:`, `content:`, `javascript:` e `data:` bloqueados para navegação; erro de certificado cancela; downloads e popups bloqueados; cookies limpos antes e ao fechar; nada além da chave da nota é enviado e a chave nunca vai para log.
5. **Reserva e resto inalterado:** se a WebView falhar por tempo, erro ou navegação bloqueada, ou o texto vier sem itens, o caminho HTTP anterior é tentado como reserva, com mensagens claras por causa. Conferência antes de salvar, estoque + fechamento da compra, duplicidade pela chave e nome do mercado lembrado por CNPJ continuam como já desenhados. Sem o plugin (por exemplo, fora do Android), o comportamento HTTP anterior continua.

## Checks novos (31, em `test/test-v243.js`)

Parser sobre o texto extraído painel a painel das duas notas (itens em cartões, totais sem R$, data ano-mês-dia, pagamento na Cobrança com troco descontado); WebView como caminho principal na PB com a URL oficial pré-preenchida; progresso, cancelar, tempo limite e captcha sem cair no HTTP; reserva HTTP quando a WebView falha; plugin nativo registrado na MainActivity e protegido das regras de minificação; versão 2.4.3/v45 consistente. O plugin Java também compilou limpo contra a API do Capacitor e a máquina de passos foi exercitada em página ATF simulada (formulário → resultado imagem → abas). Nenhuma chave real das notas do Marcio está no código, nas fixtures ou neste documento.

## Limites honestos (v2.4.3)

- **A WebView só confirma no aparelho real dele** — nada desta entrega foi testado no celular. A primeira leitura pode demorar alguns segundos por causa do site da SEFAZ.
- Se o ATF depender de algum subrecurso fora da lista permitida, a página pode quebrar e a leitura termina em erro claro (com tentativa do caminho reserva), sem salvar nada.
- Cartões de itens recolhidos têm leitura de reserva, mas só a nota real confirma se os itens vêm uma vez só.
- Se aparecer captcha, ele resolve na própria janelinha; se o tempo vencer com captcha aberto, a mensagem diz isso.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da versão atual** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.4.3 (v45)".
2. **Nota de R$ 16,42 (17:39, dinheiro):** no Estoque, "Ler QR code da nota", escanear o QR dela. Deve abrir a janelinha da SEFAZ, consultar sozinha e chegar na conferência: pão francês 0,346 kg = 4,15 e 0,494 kg = 5,92, refrigerante 6,35, total 16,42 e pagamento em dinheiro 16,42 (troco dos 20,00 já descontado). Confirmar e ver os itens no estoque e a compra fechada.
3. **Nota de R$ 28,72 (15:38, débito):** escanear o QR dela e conferir itens e total contra o papel (cartão de débito 28,72) antes de confirmar.
4. **Duplicidade:** escanear de novo uma das duas já guardadas — o app deve avisar que ela já foi importada, sem duplicar.
5. Se alguma falhar, anotar a **mensagem exata** e **em que etapa a janelinha parou** (abrindo, consultando ou lendo os itens) e mandar.

---

# Minha Despensa (novo) — Entrega v2.4.2 (fluxo real da consulta NFC-e PB: formulário ATF + "Exibir em abas")

Data: 19/12/2026. A v2.4.1 corrigiu cookies/redirecionamentos, mas a página real da SEFAZ-PB, observada em navegador na consulta da nota de R$ 16,42, tem outra estrutura: é **formulário + abas**, não uma página direta da nota. Esta versão reproduz esse fluxo no app. Mesma chave `minhaDespensa_v1`, instala por cima da v2.4.1 sem perder dados. Testes automatizados (fixture/mock, **não** no aparelho real): **2.686 checks, 100% verde** (`npm test` exit 0, 41 suítes, incluindo a nova `test/test-v242.js` com 49 checks).

## APK instalável (v2.4.2)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v44.apk`
- **Tamanho:** 12.645.411 bytes (~12,1 MB) · **MD5:** `2ac249f4a03096c3bffed92c7a4b09ea` (conferido igual no Drive)
- **Versão:** 2.4.2 · **versionCode:** 44 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (certificado SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v43), instala por cima da v2.4.1 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1arf97gSK_NgobDIBfhrbWVuJRStGUXFg/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50544414901 (workflow `build-apk.yml`, verde; artefato `minha-despensa-nova-v2.4.2`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `099aa1a`)
- **Verificado dentro do APK:** manifesto (pacote, versionCode 44, versionName 2.4.2, label do recurso inalterado), mesma chave da v43, 6 plugins em `capacitor.plugins.json` (nenhum plugin novo), permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `6f332fc37d09ad41a16fde52a01055f1`, com o fluxo formulário/abas dentro), Client ID do projeto Google próprio presente 1× (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (fora o `index.html` e o manifesto de versão, todos os 617 arquivos do APK são idênticos aos da v43), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## Causa raiz final (página real observada em navegador)

- `https://www.sefaz.pb.gov.br/nfce/consulta` redireciona para o **formulário de consulta do ATF** (`www4.sefaz.pb.gov.br/atf/seg/SEGf_AcessarFuncao.jsp?cdFuncao=FIS_1410&chNFe=`), com sessão de visitante ("Login: visitante", contador de expiração). A URL **não muda** durante todo o fluxo e a chave não aparece na barra: é envio de formulário (POST), não página direta.
- Depois de enviar a chave (durante o envio aparece "Processando a operação solicitada"), a página da função **FIS_1417** mostra os botões **"Exibir em abas"** e **"Nova Consulta"** com a área da nota vazia (o PDF não renderiza). Sem acionar "Exibir em abas", **não há itens no HTML** — era aí que a leitura morria com "Não reconheci os itens nessa página da SEFAZ".
- O resultado em abas (NFC-e, Emitente, Destinatário, Produtos e Serviços, Totais, Transporte, Cobrança, Informações Adicionais) traz os itens em **cartões recolhíveis com rótulos repetidos** (Num. / Descrição / Qtd. / Unidade Tributável / Valor (R$)), **sem preço unitário** na linha recolhida; totais **sem "R$"** ("Valor Total dos Produtos: 16,42", "Valor Total da NFC-e: 16,42"); data de emissão em formato ano-mês-dia (`2026-12-19 17:39:29`); e o pagamento na aba **Cobrança** por código fiscal ("Forma de Pagamento: 01-Dinheiro", "Valor do Pagamento: 20,00"), com o troco **não aparecendo** (pagou 20,00 numa nota de 16,42).
- O reCAPTCHA existe **oculto** na página ("excedendo a cota gratuita") e **não bloqueou** a consulta no navegador.

## O que foi corrigido

1. **Driver do fluxo real, só em `.gov.br` oficial:** segue os redirecionamentos com cookies (semântica de navegador: 303 e 301/302 em POST viram GET; 307/308 preservam método e corpo), **envia o formulário de consulta** com a chave extraída do QR ou digitada (formulário escolhido genericamente pelos campos — `chNFe`/`chaveAcesso`/`chave`/`p`, rótulo/placeholder de chave, ação FIS_1410 — preservando campos escondidos, botão e method/action/enctype, inclusive ação relativa, formulário GET e multipart) e **aciona "Exibir em abas"** pelo mecanismo da própria página (link, formulário/botão, `data-url`, endereço literal ou função inline no `onclick`, atribuições simples de campo/action) **sem executar JavaScript da página**. Se as abas já vierem no HTML (ocultas), lê direto sem nova requisição; página "Processando a operação solicitada" é relida uma vez; **sessão expirada recomeça uma vez** com cookies novos; QR que já cai numa etapa adiantada entra no mesmo fluxo. A chave nunca é enviada para fora de `.gov.br` (redirect ou ação de formulário para fora é recusado).
2. **Leitor da página em abas:** itens pelos cartões de rótulos repetidos (rótulo e valor na mesma linha, em linhas separadas ou colados no DOM), **preço unitário calculado** (valor ÷ quantidade; pão a R$ 11,99/kg), item repetido e kg fracionado preservados, totais sem "R$" com desconto/acréscimo explícito ou implícito, data ano-mês-dia (e o dd/mm/aaaa antigo continua), emitente/CNPJ pelos rótulos (sem capturar o título da aba nem o destinatário) e **pagamento da aba Cobrança por código fiscal** (01 dinheiro, 03 crédito, 04 débito, 10 vale alimentação, 11 vale refeição, 17/20 Pix; cheque, boleto e demais códigos vêm com rótulo claro para ajuste na conferência). O "Forma de Pagamento: -" da aba NFC-e é ignorado. **Troco inferido** quando o pago é maior que o total (20,00 − 16,42 = 3,58), ajustando o pagamento para a conferência fechar. Nota cancelada continua recusada.
3. **Leitores antigos mantidos como reserva** (linhas DANFE, tabela em colunas do ATF, texto em colunas), sem quebrar regressão. Conferência, estoque + fechamento da compra, duplicidade pela chave e nome do mercado lembrado por CNPJ como já desenhados.
4. **Erros claros por causa:** rede/timeout, bloqueio (403/429), redirect para fora do `.gov.br`, sessão expirada, **captcha de verdade** (desafio visível — o reCAPTCHA oculto/"excedendo a cota gratuita" **não** bloqueia o envio, como no navegador; nada de contornar proteção), nota cancelada/não encontrada e formato (com mensagem específica se já abriu em abas ou se voltou à tela de consulta). Nada é salvo em erro e, depois de enviar o formulário, a consulta não é reenviada por outro endereço.

## Checks novos (49, em `test/test-v242.js`)

Nota 1 real em abas (chave sintética válida, itens/valores reais): 3 itens, pão repetido em kg fracionado com preço unitário calculado, totais sem R$, data ISO, emitente/CNPJ, Cobrança 01-Dinheiro 20,00 com troco inferido 3,58, conferência fechando, confirmação alimentando estoque e duplicidade ao reler; nota 2 em abas: linhas reais conhecidas (somam 24,42) + **um item complementar claramente fictício de 4,30** só para a fixture fechar no total real de 28,72 (a foto era parcial), débito código 04, data ISO; variantes do parser (rótulo/valor na mesma linha, Pix 17, códigos 10/11/02/15/20, desconto, cancelada, formulário sem itens); **fluxo HTTP completo simulado** (302 portal→ATF com cookie, POST urlencoded só `.gov.br` com hidden/chave/botão/cookie/referer, "Exibir em abas" acionado pelo formulário dele e não pelo "Nova Consulta"); abas por link, por `onclick` com endereço literal, por função inline e por `data-url`; abas já no DOM oculto sem nova requisição; página "Processando a operação solicitada"; sessão expirada reiniciando uma vez; captcha real sem enviar o formulário; redirect do POST para fora de `.gov.br` recusado; 303/307; formulários GET e multipart; botão comum de consultar com atribuições do `onclick`; versão 2.4.2/v44 consistente. As asserções antigas de versão foram atualizadas para 2.4.2/v44, sem afrouxar comportamento. Nenhuma chave real das notas do Marcio está no código, nas fixtures ou neste documento.

## Limites honestos (v2.4.2)

- A estrutura da página foi **observada em navegador** e as fixtures são fiéis a ela, mas os **nomes reais dos campos do formulário ATF e o mecanismo exato do botão "Exibir em abas" não puderam ser inspecionados no HTML** — o driver os descobre genericamente a partir da página retornada (link/formulário/`onclick`/`data-url`/função inline). Se o botão for AJAX puro montado em JavaScript (requisição construída no script, sem endereço nem formulário no HTML), o app devolve erro claro de formato após o envio e nada é salvo — esse é o principal ponto que só o aparelho confirma.
- **Nada foi testado no aparelho real nesta entrega** — os 2.686 checks são automatizados (jsdom/mock). Se a SEFAZ apresentar captcha de verdade para o app, a mensagem diz isso claramente, nada é salvo e o caminho é abrir o link do QR no navegador e avisar com a mensagem exata.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da versão atual** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.4.2 (v44)".
2. **Nota de R$ 16,42 (17:39, dinheiro):** no Estoque, "Ler QR code da nota", escanear o QR dela e conferir na tela de conferência: pão francês 0,346 kg = 4,15 e 0,494 kg = 5,92, refrigerante 6,35, total 16,42 e pagamento em dinheiro 16,42 (o app desconta o troco dos 20,00). Confirmar e ver os itens no estoque e a compra fechada.
3. **Nota de R$ 28,72 (15:38, débito):** escanear o QR dela e conferir itens e total contra o papel (cartão de débito 28,72) antes de confirmar.
4. **Duplicidade:** escanear de novo uma das duas já guardadas — o app deve avisar que ela já foi importada, sem duplicar.
5. Se alguma falhar, anotar a **mensagem exata** que aparecer e mandar — é ela que diz o próximo ajuste (rede, sessão, captcha ou formato).

---

# Minha Despensa (novo) — Entrega v2.4.1 (correção da leitura da nota fiscal NFC-e a partir de duas notas reais)

Data: 19/12/2026. O Marcio escaneou duas notas reais (loja em Tibiri, Santa Rita-PB; 19/12/2026 15:38, R$ 28,72 no cartão de débito, e 17:39, R$ 16,42 em dinheiro) e o app não conseguiu ler nenhuma. Esta versão corrige a busca e a leitura da nota. Mesma chave `minhaDespensa_v1`, instala por cima da v2.4.0 sem perder dados. Testes automatizados (fixture/mock, **não** no aparelho real): **2.637 checks, 100% verde** (`npm test` exit 0, 40 suítes, incluindo a nova `test/test-v241.js` com 33 checks).

## APK instalável (v2.4.1)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v43.apk`
- **Tamanho:** 12.634.815 bytes (~12,0 MB) · **MD5:** `cadfc235fbf295a4d4824b6c46784bb8` (conferido igual no Drive)
- **Versão:** 2.4.1 · **versionCode:** 43 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (certificado SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v42 e da v41), instala por cima da v2.4.0 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1wjhVPmtsLsEPb8JlPsyxUWyOZ977Ac_3/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50540790020 (workflow `build-apk.yml`, verde; artefato `minha-despensa-nova-v2.4.1`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `5a914a9`)
- **Verificado dentro do APK:** manifesto (pacote, versionCode 43, versionName 2.4.1, label do recurso inalterado), mesma chave da v42, 6 plugins em `capacitor.plugins.json` (nenhum plugin novo), permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `609056a6db665bd4556680809b463341`, com a nova busca da nota dentro), Client ID do projeto Google próprio presente 1× (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (fora o `index.html` e o manifesto de versão, todos os arquivos do APK são idênticos aos da v42), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## Diagnóstico (com as duas notas reais, daqui)

- A consulta da Paraíba **não é uma página só**: `https://www.sefaz.pb.gov.br/nfce?p=<chave>` responde **301** para `/nfce/?p=<chave>` e depois **302** para o sistema ATF, `https://www4.sefaz.pb.gov.br/atf/seg/SEGf_AcessarFuncao.jsp?cdFuncao=FIS_1410&p=<chave>`, que trabalha com **cookie de sessão** (a página oficial de consulta por chave embute esse mesmo ATF num iframe). A página do portal ainda avisa que os serviços do ATF "ainda não estão disponíveis em dispositivos móveis" e que navegador não suportado "pode se comportar de forma inesperada".
- Daqui, o host final `www4.sefaz.pb.gov.br` **fechou a conexão sem responder** (empty reply) nas consultas de diagnóstico e a página final da nota **não pôde ser capturada neste ambiente** — por isso não há fixture capturada da página real nesta entrega (ver limites). As consultas foram poucas, sem martelar o site.
- No código, a busca antiga deixava o HTTP nativo seguir os redirecionamentos sozinho, **sem guardar cookie nenhum entre os saltos**, sem User-Agent de navegador, com timeout de leitura de 25s e **aceitando qualquer status <400 como sucesso** — uma página de redirecionamento/aviso do portal virava "não reconheci os itens". O parser só conhecia linhas DANFE com "(Código: x)" e tabela com cabeçalho na primeira linha. E, na nota em dinheiro, a forma de pagamento pode trazer o valor entregue (20,00) com o troco à parte (3,58): sem descontar o troco, a conferência de uma nota de 16,42 nunca fecha.

## O que foi corrigido

1. **Busca seguindo os saltos no app:** redirecionamentos seguidos um a um (só endereço oficial `.gov.br`; salto para fora é recusado), **cookies guardados e reenviados** entre portal e ATF, Referer do salto, User-Agent de navegador Android identificando o app, timeouts maiores (conexão 20s, leitura 45s) e **uma segunda tentativa** em falha de rede transitória. Página de redirecionamento/aviso nunca é tratada como nota; iframe/meta-refresh oficial dentro do portal é seguido.
2. **Endereço direto da PB:** QR `/nfce?p=...` e chave digitada já pedem `https://www.sefaz.pb.gov.br/nfce/?p=...`, sem o salto 301 inicial.
3. **Parser para o layout real possível:** tabela em colunas do ATF (cabeçalho fora da primeira linha, código em coluna própria, "Quantidade/Unidade/Valor Unitário/Valor Total"), linhas DANFE **sem** "(Código: x)", texto em colunas `nome | qtd | un | preço | total` (só aceita se qtd × preço fecha com o total da linha), loja por "Razão Social/Emitente", CNPJ sem formatação, totais "Total a pagar/Valor total da nota". Item repetido e kg fracionado (0,346 kg) preservados como linhas separadas.
4. **Troco:** pagamento em dinheiro com valor entregue maior que o total é ajustado pelo troco da nota (20,00 − 3,58 = 16,42) para a conferência fechar.
5. **Erros claros:** timeout com mensagem própria ("o site da SEFAZ demorou demais… a consulta da Paraíba costuma ser lenta"), aviso do ATF/redirecionamento com mensagem própria, captcha/cancelada/não encontrada como já eram. Nada é salvo em erro; duplicidade pela chave, conferência, estoque + fechamento e nome do mercado por CNPJ como já desenhados.

## Checks novos (33, em `test/test-v241.js`)

Endereço da PB normalizado (QR, chave digitada e domínio antigo); nota 1 real reconstruída (itens/valores da foto, chave trocada por sintética válida) em tabela de colunas do ATF — 3 itens, pão repetido, kg fracionado, total 16,42, loja/CNPJ/data, troco ajustado, conferência fechando, confirmação alimentando estoque e duplicidade ao reler; nota 2 real (linhas visíveis da foto) sem "(Código: x)" — repetidos, chocolate 3 un = 4,35, total 28,72 no cartão de débito; texto em colunas; aviso do ATF e página 301 como erro claro; cadeia 302 portal→ATF com cookie e Referer reenviados; 301 sem destino e salto para fora do `.gov.br` recusados; 2ª tentativa em falha de rede; timeout com mensagem própria; iframe do ATF seguido; versão 2.4.1/v43 consistente. As asserções antigas de versão foram atualizadas para 2.4.1/v43, sem afrouxar comportamento.

## Limites honestos (v2.4.1)

- **A página final da SEFAZ-PB não foi capturada daqui** (o host `www4` fechou a conexão neste ambiente): as fixtures são reconstruídas com os itens/valores reais das duas notas nos layouts que a página pode ter, **não** HTML capturado da consulta. A validação de verdade é no celular, com as mesmas duas notas (checklist abaixo).
- **Nada foi testado no aparelho real nesta entrega** — os 2.637 checks são automatizados (jsdom/mock). Se a SEFAZ exigir captcha na consulta pelo app, a mensagem agora diz isso claramente e nada é salvo; nesse caso o caminho é abrir o link do QR no navegador e me avisar com a mensagem exata que aparecer.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da versão atual** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.4.1 (v43)".
2. **Nota de R$ 16,42 (17:39, dinheiro):** no Estoque, "Ler QR code da nota", escanear o QR dela e conferir na tela: pão francês 0,346 kg = 4,15 e 0,494 kg = 5,92, refrigerante 6,35, total 16,42 e pagamento em dinheiro 16,42. Confirmar e ver os itens no estoque e a compra fechada.
3. **Nota de R$ 28,72 (15:38, débito):** escanear o QR dela e conferir itens e total contra o papel (10 itens, cartão de débito 28,72) antes de confirmar.
4. **Duplicidade:** escanear de novo uma das duas já guardadas — o app deve avisar que ela já foi importada, sem duplicar.
5. Se alguma falhar, anotar a **mensagem exata** que aparecer e me mandar — é ela que diz o próximo ajuste.

---

# Minha Despensa (novo) — Entrega v2.4.0 (Fase 9 de 9 da reorganização: janelas e pré-lista — FECHAMENTO da sequência)

Data: 18/12/2026. Última fase da reorganização de layout aprovada (9 fases em sequência, resultado final): **busca no topo da janela da pré-lista, grupos na ordem das sub-abas da Lista com atalhos para os 6 tipos, etapas claras na conferência da nota e revisão das outras janelas longas**. Esta é a **versão final que o Marcio vai instalar**, acumulando as 9 fases. Só apresentação/navegação: nenhuma função removida, nenhum cálculo alterado, nomes do Marcio ("Lista do mês", "O resto deste mês", "Não tinha") exatamente como estavam. Mesma chave `minhaDespensa_v1`, instala por cima da v2.3.9 (e de qualquer intermediária) sem perder dados. Testes automatizados (mock/fixture, **não** no aparelho real): **2.604 checks, 100% verde** (`npm test` exit 0, 39 suítes, incluindo a nova `test/test-v240.js` com 50 checks; suíte completa rodada duas vezes, verde nas duas).

## APK final instalável (Fase 9 — resultado final)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v42.apk`
- **Tamanho:** 12.631.323 bytes (~12,0 MB) · **MD5:** `b37bc6bc33c8f3fab2cb0be309f0b04a` (conferido igual no Drive)
- **Versão:** 2.4.0 · **versionCode:** 42 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v41; conferida com androguard — não há `apksigner`/`aapt` neste ambiente), instala por cima da v2.3.9 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1CZssVrMRiUu1twXfFOkJZK45VVeGBjn0/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50391281304 (workflow `build-apk.yml`, verde na reexecução — a primeira tentativa falhou com 429 transitório do Maven Central, sem relação com o código; artefato `minha-despensa-nova-v2.4.0`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `ef58f00`)
- **Verificado dentro do APK:** badging (pacote, versionCode 42, versionName 2.4.0, label "Minha Despensa"), mesma chave da v41, 6 plugins em `capacitor.plugins.json` (nenhum plugin novo), permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `7976fa012d5a900dd9c134bd2b34d5b5`, com a busca da pré-lista e as etapas da nota dentro), Client ID do projeto Google próprio presente 1× (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (fora o `index.html` e o manifesto de versão, todos os arquivos do APK são idênticos aos da v41), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## Como ficou (janelas e pré-lista)

1. **Busca no topo da janela da pré-lista:** campo **"🔎 Buscar produto"** logo abaixo do título, buscando **por nome, sem acento nem maiúscula importar** (padrão do app — "acucar" acha Açúcar, "LEITE" acha os leites). A busca **só localiza**: nunca apaga, desmarca, marca ou adiciona sozinha; o aviso na janela diz quantos itens achou e que nada foi marcado/desmarcado/apagado. **Limpar** (botão ao lado do campo) volta à janela inteira **com a seleção intacta** — quem estava marcado fora do resultado continua marcado. Sem resultado, aviso honesto ("Nenhum produto encontrado… nada foi apagado nem desmarcado").
2. **Grupos preservados e na ordem das sub-abas da Lista:** Mercado, Feira, Farmácia, Açougue, Frios e Limpeza (antes a pré-lista começava pela Feira). No resultado da busca o **cabeçalho do grupo continua visível** (contexto de que tipo é cada item) e a Limpeza mantém **Limpeza da casa / Higiene pessoal**; grupo/subgrupo sem resultado some da exibição, sem tocar no catálogo.
3. **Atalhos para os 6 tipos de compra** numa fileira rolável protegida do deslize (deslizar nela não troca de aba), cada um com a **contagem de itens** (durante a busca, a contagem do resultado; tipo sem resultado fica desabilitado). Tocar rola até o grupo na janela.
4. **Tudo o que já existia, preservado:** 169 itens, **Marcar todos** por grupo (com a busca filtrando, marca **só os itens do grupo que estão no resultado** — item fora da busca não muda de seleção), quantidade/unidade/subdivisão editáveis valendo para a adição e guardados no catálogo, item **"já na lista"** sinalizado e desabilitado também durante a busca, **✏️ Editar pré-lista** com lixeira e confirmação (a busca continua valendo no modo edição), adicionar escolhidos à lista do mês sem duplicar e formulário de item novo (ao adicionar, a busca limpa para o item novo aparecer marcado). **Desmarcar continua sendo só "desta vez não"** — o item fica no catálogo para a próxima compra; apagar para sempre só no Editar pré-lista, com confirmação.
5. **Conferência da nota fiscal (NFC-e) com etapas claras:** no topo da janela, sempre visíveis, **1 Ler a nota → 2 Conferir os itens → 3 Guardar no estoque e fechar a compra** (etapa atual destacada, concluída com ✔), na introdução, na busca à SEFAZ e na conferência. A conferência ganhou títulos de seção (**Itens da nota**, **Loja e valores da nota**, **Como pagou**). Fluxo preservado por inteiro: nomes abreviados editáveis com o original visível, casamento com pré-lista/lista, validade sugerida, nome do mercado lembrado por CNPJ, erros honestos, só endereço oficial .gov.br, chave contra duplicidade — **parser e regra de gravação sem nenhuma mudança**.
6. **Revisão das outras janelas longas** (fechar compra, montar lista do próximo mês, importar receitas; o orçamento essencial/necessário/opcional é painel na Lista, não janela): todas já tinham **rodapé fixo de ação** (sticky, com respiro de rolagem para não cobrir o último item), **título claro** e **voltar do Android fechando a janela** (Fase 8) — conferido uma a uma, sem mudança necessária. Único ajuste: a **confirmação aberta sobre outra janela** (ex.: apagar da pré-lista) agora, ao fechar, mantém o fundo travado enquanto a janela de baixo continua aberta (antes o fundo voltava a rolar por trás).

## A reorganização inteira (9 fases, resultado final nesta v2.4.0)

Sequência aprovada pelo Marcio em 18/12/2026 ("executar as 9 fases em sequência e receber o resultado final"), mantendo os nomes dele ("Lista do mês", "O resto deste mês", "Não tinha"), com cardápio abrindo direto, edição expandindo na linha, "Não tinha" visível no Modo mercado, Estoque expandindo no cartão e explicação recolhida lembrada. Cada fase foi entregue como APK intermediário instalável e testada; **só esta v2.4.0 precisa ser instalada** — ela acumula tudo:

1. **Fase 1 — nomes e textos** (v2.3.2): https://drive.google.com/file/d/166K-Ymlf4Yzb7i7t75f3wfvypbnTxLx3/view?usp=drivesdk
2. **Fase 2 — topo da Lista** (v2.3.3): https://drive.google.com/file/d/1FFSygSqoMv50xw5mAC1Xwfdvw2DGW6tu/view?usp=drivesdk
3. **Fase 3 — linhas da Lista** (v2.3.4): https://drive.google.com/file/d/17w31NYflrF_TWwaBk4HzcLvibsuwtbBU/view?usp=drivesdk
4. **Fase 4 — Estoque, resumo primeiro** (v2.3.5): https://drive.google.com/file/d/174kwtw97d4DZ9OTPh-DudlCNGzZeeUFi/view?usp=drivesdk
5. **Fase 5 — Preços, divisões internas** (v2.3.6): https://drive.google.com/file/d/1Ek7GbVAmyFpWiTd6O2R7KfdpktLAR7uY/view?usp=drivesdk
6. **Fase 6 — Receitas, acabamento** (v2.3.7): https://drive.google.com/file/d/18-mSx7SAweP5SPKxEo69miuSZWjivdbw/view?usp=drivesdk
7. **Fase 7 — Ajustes, backup no topo e painéis recolhíveis** (v2.3.8): https://drive.google.com/file/d/1qjjiUIWSC3fidWNvbQgSl0WYuQfZqR44/view?usp=drivesdk
8. **Fase 8 — Início e camadas gerais** (v2.3.9): https://drive.google.com/file/d/1bfXsFRt-q_mIgs_L413vHf_EnUSdgs46/view?usp=drivesdk
9. **Fase 9 — janelas e pré-lista** (v2.4.0, final): https://drive.google.com/file/d/1CZssVrMRiUu1twXfFOkJZK45VVeGBjn0/view?usp=drivesdk

## Verificação visual

- Capturas em `capturas-v240/` (412×915, temas Padrão e Feira): `prelista-padrao.png`, `prelista-feira.png`, `prelista-buscando-padrao.png`, `prelista-buscando-feira.png` (busca vazia e buscando "leite", com atalhos contando o resultado), `nota-conferencia-padrao.png`, `nota-conferencia-feira.png` (etapas 1✔ → 2 ativa → 3, seções nomeadas, rodapé com total) e uma geral de cada aba reorganizada (`inicio-padrao.png`, `inicio-feira.png`, `lista-padrao.png`, `estoque-padrao.png`, `precos-padrao.png`, `ajustes-padrao.png`), com dados semeados pelo próprio app.
- **Limite honesto:** é renderização em navegador de computador, **não** o aparelho real — tamanho de tela, WebView, toque com o dedo, **busca com o teclado do celular e nota fiscal real só se confirmam instalando e testando** (checklist abaixo).

## Checks novos (50, em `test/test-v240.js`)

Busca na pré-lista (campo no topo, 169 visíveis sem busca, grupos na ordem das sub-abas, atalhos dos 6 tipos com contagem, subgrupos da Limpeza, CSS de 44px+, fileira protegida do deslize); busca por nome (sem acento achando Açúcar, grupo do resultado visível e grupo vazio escondido, atalho sem resultado desabilitado, status honesto, maiúscula achando os 4 leites, subgrupo certo na Limpeza, sem resultado sem apagar nada); seleção intacta (buscar não desmarca fora do resultado, botão contando os escolhidos, limpar voltando aos 169 com caixas marcadas, Marcar todos com busca só no resultado e sem busca no grupo inteiro); regra do dono (desmarcar e reabrir com o item no catálogo desmarcado, sem lixeira fora da edição nem buscando, lixeira no Editar com busca preservada, apagar só com confirmação e fundo travado com a janela aberta); adicionar sem duplicar (já na lista sinalizado buscando, quantidade/unidade ajustadas valendo); nota (3 etapas com ativa/feita, câmera e manual preservados, seções nomeadas, nome abreviado editável e casamento, validade/local, mercado lembrado por CNPJ, rodapé com total e botão da etapa 3, cálculo inalterado); outras janelas (rodapé fixo com respiro, título e rodapé nas 5 janelas longas, voltar fechando pré-lista e nota, sem janela voltando ao padrão); dado antigo abrindo igual com catálogo completado sem perder o item dele, nomes do Marcio, versão 2.4.0/v42 consistente e 6 abas. As asserções antigas de versão foram atualizadas para 2.4.0/v42, sem afrouxar comportamento.

## Limites honestos (v2.4.0)

- **Nada foi testado no aparelho real nesta entrega** — os 2.604 checks são automatizados (jsdom, gesto simulado) e as capturas são de navegador. A validação que falta é instalar por cima da versão atual no celular e conferir com o dedo, **principalmente a busca da pré-lista com o teclado** (foco, limpar, seleção intacta), uma **nota fiscal real** de ponta a ponta e o **voltar do Android** nas janelas.
- É a **versão final da reorganização** (Fase 9 de 9): nada ficou pendente da sequência; as intermediárias v2.3.2–v2.3.9 não precisam ser instaladas.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da versão atual** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.4.0 (v42)".
2. **Pré-lista:** abrir e ver a busca no topo e os atalhos dos 6 tipos; buscar "leite" e "acucar" (sem acento); marcar um item, buscar outra coisa e limpar — o marcado continua marcado; desmarcar um item, fechar e reabrir — ele continua na pré-lista.
3. **Grupos:** conferir a ordem Mercado → Feira → Farmácia → Açougue → Frios → Limpeza e tocar num atalho para cair no grupo.
4. **Nota:** ler o QR de uma nota real e conferir as etapas no topo (1 Ler a nota → 2 Conferir os itens → 3 Guardar no estoque e fechar a compra) até guardar.
5. **Janelas:** fechar compra, montar próximo mês e importar receitas com o rodapé de ação sempre visível; voltar do Android fechando a janela aberta.

---

# Minha Despensa (novo) — Entrega v2.3.9 (Fase 8 de 9 da reorganização: Início e camadas gerais)

Data: 18/12/2026. Oitava fase da reorganização de layout aprovada (9 fases em sequência, resultado final ao fim): **Início com orçamento em números separados e avisos tocáveis, seletor de mês identificado no cabeçalho, voltar do Android em camadas (janela → detalhe → padrão), deslize no detalhe sem trocar de aba e toast embaixo**. Só apresentação/navegação: nenhuma função removida, nenhum cálculo alterado, nomes do Marcio ("Lista do mês", "O resto deste mês", "Não tinha") exatamente como estavam. Mesma chave `minhaDespensa_v1`, instala por cima da v2.3.8 sem perder dados. Testes automatizados (mock/fixture, **não** no aparelho real): **2.554 checks, 100% verde** (`npm test` exit 0, 38 suítes, incluindo a nova `test/test-v239.js` com 53 checks).

## APK intermediário instalável (Fase 8)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v41.apk`
- **Tamanho:** 12.629.031 bytes (~12,0 MB) · **MD5:** `5f92b0433b83a47a74dac0649f1f1978` (conferido igual no Drive)
- **Versão:** 2.3.9 · **versionCode:** 41 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v40; assinatura v2 conferida com androguard — não há `apksigner`/`aapt` neste ambiente), instala por cima da v2.3.8 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1bfXsFRt-q_mIgs_L413vHf_EnUSdgs46/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50388555576 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.3.9`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `0fac30f`)
- **Verificado dentro do APK:** badging (pacote, versionCode 41, versionName 2.3.9, label "Minha Despensa"), mesma chave da v40, 6 plugins em `capacitor.plugins.json` (nenhum plugin novo — o voltar é código na MainActivity chamando o JS), permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `6658f977073cfbfabc4692ce44735a2d`, com os números separados, os avisos tocáveis, o seletor identificado e o voltar em camadas dentro), Client ID do projeto Google próprio presente 1× e igual ao da v40 (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (fora o `index.html`, o manifesto de versão, o `classes.dex` do voltar na MainActivity e os perfis de baseline, todos os arquivos do APK são idênticos aos da v40), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## Como ficou (Início, cabeçalho e camadas)

1. **Orçamento do mês com números separados:** três caixas lado a lado — **Orçamento**, **Gasto** e **Ainda dá para gastar** (estourado: **Passou do orçamento em**, em vermelho) — mesmos valores e mesmo cálculo, sem frase corrida com quatro informações. Mês passado em linha própria e **período indicado** no painel. O resumo de orçamento em **Preços** ganhou o mesmo desenho (título, período e caixas), continua só resumo com link para o Início, sem formulário.
2. **Avisos tocáveis:** cada item de **⏰ Vence logo** e de **⚠️ Está acabando** é um botão (≥44px, com "›"): tocar **troca para o Estoque, limpa busca/filtro, expande o cartão do produto, rola até ele e destaca** por instantes. Produto sem estoque (acabou) não tem cartão: cai no Estoque com aviso honesto. **Vencido/hoje/amanhã com destaque maior** (borda vermelha grossa, fundo de alerta e selo "⚠ Vence hoje/amanhã").
3. **Motivos de "Está acabando" separados:** grupos **📉 Abaixo da quantidade mínima**, **📈 Pela previsão de consumo** (com "Pela previsão: dura cerca de X dia(s)" no item) e, quando existe, **📦 Pouco estoque** — quem está nos dois primeiros fica no grupo do mínimo com os dois motivos escritos. "Jogar na lista" continua.
4. **Seletor de mês global identificado:** um só, no cabeçalho, com **📅 Mês consultado**, alvo de 44px e **mês e ano sempre visíveis por escrito** embaixo (ex.: "Dezembro/2026"). Consultando outro mês, aparece o aviso discreto **"⚠ Você está vendo novembro/2026, que não é o mês atual. Toque para voltar ao mês atual."** — tocar volta ao mês atual e o aviso some. **Período indicado** nos painéis que usam o seletor: orçamento do Início, título de Preços e orçamento-resumo de Preços (gasto/economia já diziam o mês).
5. **Voltar do Android em camadas:** não havia listener — o Android fechava o app de qualquer tela. Agora a MainActivity pergunta ao JS (`window.__mdHandleBack`, sem plugin novo): **janela aberta fecha primeiro** (confirmação, pré-lista, nota, importar etc.; o aviso de não salvo de Ajustes volta como "Ficar aqui"; a câmera do QR cancela a leitura); **sem janela, detalhe dentro da aba** (receita aberta, produto do histórico de Preços) **volta para a lista da aba**; **sem detalhe, comportamento padrão de sempre** (sair do app). Botões visuais "← Voltar para Receitas/Preços" continuam.
6. **Deslize no detalhe:** deslizar **para a direita** no detalhe volta para a lista da aba; deslizar **para a esquerda** no detalhe **não pula de aba** por engano. Fora do detalhe, tudo como já era: deslize no corpo troca de aba (com trava na primeira/última), fileiras roláveis e caixinhas protegidas, menu fixo abaixo do cabeçalho e aviso de alteração não salva de Ajustes valendo em toque e deslize.
7. **Toast embaixo:** saiu do centro da tela para a base (acima da área segura), sem bloquear toque — não cobre o produto/botão que acabou de ser tocado; mensagens de sucesso/erro as mesmas.
8. **Rodapé e identidade conferidos, sem mudar:** privacidade, "Criado por" com nome em destaque e cor do tema, logo interno igual ao da tela inicial, 4 temas, estado vazio do Início preservado e atalhos do Início com os nomes padronizados.

## Verificação visual

- Capturas em `capturas-v239/` (`inicio-padrao.png`, `inicio-feira.png`, `inicio-padrao-pagina-inteira.png`, `inicio-feira-pagina-inteira.png`, `cabecalho-mes-atual-padrao.png`, `cabecalho-mes-anterior-padrao.png`, `cabecalho-mes-anterior-feira.png`, `receita-detalhe-padrao.png`, `receita-detalhe-feira.png`): Chromium headless 412×915 (página inteira 412×2500), com orçamento, compras, estoque vencendo/acabando e receita semeados pelo próprio app, nos temas Padrão e Feira. Conferido nas imagens: cabeçalho com 📅 Mês consultado e mês/ano por escrito, aviso de mês anterior, orçamento em três caixas com período, avisos tocáveis com hoje/amanhã destacados, grupos de motivos separados e detalhe de receita com "← Voltar para Receitas".
- **Limite honesto:** é renderização em navegador de computador, **não** o aparelho real — o seletor de mês do navegador mostra o mês em inglês ("December 2026"); no celular vale o idioma do aparelho, e o mês/ano por escrito embaixo é sempre em português. Tamanho de tela, WebView, toque com o dedo, **voltar do Android e gesto real só se confirmam instalando e testando** (checklist abaixo).

## Checks novos (53, em `test/test-v239.js`)

Orçamento separado (valores iguais ao cálculo, três caixas na ordem, sem frase corrida, mês passado e período, estourado com caixa vermelha, sem orçamento honesto); avisos tocáveis (botões ≥44px, hoje/amanhã urgentes com selo, 2 dias sem urgência, toque trocando para o Estoque limpando busca/filtro, cartão expandido e destacado); motivos separados (grupos mínimo × previsão na ordem, motivo escrito, pouco estoque em grupo próprio, Jogar na lista, toque abrindo no Estoque); seletor de mês (um só no cabeçalho com calendário e rótulo, mês/ano por escrito, aviso escondido no mês atual, aviso no mês anterior, período em Início e Preços, toque no aviso voltando ao atual); voltar (janela fecha ficando no detalhe, detalhe de receita e de Preços voltam à lista, sem detalhe retorna padrão, MainActivity chamando o JS com 6 plugins); deslize no detalhe (esquerda não pula de aba, direita volta à lista, fora do detalhe troca); proteções intactas (caixinha e fileira de chips sem trocar de aba, não salvo barrando e voltar como Ficar aqui); toast (mensagem clara, embaixo e sem bloquear toque, fora do centro); rodapé/identidade/dado antigo (privacidade, Criado por, logo, atalhos, nomes do Marcio, estado vazio, dado antigo abrindo igual com tema); versão 2.3.9/v41 consistente e 6 abas. As asserções antigas de versão foram atualizadas para 2.3.9/v41 e as do orçamento em frase corrida/seletor discreto para o desenho novo desta fase, sem afrouxar comportamento.

## Limites honestos (v2.3.9)

- **Nada foi testado no aparelho real nesta entrega** — os 2.554 checks são automatizados (jsdom, gesto simulado) e as capturas são de navegador. A validação que falta é instalar por cima da v2.3.8 no celular e conferir com o dedo, **principalmente o botão voltar do Android** (janela → detalhe → sair) e o **deslize no detalhe**, que só o aparelho confirma.
- É um APK **intermediário** da Fase 8 de 9; a fase seguinte será delegada depois e nada dela foi antecipado aqui.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v2.3.8** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.3.9 (v41)".
2. **Início:** orçamento em três caixas (Orçamento / Gasto / Ainda dá para gastar); tocar num aviso de validade ou de "Está acabando" e cair no produto aberto no Estoque; hoje/amanhã bem destacados; motivos separados por grupo.
3. **Mês no topo:** 📅 Mês consultado com mês/ano por escrito; voltar um mês e ver o aviso de que não é o mês atual; tocar no aviso e voltar ao mês atual.
4. **Voltar do Android:** abrir uma receita e apertar voltar (volta para a lista, não sai do app); abrir uma janela (ex.: Pré-lista) e apertar voltar (fecha a janela); sem janela nem detalhe, voltar sai como antes.
5. **Deslize no detalhe:** com a receita aberta, deslizar para a direita volta para a lista e para a esquerda não troca de aba.

---

# Minha Despensa (novo) — Entrega v2.3.8 (Fase 7 de 9 da reorganização: Ajustes — backup no topo, painéis recolhíveis)

Data: 18/12/2026. Sétima fase da reorganização de layout aprovada (9 fases em sequência, resultado final ao fim): **Ajustes ganhou o backup no topo, painéis recolhíveis que lembram o estado, aviso de alteração não salva e dias de aviso por seletores**. Só apresentação/ordem e o jeito de escolher os dias: nenhuma função removida, nenhum cálculo alterado, nomes do Marcio ("Lista do mês", "O resto deste mês", "Não tinha") exatamente como estavam, Drive continua opcional (exportar/importar local sem conta nem internet) e o token nunca vai no backup. Mesma chave `minhaDespensa_v1`, instala por cima da v2.3.7 sem perder dados. Testes automatizados (mock/fixture, **não** no aparelho real): **2.501 checks, 100% verde** (`npm test` exit 0, 37 suítes, incluindo a nova `test/test-v238.js` com 56 checks).

## APK intermediário instalável (Fase 7)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v40.apk`
- **Tamanho:** 12.626.159 bytes (~12,0 MB) · **MD5:** `69723c1a0405cbef83cd7d2f9a369412` (conferido igual no Drive)
- **Versão:** 2.3.8 · **versionCode:** 40 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v39; assinatura v2 conferida com androguard — não há `apksigner`/`aapt` neste ambiente), instala por cima da v2.3.7 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1qjjiUIWSC3fidWNvbQgSl0WYuQfZqR44/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50386664887 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.3.8`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `8109871`)
- **Verificado dentro do APK:** badging (pacote, versionCode 40, versionName 2.3.8, label "Minha Despensa"), mesma chave da v39, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `2303508fa852e09c3ff4c795f94e444b`, com o backup no topo, os painéis recolhíveis, o aviso de não salvo e os seletores dentro), Client ID do projeto Google próprio presente 1× e igual ao da v39 (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (fora o `index.html` e o manifesto de versão, todos os arquivos do APK são idênticos aos da v39), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## Como ficou Ajustes (de cima para baixo)

1. **💾 Backup e sincronização no topo, sempre aberto:** primeiro a **data da última cópia e a situação** ("Última cópia: 16/12/2026 20:55 · Situação: cópia registrada neste aparelho, há 2 dias"; sem registro, "ainda não registrada neste aparelho" — a data já era guardada ao exportar/compartilhar/sincronizar, nenhuma data passada foi inventada; cópia com mais de 30 dias avisa os dias), depois **Sincronizar com Google Drive**, **Exportar backup** e **Restaurar do Google Drive** em botões grandes. O resto continua acessível em **"Mais opções de backup"** (recolhido, lembra o estado): conta Google e **Sair da conta Google**, **Importar backup**, **Exportar com senha**, **Compartilhar backup**, **Exportar para Excel**, cópia de antes da restauração, destino em Documentos e o "Saiba mais" de sempre.
2. **🛒 Compras** (começa aberta — é a casa do **orçamento mensal**, com pessoas em casa e forma de pagamento padrão; os resumos no Início/Lista/Preços continuam), **⏰ Validade e alertas**, **🎨 Tema e nome** e **🔒 Bloqueio do aplicativo**: **painéis recolhíveis** que **lembram aberto/fechado neste aparelho** (estado fora do backup; restaurar não muda o que está aberto aqui). Quem configura pela primeira vez não fica perdido: Compras abre, os outros começam recolhidos com o **título dizendo o que tem dentro e o estado atual** (dias de aviso marcados, tema e nome, bloqueio ligado/desligado). O atalho "Ajustar orçamento" reabre Compras.
3. **Salvar por painel mantido** (nada de salvamento automático silencioso) e **aviso de alteração não salva**: mudar um campo de Compras, Validade ou o nome e tentar trocar de aba — por toque ou deslize — abre a escolha **Salvar e sair / Sair sem salvar / Ficar aqui**, dizendo qual painel mudou; nada se perde em silêncio e ninguém fica preso. O que foi digitado também sobrevive a re-render da própria tela (ex.: trocar o tema com o orçamento digitado e não salvo).
4. **Dias de aviso de validade por seletores** (chips "7 dias antes … No dia", toque ≥44px) no lugar de digitar números separados por vírgula. Os valores aceitos são os mesmos de antes (0 a 30): dia já configurado fora da lista padrão (configuração antiga, ex.: 14) ganha o próprio chip marcado; o dado gravado (`expiryAlertDays`/`expiryWarningDays`) e a regra dos avisos são equivalentes, e nenhum chip marcado volta ao padrão 3, 1, 0 (como o campo vazio antes).
5. **⚠️ Zona de perigo isolada no final**, com a confirmação de sempre. Temas, nome, PIN/digital e começo guiado idênticos.

## Verificação visual

- Capturas em `capturas-v238/` (`ajustes-padrao.png`, `ajustes-feira.png`, `ajustes-padrao-pagina-inteira.png`): Chromium headless 412×915 (página inteira 412×2330), com orçamento e última cópia semeados pelo próprio app, nos temas Padrão e Feira. Conferido nas imagens: backup no topo com última cópia/situação e as três ações, Compras aberta no Padrão, Compras recolhida e Validade expandida com os chips no Feira, e na página inteira as "Mais opções de backup" abertas, os painéis recolhidos com resumo e a Zona de perigo no fim.
- **Limite honesto:** é renderização em navegador de computador, **não** o aparelho real — tamanho de tela, WebView e toque com o dedo só se confirmam instalando e testando (checklist abaixo).

## Checks novos (56, em `test/test-v238.js`)

Ordem dos painéis e estado inicial (backup aberto no topo, Compras aberta, demais recolhidos com resumo no título, orçamento em Compras, CSS de 44px); recolher/expandir lembrando o estado (toque expande e grava, lembra ao voltar e no localStorage, atalho do orçamento reabre, estado fora do backup); backup (sem registro com estado honesto, ações principais na ordem situação → Sincronizar → Exportar → Restaurar, demais opções na área expandida sem esconder nenhuma, sair da conta perto do e-mail, data/situação com registro e com cópia antiga, registro da data ao exportar/sincronizar); backup funcionando igual (round-trip importar/restaurar com lista e orçamento, sem PIN/token/painéis, com senha abrindo só com a senha, Excel sem marcar última cópia, exportar baixando e registrando); aviso de não salvo (painel marcado, trocar de aba abre o aviso e fica, três escolhas, Ficar aqui mantendo o digitado, Salvar e sair gravando, Sair sem salvar mantendo o valor antigo sem rascunho fantasma, deslize também avisando, rascunho sobrevivendo à troca de tema); seletores de dias (sem campo de vírgula, chips marcados conforme a configuração, marcar/desmarcar, salvar gravando o mesmo dado, nenhum marcado voltando ao padrão, configuração antiga 14/2 marcada e mantida); temas/PIN/zona de perigo intactos; dado antigo abrindo igual (orçamento/pessoas/pagamento/mínimo, dias marcados, última cópia, estado inicial); versão 2.3.8/v40 consistente e nomes do Marcio intactos. As asserções antigas de versão foram atualizadas para 2.3.8/v40 e as de ordem/campo de dias de Ajustes para o desenho novo desta fase, sem afrouxar comportamento.

## Limites honestos (v2.3.8)

- **Nada foi testado no aparelho real nesta entrega** — os 2.501 checks são automatizados (jsdom, gesto simulado) e as capturas são de navegador. A validação que falta é instalar por cima da v2.3.7 no celular e conferir Ajustes com o dedo (principalmente se os painéis recolhidos ficam claros, se o aviso de não salvo aparece ao sair sem salvar e se os chips de dias são fáceis de marcar).
- É um APK **intermediário** da Fase 7 de 9; as fases seguintes serão delegadas depois e nada delas foi antecipado aqui.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v2.3.7** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.3.8 (v40)".
2. **Ajustes:** backup no topo com a data da última cópia e a situação; Sincronizar, Exportar e Restaurar logo abaixo; o resto em "Mais opções de backup".
3. **Painéis:** Compras, Validade, Tema e nome e Bloqueio recolhendo/expandindo ao tocar no título — e lembrando do jeito que ficaram ao sair e voltar.
4. **Não salvo:** mudar o orçamento sem salvar e tentar trocar de aba — o app pergunta Salvar e sair / Sair sem salvar / Ficar aqui.
5. **Dias de aviso:** em Validade e alertas, marcar/desmarcar os dias nos chips e salvar; os avisos continuam nos dias marcados.

---

# Minha Despensa (novo) — Entrega v2.3.7 (Fase 6 de 9 da reorganização: Receitas — acabamento)

Data: 18/12/2026. Sexta fase da reorganização de layout aprovada (9 fases em sequência, resultado final ao fim): **o cartão de receita ficou moderadamente menor, "O que cozinhar com isto?" começa recolhido, o cardápio da semana subiu e ganhou atalho na Lista**. Só apresentação/ordem: nenhuma função removida, nenhum cálculo alterado (porções, ingredientes, custo e calorias idênticos), nomes do Marcio ("Lista do mês", "O resto deste mês", "Não tinha") exatamente como estavam, formato JSON de receitas intacto. Mesma chave `minhaDespensa_v1`, instala por cima da v2.3.6 sem perder dados. Testes automatizados (mock/fixture, **não** no aparelho real): **2.445 checks, 100% verde** (`npm test` exit 0, 36 suítes, incluindo a nova `test/test-v237.js` com 53 checks).

## APK intermediário instalável (Fase 6)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v39.apk`
- **Tamanho:** 12.622.067 bytes (~12,0 MB) · **MD5:** `b722c1a6b25ece67e4d7264894e7283c` (conferido igual no Drive)
- **Versão:** 2.3.7 · **versionCode:** 39 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v38; assinatura conferida com androguard — não há `apksigner`/`aapt` neste ambiente), instala por cima da v2.3.6 sem perder dados.
- **Drive:** https://drive.google.com/file/d/18-mSx7SAweP5SPKxEo69miuSZWjivdbw/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50384577332 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.3.7`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `70e2a5f`)
- **Verificado dentro do APK:** badging (pacote, versionCode 39, versionName 2.3.7, label "Minha Despensa"), mesma chave da v38, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `1d2ae0a664d7c3bbeb0d60bab2019877`, com o cartão compacto, o recolhido e o atalho dentro), Client ID do projeto Google próprio presente 1× e igual ao da v38 (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (fora o `index.html` e o manifesto de versão, todos os arquivos do APK são idênticos aos da v38), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## Como ficou Receitas (de cima para baixo)

1. **Título, abas Todas/Dieta/Favoritas, chips de refeição e de dificuldade e Nova receita + Importar receitas** — idênticos.
2. **🍲 Sugestões** (gerais primeiro, como já era) na **caixinha com rolagem interna**, agora com **cartões moderadamente menores** em linhas curtas de largura cheia: desenho + nome + **estado** (Dá para fazer / Quase lá / Falta muito), **refeição + dificuldade**, **Tem x de y ingredientes** (com aviso curto de validade, ex.: "item vence amanhã"), **Falta: …** com quantidades, **custo estimado curto** (total, por porção, "parcial"/preço antigo sinalizados — mesmos números de sempre) e os **botões de ação** (Fazer receita ou Jogar o que falta na lista em destaque, Ver receita, Favoritar; alvos de 44px). **Descrição longa e selos secundários** (dieta, favorita, leve sem fritura, congelar, calorias, tempo) **saíram do cartão e ficam só no detalhe**, junto da cobertura completa do custo (x de y com preço e quem está sem preço), dicas e modo de preparo — nada some do app. A caixinha cresceu um pouco (80dvh → 84dvh) junto do cartão menor: **cabem 5 receitas inteiras** (medido em 412×915 com 12 receitas semeadas; antes eram 2 inteiras nessa mesma semeadura realista, cartões de 265–382px; agora cartões de 128–166px e a 6ª aparece cortada indicando rolagem). **6 inteiras exigiriam espremer** as 4 linhas essenciais + botões de 44px — chegou-se a 5 mantendo leitura e alvos, como combinado.
3. **🍅 O que cozinhar com isto? recolhido** logo depois das sugestões: começa fechado (uma linha com o título), **abre ao tocar** e a função é a de sempre (escolher item do estoque e ver as receitas que usam ele, também na caixinha). A escolha e o estado aberto sobrevivem ao re-render.
4. **🗓️ Cardápio da semana logo em seguida, mais alto na tela** (o recolhido economiza bem mais que os 4dvh a mais da caixinha), sem duplicar cadastro: um prato por dia, custo da semana, o que falta e o botão de faltantes, como já era.
5. **Atalho na Lista:** botão **"🗓️ Ver cardápio da semana"** em largura cheia, logo depois da área de comandos (Montar a lista / No mercado) e antes de "Adicionar item" — fácil de encontrar, inclusive com a lista vazia. Tocar **troca para Receitas, rola até o cardápio e destaca** o painel; nenhum formulário duplicado na Lista.
6. **Botões de faltantes padronizados:** "Jogar o que falta na lista" com o mesmo nome/ação em **cartão, detalhe e cardápio** (conferido um a um). Filtros combinando, favoritas, dieta, detalhe, porções, fazer receita com baixa, importar/exportar JSON com conferência e excluir com confirmação: idênticos.

## Verificação visual

- Capturas em `capturas-v237/` (`receitas-padrao.png`, `receitas-feira.png`, `receitas-padrao-pagina-inteira.png`, `lista-padrao.png`): Chromium headless 412×915, com **12 receitas semeadas** pelo próprio app (descrição, selos, estoque e preços), nos temas Padrão e Feira. Conferido nas imagens: cartões compactos com estado/refeição/dificuldade/tem x de y/custo/botões e sem descrição/selos secundários, "O que cozinhar com isto?" recolhido com o cardápio logo abaixo, e o atalho do cardápio na Lista.
- **Receitas inteiras na caixinha (412×915):** **5 inteiras** (+ 14px da 6ª) — antes **2 inteiras** (+ 54px da 3ª) na mesma semeadura; cartão de 265–382px → 128–166px.
- **Limite honesto:** é renderização em navegador de computador, **não** o aparelho real — tamanho de tela, WebView e toque com o dedo só se confirmam instalando e testando (checklist abaixo).

## Checks novos (53, em `test/test-v237.js`)

Cartão compacto (desenho/nome/estado, refeição/dificuldade, tem x de y e o que falta com quantidades, custo curto com os mesmos números e parcial sinalizado, sem descrição longa, sem selos secundários, botões de ação, estrutura em linhas, CSS de 44px e caixinha 84dvh); detalhe com tudo (descrição, dicas, preparo, todos os selos, custo completo com cobertura); estados (dá para fazer com aviso curto de validade, falta muito, custo sem preço sem inventar valor); ordem da tela (filtros/ações → Sugestões → O que cozinhar recolhido → Cardápio) e recolhido (fechado no início, função intacta dentro, abre ao tocar, escolher item mostra as receitas e continua aberto, re-render preserva, recolhe sem apagar a escolha); atalho na Lista (visível depois dos comandos e antes de Adicionar item, sem formulário duplicado, toque troca para Receitas e destaca o cardápio, cardápio de sempre, atalho também com lista vazia); botões de faltantes padronizados nos três lugares com a mesma ação e jogando só o que falta sem duplicar; filtros aba+refeição+dificuldade combinando, dieta e favoritas idênticas; importar JSON com conferência antes de gravar e cartão compacto da importada; cálculos idênticos (custo/por porção/cobertura, porções recalculando, calorias), fazer receita baixando o estoque igual e recusando sem baixar quando falta; excluir com confirmação; gesto na caixinha sem trocar de aba e deslize no corpo trocando; versão 2.3.7/v39 consistente, nomes do Marcio intactos e 6 abas. As asserções antigas de versão foram atualizadas para 2.3.7/v39 e as do cartão/caixinha (descrição e tempo/calorias no cartão, cobertura no cartão, altura da caixinha) para o desenho novo desta fase, sem afrouxar comportamento.

## Limites honestos (v2.3.7)

- **Nada foi testado no aparelho real nesta entrega** — os 2.445 checks são automatizados (jsdom, gesto simulado) e as capturas são de navegador. A validação que falta é instalar por cima da v2.3.6 no celular e conferir Receitas com o dedo (principalmente se os cartões compactos ficam legíveis, se cabem 5 na caixinha na tela dele, se o recolhido abre fácil e se o atalho da Lista cai no cardápio).
- É um APK **intermediário** da Fase 6 de 9; as fases seguintes serão delegadas depois e nada delas foi antecipado aqui.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v2.3.6** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.3.7 (v39)".
2. **Receitas:** cartões menores na caixinha (umas 5 à vista), com estado, refeição, dificuldade, tem x de y, o que falta, custo e botões; descrição e selos só ao abrir a receita.
3. **O que cozinhar com isto?:** recolhido depois das sugestões; tocar abre, escolher um item e ver as receitas dele.
4. **Cardápio da semana:** logo depois do recolhido; e o botão **"Ver cardápio da semana" na Lista** caindo direto nele.
5. **Filtros e ações:** abas/refeição/dificuldade, favoritar, fazer receita e jogar o que falta na lista como antes.

---

# Minha Despensa (novo) — Entrega v2.3.6 (Fase 5 de 9 da reorganização: Preços — divisões internas)

Data: 18/12/2026. Quinta fase da reorganização de layout aprovada (9 fases em sequência, resultado final ao fim): **a aba Preços ganhou divisões internas — Buscar / Comparar / Histórico / Relatórios — com acessos no topo, sem sétima aba**. Os acessos rolam até a seção (padrão do app, como os atalhos de Ajustes; nada é escondido, então filtros, mês selecionado e busca nunca se perdem). Só ordem/apresentação: nenhuma função removida, nenhum cálculo alterado, nomes do Marcio ("Lista do mês", "O resto deste mês", "Não tinha") exatamente como estavam. Mesma chave `minhaDespensa_v1`, instala por cima da v2.3.5 sem perder dados. Testes automatizados (mock/fixture, **não** no aparelho real): **2.392 checks, 100% verde** (`npm test` exit 0, 35 suítes, incluindo a nova `test/test-v236.js` com 49 checks).

## APK intermediário instalável (Fase 5)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v38.apk`
- **Tamanho:** 12.620.667 bytes (~12,0 MB) · **MD5:** `b35d7645640c8ec578163e91c32363ad` (conferido igual no Drive)
- **Versão:** 2.3.6 · **versionCode:** 38 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v37; assinatura v2 conferida com androguard — não há `apksigner`/`aapt` neste ambiente), instala por cima da v2.3.5 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1Ek7GbVAmyFpWiTd6O2R7KfdpktLAR7uY/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50382764326 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.3.6`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `29af8db`)
- **Verificado dentro do APK:** badging (pacote, versionCode 38, versionName 2.3.6, label "Minha Despensa"), mesma chave da v37, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `141cd097468aa1c9c4dfdd5ae86d46c8`, com as divisões de Preços dentro), Client ID do projeto Google próprio presente 1× e igual ao da v37 (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (fora o `index.html` e o manifesto de versão, todos os arquivos do APK são idênticos aos da v37), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## Como ficou Preços (de cima para baixo)

1. **Título** "Preços — Histórico e comparação de preços." e **acessos das divisões no topo** (🔎 Buscar / 🏪 Comparar / 📦 Histórico / 📄 Relatórios, alvos de 44px, fileira protegida do deslize): tocar rola até a seção e marca o acesso ativo; continuam **6 abas principais**, sem sétima aba.
2. **🔎 Buscar** (compras antigas e conferências): a busca no começo, com nome claro — **"Buscar nas compras antigas"**, dizendo que procura nas compras já fechadas, por produto ou mercado, e que não é o estoque (para o que tem em casa, a busca da aba Estoque) — e **"Últimas conferências no caixa" logo junto, depois da busca** (esperado × nota × diferença, como já era).
3. **📦 Histórico** (preço mais recente por produto), **perto da busca**: **"Histórico por produto (preços)"** em **caixinha com rolagem interna** (altura limitada, padrão das receitas) de **cartões compactos** — desenho do próprio item, nome, preço mais recente por unidade de referência (último/médio/menor/maior), **tendência só quando há base comparável** (▲/▼ % desde a compra anterior; sem base, nenhuma tendência inventada), selos de sempre (subiu, acima do teto, sem conteúdo fora da comparação, preço antigo) e contagem de compras. **Tocar no cartão abre o detalhe completo de sempre** (gráfico de evolução, todas as compras, filtros) e voltar retorna às divisões. **Rolar dentro da caixinha nunca troca de aba**; deslize no corpo continua trocando.
4. **🏪 Comparar** (mercado mais barato e economia), em seção própria: **Mercado mais barato** com os tipos de lista, ranking com **cobertura X de Y e item sem preço nomeado**, preço antigo sinalizado, **"Preços usados em cada mercado" recolhidos e expansíveis** e a explicação longa recolhida em **"Como a comparação funciona"**; **economia potencial e economia acumulada** continuam na seção, separadas e nomeadas, só com base comparável — cobertura e economia exatamente como já calculadas.
5. **📄 Relatórios** (gasto, consumo e PDFs): **Gasto do mês junto dos relatórios**, **Consumo e desperdício recolhido** dentro da divisão (depois do gasto), **orçamento só como resumo** (linha com orçamento/gasto/restante/média por compra e link "Ver orçamento no Início"; a configuração continua em Ajustes/Início, sem formulário em Preços) e os **6 relatórios PDF no final, com acesso direto** (gerar + compartilhar como hoje, explicação longa recolhida em "Como funcionam os relatórios").
6. **Nomes das buscas claros e distintos:** "Buscar nas compras antigas" (compras fechadas) × "Histórico por produto (preços)" × busca do Estoque (o que tem em casa). Sem dados, o aviso honesto continua e as 4 divisões e os relatórios aparecem mesmo assim (período vazio não vira número inventado).

## Verificação visual

- Capturas em `capturas-v236/` (`precos-padrao.png`, `precos-feira.png`, `precos-padrao-pagina-inteira.png`): Chromium headless 412×915, com dados semeados pelo próprio app, nos temas Padrão e Feira. Conferido nas imagens: acessos das 4 divisões no topo, busca de compras antigas com as conferências logo abaixo, caixinha do histórico com cartões compactos e tendência (arroz ▲ 25%, café ▼ 10%), Comparar com cobertura e detalhes recolhidos, e Relatórios com gasto, consumo recolhido, orçamento-resumo e os PDFs no final.
- **Limite honesto:** é renderização em navegador de computador, **não** o aparelho real — tamanho de tela, WebView e toque com o dedo só se confirmam instalando e testando (checklist abaixo).

## Checks novos (49, em `test/test-v236.js`)

Divisões e acessos (4 acessos no topo em fileira protegida, sem sétima aba, ordem da página acessos → Buscar/conferências → Histórico → Comparar → Relatórios com gasto → consumo → orçamento → PDFs, nomes das buscas distintos, cada acesso rolando até a seção e marcando o ativo, acesso inválido sem quebrar); Buscar (conferências dentro da divisão depois da busca, esperado × nota × diferença de R$ 0,50, busca por mercado e por produto nas compras antigas, sem resultado dito com honestidade); Histórico (caixinha com rolagem interna e um cartão por produto, CSS de altura limitada, cartão com desenho/nome/preço recente por referência/contagem, redução ▼ 10% e aumento ▲ 25% com selo quando há base, sem tendência inventada sem base, sem conteúdo nomeado fora da comparação, toque abrindo o detalhe completo com gráfico e voltar retornando, deslize na caixinha e na fileira de acessos sem trocar de aba e deslize no corpo trocando); Comparar (totais por mercado idênticos — R$ 23,00 × R$ 37,00 —, cobertura X de Y com item sem preço nomeado, preços usados recolhidos/expansíveis, explicação recolhida, economias separadas, cálculo intacto pela função de sempre, economia só com base comparável 2 de 3, preço por referência intacto); Relatórios (gasto do mês idêntico R$ 104,50, consumo recolhido depois do gasto, orçamento só resumo sem formulário, 6 PDFs no final gerando documento com os dados atuais, explicação recolhida); preservação (navegar pelas divisões não mexe em filtros/mês/período, re-render preserva mês/produto/mercado/período e a busca com resultado, valores idênticos depois); sem dados e dado antigo abrindo igual; versão 2.3.6/v38 consistente e nomes do Marcio intactos. As asserções antigas de versão foram atualizadas para 2.3.6/v38 e as de ordem/nome de Preços para a ordem nova desta fase, sem afrouxar comportamento.

## Limites honestos (v2.3.6)

- **Nada foi testado no aparelho real nesta entrega** — os 2.392 checks são automatizados (jsdom, gesto simulado) e as capturas são de navegador. A validação que falta é instalar por cima da v2.3.5 no celular e conferir Preços com o dedo (principalmente se os acessos no topo rolam para o lugar certo, se a caixinha do histórico rola sem trocar de aba e se os cartões compactos ficam legíveis).
- É um APK **intermediário** da Fase 5 de 9; as fases seguintes serão delegadas depois e nada delas foi antecipado aqui.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v2.3.5** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.3.6 (v38)".
2. **Preços:** os 4 acessos no topo (Buscar / Comparar / Histórico / Relatórios) rolando até cada seção; nenhuma aba nova.
3. **Buscar:** "Buscar nas compras antigas" no começo e as últimas conferências logo abaixo.
4. **Histórico:** caixinha rolando por dentro sem trocar de aba; tocar num produto e ver o detalhe completo; voltar.
5. **Comparar e Relatórios:** mercado mais barato com cobertura; gasto do mês, consumo recolhido, orçamento-resumo e os 6 PDFs no final.

---

# Minha Despensa (novo) — Entrega v2.3.5 (Fase 4 de 9 da reorganização: Estoque — resumo primeiro)

Data: 18/12/2026. Quarta fase da reorganização de layout aprovada (9 fases em sequência, resultado final ao fim): **o Estoque virou resumo primeiro, detalhe ao expandir no próprio cartão** — antes cada cartão mostrava tudo ao mesmo tempo (quantidade, lotes, validade, local, previsão, mínimo, 4 ações, ajustes) e o painel da nota ocupava sempre a primeira tela; agora a lista é de cartões curtos e o detalhe completo abre no cartão que a pessoa quer mexer. Só apresentação/ordem: nenhuma função removida, nenhum cálculo alterado, nomes do Marcio ("Lista do mês", "O resto deste mês", "Não tinha") exatamente como estavam. Mesma chave `minhaDespensa_v1`, instala por cima da v2.3.4 sem perder dados. Testes automatizados (mock/fixture, **não** no aparelho real): **2.343 checks, 100% verde** (`npm test` exit 0, 34 suítes, incluindo a nova `test/test-v235.js` com 56 checks).

## APK intermediário instalável (Fase 4)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v37.apk`
- **Tamanho:** 12.619.007 bytes (~12,0 MB) · **MD5:** `88ac4915f52dcde4df43214d561c7ec8` (conferido igual no Drive)
- **Versão:** 2.3.5 · **versionCode:** 37 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v36; assinatura v2 conferida com androguard — não há `apksigner`/`aapt` neste ambiente), instala por cima da v2.3.4 sem perder dados.
- **Drive:** https://drive.google.com/file/d/174kwtw97d4DZ9OTPh-DudlCNGzZeeUFi/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50379255750 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.3.5`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `cfeb0a1`)
- **Verificado dentro do APK:** badging (pacote, versionCode 37, versionName 2.3.5, label "Minha Despensa"), mesma chave da v36, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `d7d00ac87b477de7823bb9c62b753fa4`, com o resumo do Estoque dentro), Client ID do projeto Google próprio presente 1× e igual ao da v36 (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (fora o `index.html` e o manifesto de versão, todos os arquivos do APK são idênticos aos da v36), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## Como ficou o Estoque (de cima para baixo)

1. **Título** "Estoque — O que tem em casa, por local."
2. **Busca** logo após o título ("🔎 Buscar no estoque — nome ou código", por nome ou código de barras, como já era).
3. **Filtros por local** logo abaixo da busca (Todos/Geladeira/Congelador/Despensa, fileira rolável protegida do deslize — deslizar neles nunca troca de aba) com o **acesso direto permanente "➕ Guardar à mão" ao lado dos filtros**, visível sem rolar: tocar abre o formulário "Guardar um produto à mão" (que continua depois da lista, com o código de barras onde já estava) e rola até ele.
4. **Painel "🧾 Chegou do mercado?" em três estados:**
   - **Compacto** (já há estoque e nenhuma compra aguardando): uma linha com o título, "Pela nota, sem digitar item por item." e o botão **"🧾 Ler QR code da nota"** — função visível, ninguém acha que o QR sumiu, sem ocupar a primeira tela.
   - **Expandido e destacado** (compra aguardando conferência): painel maior com o texto completo e quantos itens aguardam ("Você tem N itens marcados aguardando conferência na lista"). O sinal é o que o app já sabe: **item marcado como pego na lista ainda não foi fechado/guardado** (fechar a compra ou ler a nota baixa os marcados); conferência da nota aberta também conta.
   - **Expandido, com guardar à mão junto** (estoque vazio): texto completo, botão do QR e "➕ Guardar um produto à mão" ao lado (e, se já houver item marcado aguardando, o painel diz isso também). Sem estoque não há o que buscar/filtrar, então busca e filtros só aparecem quando há produto — decisão desta fase.
5. **Cartões resumidos**, um por produto: desenho do próprio item, nome, **quantidade total** (soma dos lotes), **local principal** (o do lote que vence antes — o próximo a usar — com "+1 local" quando há outros), **validade mais próxima** com destaque quando vence logo/venceu ("Vence em 2 dia(s) (20/12)"), selo **"Abaixo do mínimo"** quando é o caso, botão **"Usei 1"** acessível no resumo (kg/litro continua abrindo o campo de quantidade, nunca baixa 1 kg num toque) e **"Detalhes ▾"** evidente (alvos de 44px; tocar no nome/detalhe também expande).
6. **Detalhe ao expandir no próprio cartão** (sem tela nova, como decidido): total/marca/conteúdo, **quantidade mínima** editável, **lotes e validades** editáveis como hoje, **previsão de consumo**, as **4 baixas** (Usei 1, Outra quantidade, Acabou, Joguei fora), **desfazer última baixa**, **conteúdo da embalagem** e **ajustar previsão** — nada some, mesma lógica/validação. **Vários cartões podem ficar expandidos** (abrir um não fecha os outros — decisão desta fase, previsível); "Fechar ▴" volta ao resumo. Busca e filtros continuam encontrando o produto resumido e o filtro sobrevive ao re-render (expandir/baixar não perde a busca).
7. **Explicações recolhidas** depois da lista ("ℹ️ Quantidade mínima, "Acabou" e "Joguei fora"" — os textos da Fase 1 continuam na tela, sem ocupar o topo).
8. **"➕ Guardar um produto à mão"** (formulário recolhido depois da lista, como já era, com código de barras) e **histórico de movimentações** recolhido no final, como já era.

## Verificação visual

- Capturas em `capturas-v235/` (`estoque-padrao.png`, `estoque-feira.png`, `estoque-padrao-pagina-inteira.png`, `estoque-expandido.png`): Chromium headless 412×915, com **44 produtos semeados** pelo próprio app, nos temas Padrão e Feira. Conferido nas imagens: busca e filtros no topo com o "➕ Guardar à mão" ao lado, painel da nota compacto com o botão do QR visível, cartões resumidos com desenho/nome/total/local/validade/Usei 1/Detalhes, e um cartão expandido (Leite, 2 lotes com validades editáveis).
- **Produtos visíveis sem rolar (412×915):** **4 produtos inteiros** (Leite, Ovos, Manteiga, Queijo minas; o 1º a 441px do topo, cartão resumido de ~112px), com o 5º começando — antes cada cartão mostrava tudo e a lista crescia sem limite, com o painel da nota sempre expandido na primeira tela.
- **Limite honesto:** é renderização em navegador de computador, **não** o aparelho real — tamanho de tela, WebView e toque com o dedo só se confirmam instalando e testando (checklist abaixo).

## Checks novos (56, em `test/test-v235.js`)

Três estados do painel da nota (compacto com estoque sem compra aguardando e botão do QR visível sem o texto longo; expandido/destacado com item marcado aguardando, dizendo quantos, voltando ao compacto ao desmarcar; expandido com guardar à mão junto e estoque vazio, abrindo o formulário); ordem da tela (título → busca → filtros → painel da nota → cartões → explicações → guardar → histórico recolhido) e acesso direto ao guardar à mão junto aos filtros abrindo o formulário depois da lista com código de barras; busca/filtros encontrando produto resumido (nome, local, Todos, sem resultado, filtro sobrevivendo ao expandir); resumo com desenho/nome/total somando lotes/local principal do lote que vence antes com "+1 local"/validade mais próxima com destaque/selo "Abaixo do mínimo"/Usei 1 e Detalhes de 44px/detalhe recolhido/sem validade por extenso; expandir no próprio cartão mostrando lotes e validades editáveis, quantidade mínima, previsão e ajustar previsão, as 4 baixas, desfazer e conteúdo da embalagem, vários abertos sem fechar os outros, fechar voltando ao resumo e toque no nome expandindo; baixas idênticas (Usei 1 do resumo baixando do lote que vence antes — FIFO —, resumo atualizando, kg abrindo o campo com sugestão de 0,1 kg); "Acabou" (consumo) × "Joguei fora" (perda com conferência de quantidade/motivo) contados separados e no histórico, desfazer devolvendo a quantidade com trilha (ajuste que reverte o uso); gesto nos filtros sem trocar de aba e deslize no corpo trocando; dado antigo (lotes/mínimo de antes da fase) abrindo igual no resumo e no detalhe, cálculo inalterado; versão 2.3.5/v37 consistente. As asserções antigas de versão foram atualizadas para 2.3.5/v37 e a de ordem do Estoque (v1.6.0) para a ordem nova desta fase, sem afrouxar comportamento.

## Limites honestos (v2.3.5)

- **Nada foi testado no aparelho real nesta entrega** — os 2.343 checks são automatizados (jsdom, gesto simulado) e as capturas são de navegador. A validação que falta é instalar por cima da v2.3.4 no celular e conferir o Estoque com o dedo (principalmente se Usei 1/Detalhes ficam confortáveis lado a lado, se o "➕ Guardar à mão" ao lado dos filtros está fácil de achar e se o painel da nota expande quando há compra marcada aguardando).
- É um APK **intermediário** da Fase 4 de 9; as fases seguintes serão delegadas depois e nada delas foi antecipado aqui.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v2.3.4** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.3.5 (v37)".
2. **Estoque:** busca e filtros no topo; cada produto num cartão curto (desenho, nome, total, local, validade, Usei 1, Detalhes); vários produtos à vista sem rolar.
3. **Detalhes:** tocar em "Detalhes" de um produto e conferir lotes, validades, previsão, quantidade mínima, as 4 baixas, desfazer e conteúdo da embalagem; "Fechar" volta ao resumo.
4. **Usei 1:** baixar pelo resumo e conferir o total; em item de kg, conferir que abre o campo de quantidade.
5. **Nota e guardar:** painel "🧾 Chegou do mercado?" compacto com o botão do QR; marcar itens na lista e voltar ao Estoque para ver o painel expandido; "➕ Guardar à mão" ao lado dos filtros abre o formulário depois da lista.

---

# Minha Despensa (novo) — Entrega v2.3.4 (Fase 3 de 9 da reorganização: linhas da Lista)

Data: 18/12/2026. Terceira fase da reorganização de layout aprovada (9 fases em sequência, resultado final ao fim): **a linha do item virou leitura primeiro, edição ao tocar** — antes a linha era lista e formulário ao mesmo tempo (quantidade, unidade, preço, classificação, "Não tinha" e Remover sempre abertos, linha alta e campos pequenos); agora a linha normal é curta e o formulário só abre no item que a pessoa quer mexer. Só apresentação da linha: nenhuma função removida, nenhum cálculo alterado, nomes do Marcio ("Lista do mês", "O resto deste mês", "Não tinha") exatamente como estavam. Mesma chave `minhaDespensa_v1`, instala por cima da v2.3.3 sem perder dados. Testes automatizados (mock/fixture, **não** no aparelho real): **2.287 checks, 100% verde** (`npm test` exit 0, 33 suítes, incluindo a nova `test/test-v234.js` com 52 checks).

## APK intermediário instalável (Fase 3)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v36.apk`
- **Tamanho:** 12.616.511 bytes (~12,0 MB) · **MD5:** `a54c482394d0b4df7d9ebc843ee7bbdc` (conferido igual no Drive)
- **Versão:** 2.3.4 · **versionCode:** 36 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v35; assinatura v2 conferida com androguard — não há `apksigner`/`aapt` neste ambiente), instala por cima da v2.3.3 sem perder dados.
- **Drive:** https://drive.google.com/file/d/17w31NYflrF_TWwaBk4HzcLvibsuwtbBU/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50376038030 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.3.4`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `12557b4`)
- **Verificado dentro do APK:** badging (pacote, versionCode 36, versionName 2.3.4, label "Minha Despensa"), mesma chave da v35, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `e577dbc0c2884ad536e720f7ab3d7179`, com a linha nova dentro), Client ID do projeto Google próprio presente 1× e igual ao da v35 (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (fora o `index.html`, o manifesto de versão e as classes, todos os arquivos do APK são idênticos aos da v35), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## Como ficou a linha do item

1. **Leitura (linha normal, ~50px de altura):** caixa de marcar (alvo de 44px), desenho do próprio item, nome com **selo discreto da classificação** ao lado (Essencial/Necessário/Opcional — coube na mesma linha do nome, sem alongar a altura; foi a escolha desta fase), detalhe embaixo com quantidade + unidade e preço previsto total do item (sem preço, a estimativa pelo último preço ou "sem preço conhecido", como já era; corredor/categoria/subdivisão continuam no detalhe quando existem) e **lápis ✏️ evidente** (botão de 44px) na direita. Alerta importante (acima do teto, alta de preço, opcional para revisar quando o orçamento estoura) continua visível na leitura, sem precisar expandir.
2. **Edição ao tocar:** tocar no lápis — ou no nome/detalhe — expande a edição **na própria linha** (um item de cada vez; abrir outro fecha o anterior), com todos os campos que já existiam, agora com rótulo e alvo de 44px: Quantidade, Unidade, Preço previsto (R$), Classificação e, na Limpeza, Subdivisão. Editar salva pela mesma lógica e validação de sempre, e a edição continua aberta depois de salvar um campo. Informações secundárias ficam aqui dentro: preço por unidade de referência, sugestão de quantidade e alternativa (troca saudável). Embaixo, as ações: **"Não tinha"** (ou "Voltar para a lista"), **Fechar edição** e **Remover** (com texto, longe do "Não tinha", como já era). Fechar — pelo botão ou pelo lápis — volta à leitura.
3. **Modo mercado:** linha grande e limpa, sem formulário e sem lápis, toque na linha marca/desmarca como já era — e agora **"Não tinha" fica visível numa segunda linha menor dentro do próprio item** (botão de 44px, sem menu escondido e sem sair do Modo mercado); tocar nele registra a falta igual a antes, sem marcar como pego e sem confundir com Remover, que **não existe no Modo mercado** (só fora dele, dentro da edição). Item que faltou mostra "Voltar para a lista" no mesmo lugar. A caixa de marcar no mercado agora alterna uma vez só (antes o toque na caixa também disparava o toque da linha).
4. **Comportamento idêntico:** marcar/desmarcar, marcado vai para o final da seção (desmarcar devolve à posição), "Não tinha" fica com os não marcados, ordenar por corredor vale para os abertos, sub-abas de tipo, barra fixa de fechar compra com total dos marcados e todos os cálculos — nada mudou.

## Verificação visual

- Capturas em `capturas-v234/` (`lista-padrao.png`, `lista-feira.png`, `lista-padrao-pagina-inteira.png`, `lista-edicao.png`, `lista-modo-mercado.png`): Chromium headless 412×915, com 14 itens de exemplo semeados pelo próprio app, nos temas Padrão e Feira. Conferido nas imagens: linha de leitura curta com desenho, nome, selo, detalhe e lápis; edição expandida com os 4 campos rotulados, preço por unidade e as três ações; Modo mercado com "Não tinha" (e "Voltar para a lista" no item que faltou) na segunda linha de cada item, sem Remover.
- **Itens visíveis sem rolar (412×915):** a linha caiu de ~150px para ~50px. Dentro dos 915px da tela agora cabem **5 itens inteiros** (o 1º a 629px do topo), contra **1 inteiro e o 2º começando** na Fase 2. Contando só o espaço acima da barra fixa de fechar compra — que continua igual e cobre a parte de baixo da tela — são 2 itens inteiros e o 3º aparecendo, contra nenhum inteiro acima da barra na Fase 2. A barra em si não foi mexida nesta fase.
- **Limite honesto:** é renderização em navegador de computador, **não** o aparelho real — tamanho de tela, WebView e toque com o dedo só se confirmam instalando e testando (checklist abaixo).

## Checks novos (52, em `test/test-v234.js`)

Linha de leitura com desenho/nome/quantidade/unidade/preço previsto/corredor/selo, caixa e lápis de 44px e nenhum campo editável fora da edição recolhida; sem preço mostrando "sem preço conhecido"; lápis expande e fecha, toque no nome/detalhe também expande, um item editando de cada vez e "Fechar edição" voltando à leitura; todos os campos editáveis salvando igual (quantidade, unidade, preço pela mesma lógica, classificação com selo e guardada no produto, subdivisão da Limpeza) com a mesma validação (quantidade 0 não apaga) e a edição continuando aberta ao salvar; alerta de teto visível na leitura e preço por unidade só na edição; marcar/desmarcar com marcado indo para o final e desmarcar devolvendo à posição, "Não tinha" ficando com os não marcados, corredor valendo para os abertos com marcado no final; Modo mercado sem formulário/lápis/Remover, "Não tinha" visível na segunda linha registrando a falta sem remover e sem sair do modo, "Voltar para a lista" desfazendo, toque na linha e na caixa alternando uma vez só, Remover voltando fora do mercado; Remover funcionando como já era; fechamento e total dos marcados intactos, cálculo inalterado; dado antigo (item marcado sem classificação, item "não tinha" no resto) abrindo igual na linha nova; versão 2.3.4/v36 consistente. As asserções antigas de versão foram atualizadas para 2.3.4/v36, sem afrouxar comportamento.

## Limites honestos (v2.3.4)

- **Nada foi testado no aparelho real nesta entrega** — os 2.287 checks são automatizados (jsdom) e as capturas são de navegador. A validação que falta é instalar por cima da v2.3.3 no celular e conferir a linha nova com o dedo (principalmente se o lápis e a caixa de marcar ficam confortáveis e se o "Não tinha" do Modo mercado está fácil de acertar sem marcar o item sem querer).
- É um APK **intermediário** da Fase 3 de 9; as fases seguintes serão delegadas depois e nada delas foi antecipado aqui (a barra fixa de fechar compra, em especial, continua como estava).

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v2.3.3** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.3.4 (v36)".
2. **Lista:** cada item numa linha curta (desenho, nome, quantidade, preço, lápis); tocar no lápis abre a edição na própria linha e "Fechar edição" volta.
3. **Editar:** mudar quantidade, unidade, preço e classificação de um item e conferir que salvou e o total acompanhou.
4. **Modo mercado:** "Não tinha" visível embaixo do nome de cada item; tocar nele registra a falta sem sair do modo e sem marcar o item; Remover não aparece no mercado.
5. **Marcar e fechar:** marcar itens (vão para o final da seção) e conferir a barra de Fechar compra com o total dos marcados, como antes.

---

# Minha Despensa (novo) — Entrega v2.3.3 (Fase 2 de 9 da reorganização: topo da Lista)

Data: 18/12/2026. Segunda fase da reorganização de layout aprovada (9 fases em sequência, resultado final ao fim): **os produtos aparecem mais cedo na aba Lista** — antes a pessoa encontrava sub-abas + dois blocos de comandos empilhados + painel de orçamento aberto + formulário antes do primeiro item; agora a tela de compras começa mostrando a lista. Só apresentação/agrupamento: nenhuma função removida, nenhum cálculo alterado, nomes do Marcio ("Lista do mês", "O resto deste mês", "Não tinha") exatamente como estavam. Mesma chave `minhaDespensa_v1`, instala por cima da v2.3.2 sem perder dados. Testes automatizados (mock/fixture, **não** no aparelho real): **2.235 checks, 100% verde** (`npm test` exit 0, 32 suítes, incluindo a nova `test/test-v233.js` com 45 checks).

## APK intermediário instalável (Fase 2)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v35.apk`
- **Tamanho:** 12.614.703 bytes (~12,0 MB) · **MD5:** `a920810755cd2726b08d4a7ac2ee9433` (conferido igual no Drive)
- **Versão:** 2.3.3 · **versionCode:** 35 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v34; assinatura v2 conferida com androguard — não há `apksigner`/`aapt` neste ambiente), instala por cima da v2.3.2 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1FFSygSqoMv50xw5mAC1Xwfdvw2DGW6tu/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50373953244 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.3.3`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `b87c669`)
- **Verificado dentro do APK:** badging (pacote, versionCode 35, versionName 2.3.3, label "Minha Despensa"), mesma chave da v34, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `bae83c4bd62885fc8496e5ca836eb852`, com a área compacta e o orçamento recolhido dentro), Client ID do projeto Google próprio presente 1× e igual ao da v34 (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (arquivos de ícone/`res` iguais aos da v34), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## Como ficou o topo da Lista (de cima para baixo)

1. **Sub-abas de tipo** (Mercado, Feira, Farmácia, Açougue, Frios, Limpeza) em fileira rolável protegida do deslize — deslizar nelas nunca troca de aba, como antes.
2. **Área única compacta de comandos**, com os dois grupos lado a lado também no celular (antes empilhavam em duas caixas) e rótulos visíveis: **Montar a lista** (📋 Pré-lista em destaque, Montar lista do próximo mês, Repetir compra do mês passado) e **No mercado** (🛒 Modo mercado em destaque, Compartilhar lista, Ordenar por corredor). Pré-lista e Modo mercado são o primeiro botão de cada grupo, maiores (48px), a um toque, sem esconder; os demais têm alvo de toque de 44px — o espaço veio do agrupamento, nunca de encolher botão.
3. **Alerta de orçamento**, só quando a estimativa passa do limite: aviso vermelho visível aqui no topo ("⚠ A estimativa das listas passa do que resta do orçamento em R$ X") com botão "Ver orçamento" que abre a seção recolhida — o aviso essencial durante a compra não some sem deixar rastro. Sem estouro, nenhum alerta.
4. **➕ Adicionar item** recolhido, logo após a área de comandos, com "Mais detalhes" como já era.
5. **Os itens**: "Lista do mês" e "O resto deste mês" (nomes intactos, com as explicações da Fase 1). As linhas dos itens não foram mexidas — são a Fase 3.
6. **💰 Orçamento e estimativa da lista** recolhido **depois dos itens** (fechado por padrão, estado lembrado ao re-renderizar, mesmo padrão dos outros painéis recolhidos). O resumo fechado mostra a estimativa e, se passar do limite, "⚠ acima do orçamento". Dentro, tudo igual: estimativa, Total previsto × Estimativa, classificação essencial/necessário/opcional, gasto efetivo, alternativas mais baratas, campo e botão de salvar o orçamento mensal.
7. **Barra fixa de fechar compra** mantida (sticky embaixo, em fluxo — no fim da rolagem fica depois do último item, sem cobrir nada), com Total previsto, Estimativa e Marcados.

No Modo mercado continua como era: o grupo "Montar a lista" some, ficam as ações de uso no mercado em linha, o formulário some e o Fechar compra fixo permanece; o alerta de orçamento e a seção recolhida continuam acessíveis.

## Verificação visual

- Capturas em `capturas-v233/` (`lista-padrao.png`, `lista-feira.png`, `lista-padrao-pagina-inteira.png`): Chromium headless em largura de celular (412×915), com 11 itens de exemplo semeados pelo próprio app, nos temas Padrão e Feira. Conferido nas imagens: grupos lado a lado com rótulos, Pré-lista e Modo mercado em destaque, nenhum botão cortado, "Adicionar item" recolhido e os primeiros itens já na primeira tela — **o 1º item inteiro e o 2º começando, sem rolar** (topo do 1º item a 646px de 915px de altura). São só 2 itens à vista porque a linha do item ainda é alta (quantidade, unidade, preço, classificação, Não tinha, Remover) — enxugar a linha é a Fase 3, não foi antecipado aqui.
- **Limite honesto:** é renderização em navegador de computador, **não** o aparelho real — tamanho de tela, WebView e toque com o dedo só se confirmam instalando e testando (checklist abaixo).

## Checks novos (45, em `test/test-v233.js`)

Área única com os dois grupos rotulados e ordem dos 6 comandos; Pré-lista/Modo mercado em destaque (CSS 48px, demais 44px, grupos lado a lado sem empilhar no celular); os 6 comandos funcionando em um toque (pré-lista e próximo mês abrem, corredor liga/desliga, compartilhar ligado, repetir responde, Modo mercado liga/desliga e traz o grupo de volta); ordem do topo (sub-abas → comandos → Adicionar item → Lista do mês → item → O resto deste mês → orçamento → fechar); orçamento recolhido por padrão com estimativa no resumo, abrindo ao toque, estado lembrado, conteúdo completo (classificação, campo, salvar) e expandido continuando depois dos itens; alerta de estouro visível no topo antes dos itens com "Ver orçamento" abrindo a seção, resumo com ⚠, cálculo inalterado (estimativa/estouro nos mesmos valores) e alerta sumindo sem estouro; formulário acessível logo após os comandos com "Mais detalhes" recolhido e adicionar funcionando; gesto nas sub-abas sem trocar de aba e deslize no corpo trocando; fechamento intacto (barra fixa, totais, abre a conferência), lista vazia igual, nomes do Marcio intactos e versão 2.3.3/v35 consistente. As asserções antigas de versão foram atualizadas para 2.3.3/v35, sem afrouxar comportamento.

## Limites honestos (v2.3.3)

- **Nada foi testado no aparelho real nesta entrega** — os 2.235 checks são automatizados (jsdom, gesto simulado) e as capturas são de navegador. A validação que falta é instalar por cima da v2.3.2 no celular e conferir o topo da Lista com o dedo (principalmente se os botões lado a lado ficam confortáveis e se o alerta de orçamento aparece quando deve).
- É um APK **intermediário** da Fase 2 de 9; as fases seguintes serão delegadas depois e nada delas foi antecipado aqui (a linha do item, em especial, continua como estava).

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v2.3.2** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.3.3 (v35)".
2. **Lista:** comandos numa área só, "Montar a lista" à esquerda e "No mercado" à direita; Pré-lista e Modo mercado grandes; primeiros itens já aparecendo sem rolar.
3. **Orçamento:** tocar em "💰 Orçamento e estimativa da lista" depois dos itens e conferir que abre com tudo dentro; se a lista passar do orçamento, o aviso vermelho aparece no topo mesmo com a seção fechada.
4. **Adicionar item:** botão logo abaixo dos comandos abre o formulário como antes.
5. **Gestos e fechamento:** puxar as sub-abas de tipo para o lado sem trocar de aba; barra de Fechar compra fixa embaixo como antes.

---

# Minha Despensa (novo) — Entrega v2.3.2 (Fase 1 de 9 da reorganização: nomes e textos)

Data: 18/12/2026. Primeira fase da reorganização de layout aprovada (9 fases em sequência, resultado final ao fim): **só texto de tela** — nenhum cálculo, fluxo, dado ou navegação mudou, nenhuma função foi removida. Os nomes do Marcio ("Lista do mês", "O resto deste mês", "Não tinha") ficaram exatamente assim, agora com a diferença explicada na tela. Mesma chave `minhaDespensa_v1`, instala por cima da v2.3.1 sem perder dados; dado antigo e backup antigo abrem iguais (identificadores internos intactos — ver abaixo). Testes automatizados (mock/fixture, **não** no aparelho real): **2.190 checks, 100% verde** (`npm test` exit 0, 31 suítes, incluindo a nova `test/test-v232.js` com 41 checks).

## APK intermediário instalável (Fase 1)

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v34.apk`
- **Tamanho:** 12.613.763 bytes (~12,0 MB) · **MD5:** `3e6941d356a7f2578fa5f8752a8d140d` (conferido igual no Drive)
- **Versão:** 2.3.2 · **versionCode:** 34 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v33; assinatura v2 conferida com androguard — não há `apksigner`/`aapt` neste ambiente), instala por cima da v2.3.1 sem perder dados.
- **Drive:** https://drive.google.com/file/d/166K-Ymlf4Yzb7i7t75f3wfvypbnTxLx3/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50371809389 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.3.2`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `6d557e5`)
- **Verificado dentro do APK:** badging (pacote, versionCode 34, versionName 2.3.2, label "Minha Despensa"), mesma chave da v33, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `2d5e5a2e1798fa3db484fb6a8c00ca20`, com os textos novos dentro), Client ID do projeto Google próprio presente 1× e igual ao da v33 (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (arquivos de ícone/`res` iguais aos da v33), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## O que mudou (só texto)

### 1. Nomes repetidos padronizados (mesma função, mesmo nome)
- Lista: "Repetir mês passado" → **"Repetir compra do mês passado"** (igual ao Início).
- Receitas: "Falta → lista" (cartão), "O que falta → lista" (detalhe) e "Gerar lista do que falta" (cardápio) → **"Jogar o que falta na lista"** nos três lugares.
- Cartão de receita: "Fazer" → **"Fazer receita"**.
- Montar lista do próximo mês: o botão sem seleção dizia só "Adicionar escolhidos à lista" → **"Adicionar escolhidos à lista do próximo mês"** (igual ao texto com contagem).

### 2. Abreviações por extenso
- "Voltar p/ lista" → **"Voltar para a lista"**; "Ver ›" (histórico de preços) → **"Ver detalhes"**.
- Receita: "Tempo de preparo (min)" → **"(minutos)"**, selo "40 min" → **"40 minutos"**, "kcal por porção" → **"calorias por porção"** (cartão, detalhe, conferência de importação e formulário).
- Seletor de unidade: **"un" aparece como "unidade"** — só a exibição; o valor gravado continua sendo o identificador `un` (ver "Identificadores" abaixo). kg/g/L/ml ficaram como estão: são os símbolos do rótulo da embalagem.

### 3. Explicações curtas no lugar certo
- **"Lista do mês" × "O resto deste mês"** (nomes intactos): subtítulo em cada seção — "A compra principal do mês — é para cá que os itens novos entram." / "Reposições e o que faltar depois, ainda neste mês."
- **"Total previsto" × "Estimativa da lista"**: no painel de orçamento da Lista — o total previsto soma só os preços digitados; a estimativa usa o preço digitado e, onde não tem, o último preço registrado (item sem nenhum preço fica fora). No mesmo painel, a classificação de cada item: essencial = não pode faltar; necessário = importante; opcional = dá para cortar se passar do orçamento.
- **Economia potencial × acumulada** (Preços e relatório em PDF): potencial virou **"Economia potencial desta lista — antes de comprar"** ("quanto você ainda pode economizar…") e acumulada **"Economia acumulada — [mês] (já comprado)"** (compara o que já foi pago nas compras fechadas com a média dos outros mercados; se pagou a mais, o app diz).
- **Quantidade mínima** (era só "Mínimo" no cartão): rótulo por extenso no cartão, explicação uma vez no topo da lista do Estoque (é o ponto de reposição: abaixo dela o produto aparece em "Está acabando" no Início), "Quantidade mínima padrão no estoque" explicado em Ajustes e aviso "Quantidade mínima de X atualizada." O selo "Abaixo do mínimo" continua.
- **"Média por ida ao mercado" → "Média por compra"** (Início, Preços e relatórios), com a conta dita: "gasto do mês dividido por N compras fechadas". Mesmo cálculo.
- Outros rótulos da análise: **"Acabou" (consumo) × "Joguei fora" (perda)** explicado no topo do Estoque; **"Nome do proprietário" → "Seu nome"** (topo do app e saudação do Início); **"Preço médio por referência" → "Preço médio por kg/L/un"** conforme o produto, e "Sem preço por quilo, litro ou unidade"; exemplo dos dias de aviso explicado em Ajustes ("3, 1, 0 avisa 3 dias antes, 1 dia antes e no dia do vencimento").

### Identificadores internos conferidos (nada quebrou)
Texto trocado é só apresentação. Continuam iguais: chave de dados `minhaDespensa_v1`; unidade gravada `un` (o seletor mostra "unidade", o `value` e o dado seguem `un`, e `normalizeUnit('unidade')` já devolvia `un`); `part` `mes`/`resto`; `state` `nao-tinha`; ids de prioridade/dificuldade/refeição; campo `ceiling` (preço teto), `defaultMinStock`, `ownerName`. Check automatizado novo abre um dado antigo (item `un` no resto marcado "não tinha", mínimo padrão, orçamento, nome) e confere tudo preservado e a tela mostrando os nomes dele. Cálculos conferidos com os mesmos números de antes (total previsto × estimativa, economia potencial, média por compra) na suíte nova, além das 2.149 verificações existentes.

### Checks novos (41, em `test/test-v232.js`)
Nomes dele intactos com as explicações e no texto compartilhado; nomes padronizados iguais entre abas (repetir, jogar o que falta, próximo mês); abreviações por extenso com `value="un"` preservado e item gravado com `unit: 'un'`; diferença total previsto × estimativa com as contas nos mesmos valores; economia potencial/acumulada rotuladas e explicadas na tela e no relatório, conta igual; quantidade mínima explicada e valor inalterado; média por compra com a conta dita e valor igual; dado antigo abrindo igual; versão 2.3.2/v34 consistente. As asserções antigas de versão e as que citavam os textos trocados foram atualizadas para os textos novos, sem afrouxar comportamento.

## Limites honestos (v2.3.2)

- **Nada foi testado no aparelho real nesta entrega** — os 2.190 checks são automatizados (jsdom/fixture). A validação que falta é instalar por cima da v2.3.1 no celular e conferir os textos novos nas telas (principalmente se "Jogar o que falta na lista" e "Quantidade mínima" cabem bem nos cartões).
- É um APK **intermediário** da Fase 1 de 9; as fases seguintes serão delegadas depois e nada delas foi antecipado aqui.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v2.3.1** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.3.2 (v34)".
2. **Lista:** subtítulos embaixo de "Lista do mês" e "O resto deste mês"; botão "Repetir compra do mês passado"; painel de orçamento explicando Total previsto × Estimativa.
3. **Início/Preços:** cartão "Média por compra"; em Preços, "Economia potencial — antes de comprar" e "Economia acumulada (já comprado)".
4. **Estoque/Ajustes:** explicação da quantidade mínima e de Acabou × Joguei fora; em Ajustes, "Seu nome" e "Quantidade mínima padrão no estoque".
5. **Receitas:** botão "Jogar o que falta na lista" no cartão e no detalhe; tempo em minutos e calorias por extenso.

---

# Minha Despensa (novo) — Entrega v2.3.1 (filtro de dificuldade + caixinha de receitas com rolagem interna)

Data: 17/12/2026. Os dois pedidos do Marcio na tela Receitas: (1) "tem as categorias fáceis né... médio ou difícil... a gente não tem nenhum marcador pra gente selecionar isso" e (2) as receitas "dentro de uma caixinha... uma [janelinha] que a gente rola ali e vê tipo quatro, cinco receitas... do que ficar aquela tela gigante". Mesma chave `minhaDespensa_v1`, instala por cima da v2.3.0 sem perder dados; nenhum dado, cálculo ou função removido — só filtro novo e apresentação da lista. Testes automatizados (mock/fixture, **não** no aparelho real): **2.149 checks, 100% verde** (`npm test` exit 0, 30 suítes, incluindo a nova `test/test-v231.js` com 45 checks).

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v33.apk`
- **Tamanho:** 12.612.991 bytes (~12,0 MB) · **MD5:** `e284433161ae49cbc403b03f6417d260` (conferido igual no Drive)
- **Versão:** 2.3.1 · **versionCode:** 33 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v32; assinatura v2 conferida com androguard — não há `apksigner`/`aapt` neste ambiente), instala por cima da v2.3.0 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1zlars-_UjIZpd0wVXoGCo4-qG_zSxaJy/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50184400886 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.3.1`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `557a9b0`)
- **Verificado dentro do APK:** badging (pacote, versionCode 33, versionName 2.3.1, label "Minha Despensa"), mesma chave da v32, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `a8a7baa1e40420f916249dbdf3bcfc08`, com o filtro de dificuldade e a caixinha dentro), Client ID do projeto Google próprio presente 1× e igual ao da v32 (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (arquivos de ícone/`res` iguais aos da v32), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## O que mudou

### 1. Marcador de dificuldade para selecionar
- Nova fileira **"Dificuldade:"** logo abaixo da de refeição, no mesmo padrão visual (rótulo fixo à esquerda + chips numa fileira única rolável na horizontal, toque ≥44px, chip ativo marcado): **Todas / Fácil / Média / Difícil**, cada um com a contagem.
- **Combinável** com as abas (Todas/Dieta/Favoritas) e com o filtro de refeição: dá para pedir, por exemplo, Dieta + Almoço + Fácil. A contagem de cada fileira respeita a aba e o outro filtro, então o número do chip é exatamente o que aparece ao tocar nele. O título da lista sinaliza o recorte ("Sugestões para você · 🍽️ Almoço · Fácil") e o vazio explica o recorte inteiro, sem sumir os chips.
- **Decisão sobre receita sem dificuldade ("Sem marcar"):** ela continua aparecendo em "Todas" (nunca some sem explicação) e ganha o chip **"Sem marcar" só quando existe alguma no recorte atual** (ou quando ele está selecionado, para poder desfazer) — assim dá para achar as que faltam marcar sem um chip morto ocupando a fileira quando está tudo marcado.
- Arrastar a fileira de dificuldade para o lado rola só a fileira e **nunca troca de aba** (mesma proteção da v2.2.2, estendida aos chips novos); toque simples seleciona normalmente.

### 2. Caixinha de receitas com rolagem interna
- A lista de sugestões da aba/filtros atuais fica dentro de uma **caixinha de altura limitada** (até 80% da altura da tela, teto de 760px) com **rolagem dentro dela**: rola ali dentro para ver o resto, em vez de a página ficar gigante com cento e tantas receitas. "O que cozinhar com isto?" e o cardápio da semana ficam **logo abaixo da caixinha**, alcançáveis com uma rolagem curta da página.
- Indicação de que há mais: o próximo cartão aparece **cortado** na borda de baixo da caixinha, a barra de rolagem fina fica visível e, com mais de 5 receitas, um aviso diz quantas são ("📜 30 receitas — role dentro da caixinha para ver todas.").
- **Quantas cabem à vista:** o cartão de receita é alto (nome, selos, descrição, o que tem/falta, custo estimado e 3 botões — cerca de 190–240px no celular), então na caixinha cabem **umas 3 inteiras + a próxima cortada** (perto das "quatro, cinco" que ele imaginou; para caberem 5 inteiras teria que enxugar o cartão e tirar informação dele). Dentro da caixinha o cartão ficou um pouco mais compacto (botões numa linha só, selo de status no topo), **sem tirar informação nenhuma**.
- Com poucas receitas a caixinha **encolhe** (só altura máxima, sem espaço vazio feio) e o aviso de rolagem some.
- Os resultados de **"O que cozinhar com isto?"** seguem o mesmo padrão (também podem ser muitos); o **cardápio da semana não** (são só 7 dias fixos).
- **Gestos:** rolar dentro da caixinha (vertical ou horizontal) nunca troca de aba — a proteção de gesto da v2.2.2 foi estendida à caixinha — e a rolagem da página fora dela continua normal (ao chegar no fim da caixinha, continuar rolando segue para o resto da tela). Deslize fora da caixinha e das fileiras continua trocando de aba como antes.

### 3. Telas vizinhas (só relato, sem mudança nesta versão)
- **Estoque:** a lista de produtos também cresce sem limite (um cartão por produto, sem caixinha); o histórico de movimentações já fica recolhido num painel que só abre ao tocar. Se o estoque crescer muito, o mesmo problema das receitas aparece ali.
- **Preços:** o "Histórico por produto" lista todos os produtos sem limite e, dentro de um produto, "Todas as compras" lista todas as compras dele; as "Últimas conferências" já são limitadas a 20. Também é candidato à caixinha se ele quiser — **nada foi mudado nessas telas nesta versão**, como combinado.

### Checks novos (45, em `test/test-v231.js`)
Filtro de dificuldade combinando com abas e refeição (incl. os três juntos), contagens das duas fileiras respeitando o outro filtro, receita sem dificuldade em "Todas" + chip "Sem marcar" aparecendo/sumindo conforme o recorte, vazio explicado com o recorte inteiro, caixinha presente com altura limitada e rolagem interna (CSS), todas as receitas dentro dela, aviso de contagem, "O que cozinhar com isto?" na caixinha e cardápio fora, gesto simulado dentro da caixinha e nos chips de dificuldade sem trocar de aba (e deslize fora trocando), versão 2.3.1/v33 consistente. As asserções antigas de versão foram atualizadas, e o recorte dos 6 chips de refeição em `test-v221.js` passou a ir até a fileira de dificuldade.

## Verificação visual

- Capturas em `capturas-v231/` (`receitas-padrao.png`, `receitas-feira.png`, `receitas-feira-pagina-inteira.png`): Chromium headless em largura de celular (412px), com 30 receitas de exemplo semeadas pelo próprio app, nos temas Padrão e Feira. Conferido nas imagens: fileira "Dificuldade:" com contagens abaixo da de refeição, caixinha com borda e barra de rolagem, 3 cartões inteiros + o 4º cortado, aviso "30 receitas — role dentro da caixinha", e na página inteira "O que cozinhar com isto?" e o cardápio logo abaixo da caixinha, rodapé "Versão 2.3.1 (v33)".
- **Limite honesto:** é renderização em navegador de computador, **não** o aparelho real — a rolagem interna com o dedo, o tamanho da tela e a WebView do celular do Marcio só se confirmam instalando e testando (checklist abaixo).

## Limites honestos (v2.3.1)

- **Nada foi testado no aparelho real nesta entrega** — os 2.149 checks são automatizados (jsdom, gesto simulado) e as capturas são de navegador. A validação que falta é instalar por cima da v2.3.0 no celular e fazer o checklist abaixo, principalmente rolar dentro da caixinha com o dedo.
- Na caixinha cabem umas 3 receitas inteiras + a próxima cortada, não 5 inteiras — o cartão completo é alto; enxugar mais exigiria tirar informação do cartão (descrição/custo/botões), o que não foi feito sem ele pedir.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v2.3.0** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.3.1 (v33)".
2. **Dificuldade:** em Receitas, tocar em Fácil/Média/Difícil e conferir que só aparecem as daquela dificuldade, com as contagens batendo; combinar com uma refeição (ex.: Almoço + Fácil) e com a aba Dieta/Favoritas; se tiver receita sem dificuldade, conferir o chip "Sem marcar".
3. **Caixinha:** com muitas receitas, rolar **dentro da caixinha** com o dedo para ver o resto — tem que rolar só ali dentro, sem trocar de aba e sem a página fugir; depois rolar a página e conferir que "O que cozinhar com isto?" e o cardápio estão logo abaixo.
4. **Gestos:** puxar os chips de dificuldade para o lado e soltar (fica em Receitas); deslizar no resto da tela continua trocando de aba.

---

# Minha Despensa (novo) — Entrega v2.3.0 (unidades do cotidiano, sem duplicidade, com conteúdo da embalagem)

Data: 17/12/2026. Execução da análise aprovada pelo Marcio ("vamos eliminar essas duplicidades e usar os nomes que fazem sentido no uso cotidiano"): embalagens e medidas de cozinha novas, duplicidades resolvidas, conteúdo da embalagem para a baixa sair fracionada e pré-lista falando a língua da compra real. Mesma chave `minhaDespensa_v1`, instala por cima da v2.2.2 sem perder dados; backup antigo e JSON de receitas antigo continuam funcionando. Testes automatizados (mock/fixture, **não** no aparelho real): **2.104 checks, 100% verde** (`npm test` exit 0, 29 suítes, incluindo a nova `test/test-v230.js` com 72 checks).

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v32.apk`
- **Tamanho:** 12.611.055 bytes (~12,0 MB) · **MD5:** `999d5de0cf1c84a159a86080cf2a47b3` (conferido igual no Drive)
- **Versão:** 2.3.0 · **versionCode:** 32 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v31; assinatura v2 conferida com androguard — não há `apksigner`/`aapt` neste ambiente), instala por cima da v2.2.2 sem perder dados.
- **Drive:** https://drive.google.com/file/d/183AVTLz98vQYnJKdxv7cXWxIUCm0SPLb/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50175366733 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.3.0`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`, commit `bb4ef46`)
- **Verificado dentro do APK:** badging (pacote, versionCode 32, versionName 2.3.0, label "Minha Despensa"), mesma chave da v31, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `1429b9333d2c1447626c32c86a391488`, com as unidades novas dentro), Client ID do projeto Google próprio presente 1× e igual ao da v31 (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (arquivos de ícone/`res` iguais aos da v31), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## O que mudou

### 1. Unidades novas, em todos os seletores
- **Embalagens/recipientes:** caixinha, garrafa, sachê, bisnaga, bandeja, cartela, barra, rolo (pote já existia, não duplicou).
- **Medidas culinárias:** colher de chá, colher de sobremesa, colher de sopa, xícara, copo.
- Valem na lista, estoque, pré-lista, receita (cadastro em texto e importação JSON), fechamento, código de barras, conferência da nota (NFC-e: PCT→pacote, CX→caixinha, bandeja/frasco/garrafa e afins mapeados) e cadastro rápido ("1 garrafa Azeite", "2 colheres de sopa de Azeite").
- **Não entraram:** frasco (usar garrafa ou sachê), vidro (usar pote) e envelope (usar sachê). Se um desses nomes vier de fora (importação/dado antigo), o app traduz uma vez para garrafa/pote/sachê — eles nunca aparecem em seletor.

### 2. Duplicidades eliminadas, sem quebrar dado gravado
- **Decisão (nome canônico, o do cotidiano):** `pacote` (não `pct`), `caixinha` (não `cx`) e `colher de sopa` como a colher padrão (não `colher` genérica).
- Só o nome canônico aparece na interface e é gravado daqui para frente. Dado antigo gravado com `pct`/`cx`/`colher` (lista, estoque, receita, pré-lista, preço, backup) é normalizado na leitura para o canônico, **sem mudar quantidade** — nenhum dado antigo vira unidade errada. Alias também aceita plural, sem acento e maiúscula ("Garrafas", "SACHES", "colheres de sopa").

### 3. Conteúdo da embalagem e baixa fracionada
- Dá para cadastrar quanto vem dentro de 1 embalagem (garrafa de azeite de 500 ml, caixinha de leite de 1 L, sachê de gelatina de 50 g, bisnaga de 200 g): no cartão do produto no **Estoque** ("Conteúdo da embalagem"), ao **guardar um produto à mão**, na **pré-lista** (modo de edição) e no **fechamento** da compra (campo que já existia para preço por referência — é o mesmo cadastro, sem conceito duplicado). Tudo opcional, nada obriga.
- Com o conteúdo conhecido, o cruzamento receita × estoque e a baixa convertem: receita pede 15 ml (ou 1 colher de sopa) de Azeite e o estoque tem 1 garrafa de 500 ml → **tem**, e ao fazer a receita baixa **0,03 garrafa** (sobra 0,97), lote a lote em FIFO, com a movimentação registrando a fração e o pedido original.
- **Medidas culinárias em ml (padrão documentado):** colher de chá 5 ml, colher de sobremesa 10 ml, colher de sopa 15 ml, xícara 240 ml, copo 200 ml. Convertem entre si e com L/ml; com conteúdo cadastrado, cruzam com a embalagem (1 xícara de leite baixa 0,24 da caixinha de 1 L).
- **Sem conteúdo cadastrado, comportamento atual continua:** embalagem não vira ml/g inventado, contável continua 1 para 1 (estoque antigo em `un` casa com a garrafa nova do mesmo produto) e a tela deixa claro o que falta — na receita, o ingrediente em falta vem com o aviso para cadastrar o conteúdo; no cartão do estoque, "conteúdo da embalagem não cadastrado" com o campo para preencher.

### 4. Pré-lista com nomes do cotidiano (169 itens, sem duplicar)
Trocas aplicadas item a item (unidade antiga → nova):
- **Garrafa:** Azeite, Óleo de soja, Vinagre, Água com gás, Mel, Refrigerante (eram `un`); Álcool, Amaciante, Água sanitária, Desinfetante, Detergente, Desengordurante, Limpa-vidros, Shampoo, Condicionador (eram `un`).
- **Caixinha:** Leite, Leite condensado, Creme de leite, Suco (eram `un`); Chá, Curativo adesivo, Cotonete (eram `cx`); Sabão em pó (era `pct`).
- **Bisnaga:** Ketchup, Mostarda, Maionese, Creme dental, Protetor solar (eram `un`).
- **Sachê:** Gelatina, Molho de tomate, Fermento (eram `un`); Canela, Colorau, Cominho, Orégano, Pimenta-do-reino (eram `pct`).
- **Pote:** Azeitona, Extrato de tomate, Margarina, Requeijão, Iogurte, Hidratante (eram `un`).
- **Pacote** (era `pct`): Morango congelado, Queijo ralado, Achocolatado, Aveia, Café, Carvão, Flocão de milho (cuscuz), macarrões (3), Pão, Biscoito, Coco ralado, Farinha de rosca, Leite em pó, Lentilha, Milho de pipoca, Polvilho, Tapioca (goma), Bacon, Queijo coalho, Gaze, Papel higiênico, Absorvente, Algodão, Palha de aço, Lenço umedecido.
- **Barra:** Chocolate, Goiabada, Manteiga, Sabonete (eram `un`); Sabão em barra (era `pct`).
- **Bandeja:** Morango (era `pct`). **Rolo:** Papel toalha, Saco de lixo (eram `pct`). **Lata:** Inseticida, Desodorante (eram `un`).
- Ficaram como estavam, por serem o nome certo: Ovos 30 `un`, itens de feira/açougue em kg/maço/un, Ervilha/Milho verde/Atum/Sardinha em lata, Whey protein em pote, Queijo minas e Salame em `un`.
- **Migração da pré-lista já gravada (uma vez, flag `preListUnitsV230`, que vai no backup):** item do catálogo ainda na unidade antiga da semente recebe a embalagem nova; **se ele ajustou a unidade para outra coisa, fica como ele deixou** (ex.: Leite em 2 L continua 2 L); quantidade nunca muda, item apagado não volta, nada duplica. O produto cadastrado na unidade antiga acompanha (total do estoque passa a falar "garrafa"); **lote antigo no estoque não é reescrito** — continua casando por conversão 1 para 1 com a embalagem nova.

### 5. Arquivo de estrutura atualizado
- `estrutura-receitas-para-chatgpt.txt` reescrito na v2.3.0: unidades novas, nomes do cotidiano, orientação de embalagem (garrafa/pote/sachê/caixinha/bisnaga), medidas culinárias com os ml de cada uma, conteúdo da embalagem explicado, regra do nome exato com a pré-lista atualizada (cada item com a embalagem entre parênteses), exemplo elaborado novo (Azeite em colher de sopa, Sal em colher de chá) e texto pronto para colar no ChatGPT. O exemplo importa sem erro (check automatizado).

### 6. Backup e mescla
- Unidades novas e conteúdo da embalagem (produto, lote e pré-lista) vão no backup e voltam na restauração/mescla; a flag da migração também vai.
- **Backup antigo, sem conteúdo e sem a flag, não apaga o conteúdo atual** (mescla e restauração) e passa pela migração única sem voltar `pct`/`cx` para a tela.

### Checks novos (72, em `test/test-v230.js`)
Unidades novas no enum e em lista/estoque/pré-lista/receita/cadastro rápido; duplicados fora do enum e alias antigo normalizado sem mudar quantidade; conteúdo convertendo no cruzamento e na baixa (15 ml e 1 colher de sopa de garrafa de 500 ml → 0,03; copo da caixinha de 1 L; sachê de 50 g em gramas); medidas culinárias convertendo; sem conteúdo = comportamento atual com aviso na tela; estoque antigo em `un` casando com garrafa; pré-lista com embalagens novas; migração respeitando ajuste dele e item apagado; importação com unidades novas e antigas; exemplo do arquivo atualizado; backup round-trip e mescla com backup antigo; fechamento/pré-lista alimentando o conteúdo; versão 2.3.0/v32 consistente. Asserções antigas de versão (e as 6 que esperavam `pct`/`cx`/`un` onde o nome mudou) foram atualizadas para o canônico, sem afrouxar comportamento.

## Decisões documentadas
- Canônicos: **pacote, caixinha, colher de sopa**. Frasco/vidro/envelope não são unidades; só alias de entrada (frasco→garrafa, vidro→pote, envelope→sachê).
- Medidas: chá 5 ml, sobremesa 10 ml, sopa 15 ml, xícara 240 ml, copo 200 ml.
- Conteúdo da embalagem reaproveita o cadastro que já existia para preço por referência (produto), podendo variar por lote quando aquela compra é de outro tamanho; pré-lista guarda o conteúdo padrão do item. Sem conteúdo, nenhuma equivalência é inventada.
- Contável × contável continua 1 para 1 (é o que faz o estoque antigo em `un` casar com a embalagem nova); exceção: conteúdo em unidades cadastrado manda quando um lado é `un` (caixinha de ovos com 12 un).
- Molho de tomate ficou **sachê** e Extrato de tomate **pote** (embalagem real mais comum), mesmo sendo "molhos" — garrafa ficou para os líquidos de garrafa (azeite, óleo, vinagre, mel, refrigerante, água com gás). Maionese ficou **bisnaga**, como ketchup e mostarda, conforme a análise aprovada. Nenhum conteúdo padrão foi semeado na pré-lista (tamanho de embalagem varia; quem cadastra é ele, uma vez).

## Limites honestos (v2.3.0)

- **Nada foi testado no aparelho real nesta entrega** — os 2.104 checks são automatizados (jsdom, mock/fixture). A validação que falta é instalar por cima da v2.2.2 no celular e fazer o checklist abaixo.
- A conversão embalagem × ml/g só acontece **depois** de cadastrar o conteúdo daquela embalagem; antes disso, receita em colher/ml de item em garrafa/caixinha aparece como falta, com o aviso do que cadastrar.
- Peso não cruza com volume (bisnaga de 200 g não vira ml) e medida culinária é volume: tempero em pó pedido em colher só cruza com estoque em ml/L/colher, não com sachê em gramas sem conteúdo em ml — para esses, pedir em g ou cadastrar o conteúdo na unidade certa.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v2.2.2** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.3.0 (v32)".
2. **Pré-lista:** abrir a pré-lista e conferir as embalagens novas (Azeite em garrafa, Leite em caixinha, Gelatina em sachê, Ketchup em bisnaga, Café em pacote, Chá em caixinha) — e que nada que você tinha ajustado mudou.
3. **Conteúdo da embalagem:** no Estoque, guardar 1 garrafa de Azeite informando o conteúdo de 500 ml (ou cadastrar no cartão do Azeite que já estiver lá).
4. **Receita em colher:** abrir/criar uma receita pedindo 1 colher de sopa de Azeite — tem que mostrar que tem; fazer a receita e conferir que o estoque baixou só a fração (de 1 garrafa para 0,97).
5. **Importar receita nova:** importar um JSON do ChatGPT com as unidades novas (sachê, caixinha, colher de sopa, xícara) e conferir a conferência sem erro.
6. **Seletores:** trocar a unidade de um item da lista e ver os nomes novos (caixinha, garrafa, sachê, bisnaga, bandeja, cartela, barra, rolo, colheres, xícara, copo) — sem pct/cx/colher sozinha.

---

# Minha Despensa (novo) — Entrega v2.2.2 (deslizar as fileiras roláveis não troca mais de aba)

Data: 17/12/2026. Correção do conflito relatado pelo Marcio no aparelho (v2.2.1): na tela Receitas, ao puxar os chips de refeição (Café, Almoço, Janta...) para o lado para rolar a fileira, ao soltar o app mudava para outra página/aba. Mesma chave `minhaDespensa_v1`, instala por cima da v2.2.1 sem perder dados; nenhum dado, cálculo ou função mudou — só o gesto. Testes automatizados (mock/fixture, **não** no aparelho real): **2.032 checks, 100% verde** (`npm test` exit 0, 28 suítes, incluindo a nova `test/test-v222.js` com 29 checks de gesto simulado).

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v31.apk`
- **Tamanho:** 12.604.115 bytes (~12,0 MB) · **MD5:** `9fab58b732132f41bb445be7d2a9eed6` (conferido igual no Drive)
- **Versão:** 2.2.2 · **versionCode:** 31 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v30; assinatura v2 conferida com androguard — não há `apksigner`/`aapt` neste ambiente), instala por cima da v2.2.1 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1-lHYz4Nt8_PbquSMJBUnIZt2zDHKsrX7/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50173146801 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.2.2`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)
- **Verificado dentro do APK:** badging (pacote, versionCode 31, versionName 2.2.2, label "Minha Despensa"), mesma chave da v30, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `5f3ad359c572db73fb9ba9160f1c38f6`, com a correção do gesto dentro), Client ID do projeto Google próprio presente 1× e igual ao da v30 (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (igual ao da v30), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## O que mudou

- **Causa:** a navegação por deslize entre abas (`initSwipeNav`, `touchstart`/`touchend` no `#main`) só ignorava gestos começando em campos (`input,select,textarea`). Puxar uma fileira rolável gerava deslocamento horizontal maior que o limiar (70px) e, ao soltar, o mesmo gesto era lido como troca de aba.
- **Correção:** no `touchstart`, antes de começar a acompanhar o gesto, o app verifica se o toque começou sobre uma fileira rolável horizontal (`startsOnHorizontalScroller`): as fileiras conhecidas `.meal-chips` (chips de refeição em Receitas) e `.subtabs` (sub-abas Todas/Dieta/Favoritas em Receitas, tipos de compra na Lista e em Preços > Mercado mais barato, filtros de local no Estoque) — ou qualquer outro contêiner com `overflow-x: auto/scroll` e conteúdo mais largo que a caixa. Se começou numa fileira, o gesto rola só a fileira e **nunca** troca de aba, mesmo soltando com impulso.
- **Decisão documentada:** nas fileiras conhecidas o bloqueio vale **sempre**, mesmo se o conteúdo couber sem rolar — a faixa é dos chips/sub-abas e o comportamento fica previsível (pegar nos chips nunca muda de página). Num contêiner genérico desconhecido, o bloqueio só vale quando há rolagem horizontal de verdade; sem nada para rolar, o deslize continua trocando de aba.
- **O resto continua igual:** deslize no resto da tela troca de aba como antes (limiar e proporção inalterados), toque simples nos chips/sub-abas seleciona normalmente, rolagem vertical da página não é afetada, gesto começando em campo continua ignorado (como já era) e gesto cancelado (`touchcancel`, ex.: ligação no meio) ou com dois dedos não troca de aba ao soltar. A fileira do menu de cima (`.sidebar`) fica fora do `#main` e nunca esteve no gesto de troca — conferido, sem conflito.
- **Checks novos (gesto simulado no jsdom, 29):** arrastar chip/fileira/sub-aba em Receitas não troca (nos dois sentidos); o mesmo nas sub-abas da Lista, do Estoque e de Preços; deslizar fora das fileiras troca (Receitas→Preços e volta); deslize curto e gesto vertical não trocam; toque no chip Café seleciona o filtro; contêiner rolável genérico protegido e, sem rolagem, volta a trocar; campo e `touchcancel` não trocam; versão 2.2.2/v31 consistente.

## Limites honestos (v2.2.2)

- **Nada foi testado no aparelho real nesta entrega** — os 2.032 checks são automatizados (jsdom) e o gesto foi **simulado** com eventos de toque fabricados, não com o dedo na tela. A validação que falta é instalar por cima da v2.2.1 no celular e puxar os chips (checklist abaixo).

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v2.2.1** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.2.2 (v31)".
2. **Receitas:** puxar os chips de refeição (Café, Almoço, Janta...) para o lado e soltar, inclusive com impulso — tem que **ficar na tela Receitas**, só rolando a fileira. Tocar num chip continua filtrando.
3. **Deslizar no resto da tela** (fora das fileiras) continua trocando de aba, como antes.
4. **Lista, Estoque e Preços:** puxar as sub-abas (tipos de compra / filtros de local) para o lado e soltar — também tem que ficar na mesma tela.

---

# Minha Despensa (novo) — Entrega v2.2.1 (topo de Receitas organizado + rodapé com a organização do Minhas Finanças)

Data: 17/12/2026. Duas alterações pedidas pelo Marcio a partir de prints (tema Feira). Mesma chave `minhaDespensa_v1`, instala por cima da v2.2.0 sem perder dados; nenhum dado, cálculo ou função mudou — só apresentação. Testes automatizados (mock/fixture, **não** no aparelho real): **2.003 checks, 100% verde** (`npm test` exit 0, 27 suítes, incluindo a nova `test/test-v221.js` com 36 checks).

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v30.apk`
- **Tamanho:** 12.603.575 bytes (~12,0 MB) · **MD5:** `9561e703a8c994e91c146b6f1d4c1470` (conferido igual no Drive)
- **Versão:** 2.2.1 · **versionCode:** 30 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v29; assinatura v2 conferida com androguard — o `apksigner` do ambiente não roda sem Java, o `aapt` foi usado para o badging), instala por cima da v2.2.0 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1fxulOH98h4IA7Wsclp-VwhZkO5p78Ir2/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50170840055 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.2.1`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)
- **Verificado dentro do APK:** badging (pacote, versionCode 30, versionName 2.2.1, label "Minha Despensa"), mesma chave da v29, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `c012f9d3eb9d3bc91e6885fe526a17d8`, com a fileira de chips e a assinatura novas dentro), Client ID do projeto Google próprio presente 1× e igual ao da v29 (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (igual ao da v29), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## O que mudou

### 1) Topo da tela Receitas organizado (ele achou "muito bagunçado")
Antes empilhava: abas Todas/Dieta/Favoritas, depois "Refeição:" com os chips quebrando em 3 fileiras, depois os botões. Agora são **3 fileiras limpas**:
- **Abas** Todas/Dieta/Favoritas (com contagens) numa fileira só.
- **Refeição:** rótulo fixo à esquerda e os chips Todas/☕ Café/🍽️ Almoço/🌙 Janta/🥪 Lanche/🍰 Sobremesa (com contagens) numa **fileira única rolável na horizontal** — deslizar para o lado mostra os que não cabem, sem barra de rolagem feia e sem quebrar em várias linhas. O chip ativo é rolado para a vista automaticamente (ex.: ao filtrar Sobremesa, ela aparece na fileira).
- **Ações** "＋ Nova receita" e "⬆️ Importar receitas" (secundários, como já eram) numa fileira própria, lado a lado, metade para cada um.
- Nada escondido em menu, nenhuma função removida, toque de pelo menos 44px, filtro por refeição combinável com as abas e contagens exatamente como antes (checks automatizados cobrem Dieta/Favoritas × refeição).
- **Telas vizinhas conferidas pelo mesmo empilhamento:** a Lista (6 tipos de compra) e o Preços > Mercado mais barato (6 tipos) quebravam as sub-abas em 2–3 fileiras, e o Estoque tinha os 4 filtros de local na mesma classe — as sub-abas de todas viraram a mesma fileira única rolável, com o item ativo rolado para a vista. Onde já estava limpo (blocos "Montar a lista"/"No mercado" da Lista, busca do Estoque/Preços), nada foi mexido.

### 2) Rodapé com a ORGANIZAÇÃO do Minhas Finanças (correção dele: a cor segue o tema)
Correção verbatim do Marcio: *"não é a cor que é pra você seguir, é a organização do texto. A cor ela está seguindo o padrão do tema"*. Então **nada de cor fixa/laranja fixo**: o que ficou igual ao Minhas Finanças é a organização/tipografia do texto.
- Antes, no Despensa, a linha inteira estava em negrito na cor do tema: "**Criado por Márcio ConCampos • 2026**". Agora é como no Minhas Finanças: "Criado por" em texto comum, "**Márcio ConCampos**" em destaque (negrito) e "• 2026" em texto comum. A linha "Seus dados ficam salvos neste aparelho." continua acima, como estava.
- **Valores lidos do código do Minhas Finanças** (`~/workspace/meu-financeiro-capacitor/www/index.html`, só leitura, nada alterado lá): HTML `Criado por <strong>Márcio ConCampos</strong> • 2026`; `.signature` com `font-size:13px`, `color:var(--muted)`, `padding:20px 12px 28px`, `margin-top:26px`, `border-top:1px solid var(--line)`, texto centralizado; `.signature strong` com `color:var(--accent2)` e o negrito do `<strong>` (peso 700); fonte Inter (body `15px Inter,system-ui,...`). O Despensa já tinha esse mesmo CSS e a mesma fonte — o que estava diferente era só o `<strong>` cobrindo a linha inteira, e foi isso que foi corrigido.
- **A cor segue o tema atual do Despensa** (sem cor hardcoded na assinatura): texto em `--muted` e nome em `--accent2` do tema — no Padrão o nome sai laranja (`#ffa14d`), no Feira sai no marrom/dourado do Feira (`#8A6100`), no Horta `#FF8A3D` e no Fresco `#C93A26`, como já era.
- **Outros lugares conferidos:** a assinatura aparece uma vez só no app (rodapé). Relatórios PDF não têm assinatura (só "Minha Despensa • Relatório gerado no aparelho • Página N"), começo guiado e tela de bloqueio também não — nada para uniformizar sem mudar texto, então ficaram como estavam.

## Verificação visual

- Capturas em `capturas-v221/` (Chromium headless via CDP, largura de celular 412px, receitas de exemplo semeadas): `receitas-feira.png` e `receitas-padrao.png` (topo em 3 fileiras, chip Sobremesa ativo visível na fileira rolada, ações lado a lado sem cortar), `rodape-feira.png` e `rodape-padrao.png` (só o nome em negrito; cor do nome mudando com o tema; "Versão 2.2.1 (v30)"), `lista-feira.png` (6 tipos numa fileira rolável). Medido na renderização: os 6 chips e as 3 abas todos na mesma altura (fileira única), botões de ação sem estourar o texto, sem rolagem lateral da página.
- **Limite honesto:** é renderização em navegador de computador, **não** o aparelho real — fonte de emoji, tamanho de tela e WebView do celular do Marcio podem variar um pouco.

## Limites honestos (v2.2.1)

- **Nada foi testado no aparelho real nesta entrega** — os 2.003 checks são automatizados (jsdom) e as capturas são de navegador de computador. A validação que falta é instalar por cima da v2.2.0 no celular e usar (checklist abaixo).
- Nas fileiras roláveis, os itens que não cabem ficam para o lado (deslizar): é de propósito, para não empilhar — o item cortado na borda indica que dá para deslizar, e o ativo sempre é trazido para a vista.
- Só apresentação: dados, receitas, categorias, filtro, contagens e todas as funções continuam exatamente como na v2.2.0.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v2.2.0** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.2.1 (v30)".
2. **Abrir Receitas:** o topo deve estar em 3 fileiras — abas, "Refeição:" com os chips numa fileira só (deslizar para o lado para ver Café→Sobremesa) e os dois botões lado a lado. Tocar em cada chip e ver o filtro; tocar em Sobremesa e conferir que ela fica visível na fileira; combinar com as abas Dieta/Favoritas.
3. **Rolar até o rodapé e comparar com o Minhas Finanças:** "Criado por" comum, só "**Márcio ConCampos**" em destaque (negrito) e "• 2026" comum — com a cor seguindo o tema que estiver usando (trocar o tema em Ajustes e ver a cor do nome acompanhar).
4. **Lista e Preços:** os tipos de compra (Mercado/Feira/Farmácia/Açougue/Frios/Limpeza) numa fileira só, deslizando para o lado; tocar em Limpeza e conferir que ela aparece na fileira.

---

# Minha Despensa (novo) — Entrega v2.2.0 (categorias de refeição + receita elaborada)

Data: 17/12/2026. Pedido do Marcio: adicionar categorias tipo café, almoço, sobremesa e janta nas receitas e montar uma estrutura para receber receitas mais elaboradas do ChatGPT seguindo o padrão. Entrou também **lanche** como categoria natural do dia. Mesma chave `minhaDespensa_v1`, instala por cima da v2.1.0 sem perder dados; receita antiga sem categoria continua funcionando e aparece em "Todas". Testes automatizados (mock/fixture, **não** no aparelho real): **1.967 checks, 100% verde** (`npm test` exit 0, incluindo a nova `test/test-v220.js` com 50 checks).

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v29.apk`
- **Tamanho:** 12.602.635 bytes (~12,0 MB) · **MD5:** `c42f3647de9b8d53e7a35005a145852d` (conferido igual no Drive)
- **Versão:** 2.2.0 · **versionCode:** 29 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v28; assinatura v1+v2 conferida com androguard, pois não há `apksigner`/`aapt` neste ambiente), instala por cima da v2.1.0 sem perder dados.
- **Drive:** https://drive.google.com/file/d/11UybGcbkoQovSHfTUdXM8FvojIQDrFTl/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50168057212 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.2.0`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)
- **Verificado dentro do APK:** badging (pacote, versionCode 29, versionName 2.2.0, label "Minha Despensa"), mesma chave da v28, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `9bc4934186c9bb6b1f024d922153ea59`, com o filtro de refeição dentro), Client ID do projeto Google próprio presente 1× (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (igual ao da v28), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## O que mudou

- **Categoria de refeição (`meal`) em cada receita:** `cafe` ☕, `almoco` 🍽️, `janta` 🌙, `lanche` 🥪, `sobremesa` 🍰. Sem categoria = campo ausente, exibida normalmente, nunca descartada. Importação tolerante: "café", "Café da manhã", "jantar", maiúsculas/acentos normalizam para o valor padrão; valor desconhecido vira sem categoria, sem derrubar a receita.
- **Filtro por refeição na tela Receitas:** chips **Todas / ☕ Café / 🍽️ Almoço / 🌙 Janta / 🥪 Lanche / 🍰 Sobremesa** com contagem (a contagem respeita a aba atual), combinável com as abas Todas/Dieta/Favoritas. Sugestões, "O que cozinhar com isto?" e cardápio da semana intactos. Categoria vazia mostra explicação e como sair do filtro.
- **Selo da refeição** no cartão, na tela da receita e na conferência da importação; **seletor de refeição** no formulário de cadastrar/editar (com "Sem categoria").
- **Estrutura mais elaborada — campos novos opcionais, todos exibidos:**
  - `difficulty`: `facil`/`media`/`dificil` (aceita "fácil", "média", "difícil"), selo no cartão/receita/conferência e seletor no formulário. Desconhecido é descartado sem derrubar a receita.
  - `description` (**incluída** — decisão: apresentação curta ajuda a escolher a receita no cartão): 1 frase até 240 letras, exibida no cartão, na tela da receita e na conferência da importação; campo no formulário.
  - `tips`: dicas em seção própria "💡 Dicas" na tela da receita; campo no formulário.
  - `note` do ingrediente ("picado", "em cubos", "em temperatura ambiente", até 80 letras): preservado na normalização (antes chaves extras do ingrediente eram removidas), exibido junto ao ingrediente, sobrevive ao recalcular porções e à edição pelo formulário (na linha do ingrediente, depois de " — ": `2 un Tomate — picado`). O nome continua casando com o estoque.
- **Arquivo de estrutura atualizado:** `estrutura-receitas-para-chatgpt.txt` reescrito na v2.2.0 — campos novos, categorias com valores aceitos, exemplo elaborado completo (a mesma receita do exemplo anterior, agora com meal/description/difficulty/tips/notes) e texto pronto para colar no ChatGPT pedindo receitas elaboradas já categorizadas, com variedade entre café/almoço/janta/lanche/sobremesa quando ele quiser. O exemplo do arquivo importa sem erro (check automatizado extraindo do arquivo real).
- **Backup/mescla:** campos novos vão no backup e voltam na restauração/mescla; mesclar backup antigo (sem os campos) não apaga categoria/dificuldade/descrição/dicas/note da receita atual.
- **Compatibilidade total:** JSON antigo sem categoria importa igual; dados e backup antigos abrem/restauram; nenhuma função removida. Só variáveis dos 4 temas no CSS novo, chips com toque de pelo menos 44px.

## Verificação visual

- Captura em `capturas-v220/receitas-chips.png`: Chromium headless (Playwright) em largura de celular (412px), com receitas de exemplo semeadas (café, almoço de dieta/favorita, sobremesa e uma antiga sem categoria). Conferido na imagem: chips com contagem quebrando em linhas sem cortar, selos de refeição/dificuldade e descrição legíveis no cartão, receita sem categoria normal, "O que cozinhar com isto?" e cardápio intactos, rodapé "Versão 2.2.0 (v29)".
- **Limite honesto:** é renderização em navegador de computador, **não** o aparelho real — fonte de emoji, tamanho de tela e WebView do celular do Marcio podem variar um pouco.

## Limites honestos (v2.2.0)

- **Nada foi testado no aparelho real nesta entrega** — os 1.967 checks são automatizados (jsdom) e a captura é de navegador de computador. A validação que falta é instalar por cima da v2.1.0 no celular e usar (checklist abaixo).
- Receita antiga não ganha categoria sozinha: para categorizar as que já existem, editar uma por uma escolhendo a refeição (ou importar de novo já categorizadas, apagando as antigas).
- O filtro por refeição vale para a lista de sugestões da aba atual; "O que cozinhar com isto?" e o cardápio da semana continuam mostrando todas as receitas, de propósito.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v2.1.0** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.2.0 (v29)".
2. **Pedir ao ChatGPT** com o texto pronto novo do `estrutura-receitas-para-chatgpt.txt` (ex.: 10 receitas variadas — 2 de café, 3 de almoço, 2 de janta, 1 de lanche e 2 de sobremesa) e copiar a resposta.
3. **Importar** (Receitas > Importar receitas > colar > Conferir): cada receita deve mostrar o selo da refeição (☕/🍽️/🌙/🥪/🍰), a dificuldade e a descrição curta; confirmar e ver o aviso de adicionadas.
4. **Filtrar:** tocar nos chips Café/Almoço/Janta/Lanche/Sobremesa e ver só as daquela refeição; combinar com a aba Dieta; voltar em "Todas".
5. **Abrir uma receita elaborada:** descrição no topo, observação junto aos ingredientes (ex.: "— picado"), seção "💡 Dicas" depois do modo de preparo.
6. **Cadastrar à mão:** Nova receita, escolher a refeição no seletor (e dificuldade/descrição/dicas se quiser), salvar e ver o selo no cartão e no filtro.
7. **Editar uma receita antiga** (sem categoria), escolher a refeição e salvar — ela passa a aparecer no chip da refeição.
8. **JSON antigo:** importar uma lista no padrão anterior, sem categoria — deve importar igual, aparecendo em "Todas".

---

# Minha Despensa (novo) — Entrega v2.1.0 (importar receitas por JSON)

Data: 17/12/2026. Botão **"⬆️ Importar receitas"** na tela Receitas (ao lado de "＋ Nova receita", que continua igual), para alimentar o banco de receitas com o arquivo/texto JSON gerado pelo ChatGPT no padrão do app (ver `estrutura-receitas-para-chatgpt.txt`). Mesma chave `minhaDespensa_v1`, instala por cima da v2.0.1 sem perder dados; nenhuma função ou dado existente mudou além da nova importação. Testes automatizados (mock/fixture, **não** no aparelho real): **1.917 checks, 100% verde** (`npm test` exit 0, incluindo a nova `test/test-v210.js` com 57 checks).

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v28.apk`
- **Tamanho:** 12.599.751 bytes (~12,0 MB) · **MD5:** `fa0be4ad912841702db5f1ea30b50c77` (conferido igual no Drive)
- **Versão:** 2.1.0 · **versionCode:** 28 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v27; assinatura v2 conferida com androguard), instala por cima da v2.0.1 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1C-7O4iqwN46SS38gNLxfAnNMosV8iDBo/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50164716311 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.1.0`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)
- **Verificado dentro do APK:** badging (pacote, versionCode 28, versionName 2.1.0, label "Minha Despensa"), mesma chave da v27, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (MD5 `502c0aa0e2d7084c54f92890d35f8496`, com a importação de receitas dentro), Client ID do projeto Google próprio presente 1× (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (igual ao da v27), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## Como funciona

- **Duas entradas, na mesma janela:** colar o texto JSON na caixa ou tocar em "📁 Escolher arquivo .json" e escolher o arquivo guardado no celular (mesmo mecanismo de escolher arquivo já usado no Importar backup). Aceita a lista `[ ... ]` de receitas, uma receita solta (objeto único), cercas markdown ` ```json ... ``` ` (removidas antes de ler) e espaços/quebras ao redor. Tudo offline, nada sai do aparelho.
- **Conferência antes de gravar (nada entra sem confirmar):** cada receita válida aparece com caixinha marcada, nome, porções, kcal por porção (quando há), selos de dieta/sem fritura/marmita/favorita e número de ingredientes. Rodapé fixo **Cancelar / Importar N receitas** (o N acompanha as caixinhas), no padrão das janelas longas, sem cobrir o conteúdo.
- **Repetidas não duplicam:** receita com nome igual ao de uma já cadastrada (comparação sem acento, maiúscula e pontuação — a mesma normalização do app) vem **desmarcada** com o selo "Já existe"; repetida dentro do próprio arquivo vem desmarcada com "Repetida no arquivo". Marcar uma repetida de propósito é possível, mas o padrão é pular.
- **Inválidas são puladas com o motivo:** sem nome ou sem ingrediente válido aparece na conferência como "Pulada — motivo", sem caixinha ativa. JSON quebrado, texto vazio, número/texto solto ou lista vazia mostram erro claro na janela, mantêm o texto colado para corrigir e **não gravam nada**.
- **Ao confirmar:** o app guarda primeiro a cópia de segurança dos dados de antes (mesmo padrão da restauração, recuperável em Ajustes > Backup e sincronização; **se a cópia falhar, não importa nada e avisa**), gera id novo e `updatedAt` para cada receita (mesmo se o arquivo trouxer id/data, são refeitos), grava uma vez só e avisa **"X receitas adicionadas, Y puladas"** com o detalhe (repetidas/inválidas/desmarcadas). Desmarcar tudo e confirmar não grava nada e avisa. As importadas entram nas abas certas (Dieta/Favoritas) e casam com o estoque pelas regras que já existiam (nome exato do ingrediente da pré-lista).
- **Validação é a mesma do app** (`normalizeRecipe`): unidades fora da lista viram "un", quantidades inválidas viram 1, porções inválidas viram 1 — o padrão do arquivo do ChatGPT já evita isso.
- **Acessibilidade/temas:** linhas e botões com toque de pelo menos 44px, caixinhas de 26px com rótulo, caixa de texto e arquivo rotulados, foco visível e só variáveis dos 4 temas (Padrão, Horta, Feira, Fresco), sem cor fixa nova.

## Limites honestos (v2.1.0)

- **Nada foi testado no aparelho real nesta entrega** — os 1.917 checks são automatizados (jsdom, com o exemplo real extraído do `estrutura-receitas-para-chatgpt.txt` importando sem erro). Colar texto grande e escolher arquivo .json no WebView do celular do Marcio é a validação que falta (checklist abaixo).
- A importação **só acrescenta** receitas novas: não edita nem substitui receita existente de mesmo nome (a repetida é pulada/desmarcada). Para trocar uma receita, apague a antiga no app e importe de novo.
- Ingrediente com nome fora da pré-lista (plural, sinônimo) entra na receita, mas só casa com o estoque se for comprado com esse mesmo nome — é a regra que já existia, e o texto pronto para o ChatGPT já pede os nomes certos.
- A cópia de segurança de antes da importação ocupa o mesmo lugar da cópia de antes da última restauração (só a última fica guardada, como já era).

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v2.0.1** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.1.0 (v28)".
2. **Pedir ao ChatGPT** com o texto pronto do `estrutura-receitas-para-chatgpt.txt` (10 receitas de dieta com frango e legumes, para marmita, por exemplo) e copiar a resposta inteira.
3. **Importar colando:** Receitas > Importar receitas > colar o texto > Conferir receitas; conferir nome, porções, kcal, selos e ingredientes de cada uma; desmarcar uma; confirmar e ver o aviso "X receitas adicionadas, Y puladas".
4. **Ver as abas:** as de dieta na aba Dieta, favoritar uma e ver em Favoritas; abrir uma receita e conferir ingredientes/modo de preparo e o que falta para a lista.
5. **Importar de novo o mesmo texto:** todas devem vir desmarcadas com "Já existe" e o botão "Importar 0 receitas"; confirmar sem marcar nada não grava nada.
6. **Importar por arquivo:** guardar uma resposta do ChatGPT num arquivo .json no celular, Receitas > Importar receitas > Escolher arquivo .json, conferir e confirmar.
7. **JSON quebrado:** colar um pedaço cortado da resposta e conferir o erro claro, sem travar e sem gravar; corrigir o texto na mesma caixa e importar.
8. **Cópia de antes:** depois de uma importação, em Ajustes > Backup e sincronização deve aparecer a cópia de antes guardada.

---

# Minha Despensa (novo) — Entrega v2.0.1 (cartão de gasto por tipo no Início)

Data: 17/12/2026. Correção pontual a partir de um print do Marcio da tela Início (tema Feira): o cartão de gasto por tipo mostrava os 6 valores separados por "·" em fonte grande ("R$ 0,00 · R$ 0,00 · …") e os 6 nomes embaixo ("Mercado · Feira · Farmácia · Açougue · Frios · Limpeza") — ele achou "muito bagunçado" e difícil de identificar qual valor representava o quê. **Só apresentação: nenhum cálculo, dado ou função mudou** (mesma chave `minhaDespensa_v1`, instala por cima da v2.0.0). Testes automatizados (mock/fixture, **não** no aparelho real): **1.860 checks, 100% verde** (`npm test` exit 0, incluindo a nova `test/test-v201.js` com 26 checks).

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v27.apk`
- **Tamanho:** 12.595.995 bytes (~12,0 MB) · **MD5:** `7aeceeed09217917bb0d5b944f3c6d42` (conferido igual no Drive)
- **Versão:** 2.0.1 · **versionCode:** 27 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v26; assinatura v2 conferida com androguard, pois não há `apksigner` neste ambiente), instala por cima da v2.0.0 sem perder dados.
- **Drive:** https://drive.google.com/file/d/12uGd9p57SoEj_qPzmR3Glqi3pN2VxMo5/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50150885321 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.0.1`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)
- **Verificado dentro do APK:** badging (pacote, versionCode 27, versionName 2.0.1, label "Minha Despensa"), mesma chave da v26, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html` (com o cartão novo e sem o padrão antigo), Client ID do projeto Google próprio presente 1× (nenhum outro Client ID no arquivo), 102 ícones SVG e logo inalterado (igual ao da v26), bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## O que mudou

- **Cartão "Gasto do mês por tipo de compra" no Início, redesenhado:** cartão em largura inteira abaixo dos cartões "Gasto do mês em compras" e "Média por ida ao mercado", com título próprio e grade compacta (2 colunas no celular, 3 em tela larga). Cada tipo tem **ícone + nome à esquerda e valor à direita, juntos na mesma célula**: 🛒 Mercado, 🥬 Feira, 💊 Farmácia, 🥩 Açougue, 🧀 Frios, 🧴 Limpeza — nenhum tipo escondido. Valor zerado fica discreto (cor `--muted`) e valor com gasto em destaque (cor `--accent2`, negrito), só com variáveis dos 4 temas (Padrão, Horta, Feira, Fresco), sem cor fixa nova. Os valores são exatamente os mesmos de antes (`monthSummary().byType`), só a apresentação mudou.
- **Telas vizinhas conferidas pelo mesmo padrão bagunçado** (valores separados por "·" com rótulos longe dos valores) — **nenhuma outra precisou de correção**, já estavam claras:
  - **Preços > Gasto do mês:** por categoria é barra com nome à esquerda e valor à direita; por tipo de compra cada tipo é uma linha com ícone + nome à esquerda, valor do mês à direita e "Mês passado: R$ X" rotulado embaixo do nome.
  - **Preços > Mercado mais barato (ranking):** nome do mercado à esquerda, total estimado à direita, cobertura rotulada embaixo.
  - **Preços > Histórico por produto:** cada valor vem com o rótulo colado ("Último: … · Médio: … · Menor: … · Maior: …").
  - **Início (outros cartões e orçamento):** valor grande com o rótulo logo abaixo; no painel de orçamento cada valor tem o nome colado ("Orçamento mensal: … · Gasto: … · Ainda dá para gastar: …").
  - **Lista (orçamento e estimativa):** por classificação o nome vem colado no valor ("essencial R$ X · necessário R$ Y · opcional R$ Z").
  - **Estoque:** linhas com nome do produto e quantidade à direita; nenhum resumo com valores soltos.
  - **Relatórios em PDF (os 6):** tabelas com nome e valor na mesma linha (ex.: mensal, "Gasto efetivo por tipo de compra": Tipo | Gasto efetivo).
  - As conferências de Preços e do PDF mensal viraram checks automatizados em `test/test-v201.js`, para o padrão não voltar.
- **Versão 2.0.1 / versionCode 27** em package.json, android/app/build.gradle, rodapé, `APP_VERSION` e nome do artefato do workflow; os checks de versão das suítes antigas foram atualizados, e os dois checks antigos que esperavam o padrão bagunçado (test-v109/test-v110) agora esperam nome e valor juntos.

## Verificação visual

- Capturas em `capturas-v201/` (`inicio-padrao.png`, `inicio-feira.png`, `inicio-feira-zerado.png`): Chromium headless (Playwright) em largura de celular (412px), com dados de exemplo semeados pelo próprio app — valores misturados (Mercado R$ 123,45, Feira R$ 30,00, Farmácia R$ 0,00, Açougue R$ 55,90, Frios R$ 0,00, Limpeza R$ 12,34) nos temas Padrão e Feira, e tudo zerado no Feira (o cenário do print dele). Conferido nas imagens: cada nome junto do seu valor, zerados discretos, com gasto em destaque, nada sobreposto nem cortado, cartão compacto (3 linhas no celular).
- **Limite honesto:** é renderização em navegador de computador, **não** o aparelho real — fonte de emoji, tamanho de tela e WebView do celular do Marcio podem variar um pouco. A validação final é ele instalar por cima da v2.0.0 e olhar o Início no tema Feira.

---

# Minha Despensa (novo) — Entrega v2.0.0 (evolução completa, etapas 1–4)

Data: 17/12/2026. Entrega final do Projeto de Evolução: as quatro etapas foram implementadas em sequência sobre a v1.6.0, sem remover função aprovada, sem perder dados (mesma chave `minhaDespensa_v1`, backups antigos carregam) e preservando identidade, temas, ícones e a organização de botões aprovada. Testes automatizados (mock/fixture, **não** no aparelho real): **1.834 checks, 100% verde** (`npm test`, incluindo a nova `test/test-evolucao-etapa4.js` com 86 checks). O que falta é a validação no celular do Marcio — checklist detalhado no fim desta seção.

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v26.apk`
- **Tamanho:** 12.595.571 bytes (~12,0 MB) · **MD5:** `38bbbcce2dc976166655c810e4b02577` (conferido igual no Drive)
- **Versão:** 2.0.0 · **versionCode:** 26 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v25), instala por cima da v1.6.0 sem perder dados.
- **Drive:** https://drive.google.com/file/d/15uIcCeyHIvAHHk5b6Jsfugg583mXOOrz/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50146062345 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v2.0.0`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)
- **Verificado dentro do APK:** badging (pacote, versionCode 26, versionName 2.0.0, label "Minha Despensa"), apksigner OK na mesma chave, 6 plugins em `capacitor.plugins.json`, permissão CAMERA, `assets/public/index.html` byte-idêntico ao `www/index.html`, Client ID do projeto Google próprio presente 1× (o do Minhas Finanças ausente), 102 ícones SVG e logo presentes, bibliotecas nativas só ARM (arm64-v8a + armeabi-v7a).

## O que entrou em cada etapa

### Etapa 1 — confiabilidade, segurança e preservação
- **Restaurar do Google Drive** dentro do app: lista os backups da pasta "Minha Despensa" do próprio Drive (data e tamanho), mostra resumo e só restaura após confirmação; sem internet/login/backup, avisa e não mexe em nada.
- **Restauração segura:** antes de restaurar (arquivo ou Drive), o app guarda sozinho uma cópia de como os dados estavam (neste aparelho e, quando dá, em Documentos) e oferece "Restaurar a cópia de antes". Arquivo incompleto/corrompido é recusado antes de tocar nos dados.
- **PIN com espera progressiva:** errar o PIN várias vezes seguidas pede espera antes da próxima tentativa (começa em 30 s, aumenta a cada erro, até 15 min); a digital, quando ligada, continua funcionando durante a espera; acertar zera a contagem. Sem risco de bloqueio definitivo.
- **Backup com senha (opcional):** "Exportar com senha" em Ajustes > Backup e sincronização guarda o arquivo criptografado com a senha da pessoa (só abre com ela; sem a senha, não abre — o app avisa). Backup comum e sincronização com o Drive continuam como antes.
- **APK enxuto:** bibliotecas nativas só das arquiteturas ARM dos celulares (sem x86/x86_64 de emulador) + shrinkResources. Resultado: de 25.887.286 bytes (~24,7 MB) na v1.6.0 para **12.595.571 bytes (~12,0 MB)** na v2.0.0 — cerca de metade, sem tirar o leitor de QR code/código de barras.

### Etapa 2 — estoque inteligente e consumo
- **Previsão de consumo e reposição:** pelo consumo médio das baixas registradas, o cartão do produto estima quantos dias o estoque dura e quando comprar de novo; com pouco histórico, diz que ainda faltam dados (não apresenta estimativa como certeza). Dá para ajustar/desativar por produto.
- **Código de barras:** leitura pela câmera (mesmo ML Kit do QR code; o QR da nota continua só QR). Código já guardado reconhece o produto na hora; código novo abre cadastro curto uma vez (nome, marca, embalagem, unidade, categoria) e o app reconhece depois — sem internet e sem base externa, nada ganha nome automático. Nome parecido vira sugestão de correspondência para não duplicar cadastro.
- **Entradas e baixas rápidas:** guardar produto com origem (compra sem nota, presente, recebido, guardado à mão); baixa rápida por quantidade com atalhos pela unidade; desperdício com motivo (venceu, estragou, sobrou, outro); desfazer a última movimentação continua.
- **Validade sugerida na nota:** na conferência da NFC-e, validade sugerida por regra do produto/local (identificada como sugestão, nunca como dado da nota), confirmar em lote e memória da escolha para as próximas vezes.

### Etapa 3 — economia doméstica e planejamento
- **Comparação de mercados com cobertura:** ranking da lista atual mostrando quantos itens têm preço em cada mercado (X de Y), quais ficaram sem preço (fora da conta, nomeados), datas dos preços usados e selo "preço antigo" (mais de 60 dias) — total parcial nunca é apresentado como lista toda.
- **Economia estimada com base:** potencial da lista (referência = preço médio entre mercados; só itens com preço em pelo menos 2 mercados) e acumulada do mês (só com base comparável, cobertura N de M). Sem base, o app explica o que falta em vez de inventar número.
- **Lista orientada pelo orçamento:** usa o orçamento mensal que já existe; estimativa com cobertura, estouro com a diferença, classificação essencial/necessário/opcional controlada pela pessoa (guardada no produto), revisão de opcionais e alternativa mais barata só como sugestão (nunca troca sozinho). Total recalcula ao marcar/remover/ajustar.
- **Consumo e desperdício resumidos** em Preços: por mês, tipo, categoria e produto; valor do desperdício só quando há preço; compras recorrentes e itens parados. Gasto efetivo × economia estimada × desperdício registrado sempre separados e nomeados.
- **Custo de receitas e cardápio:** custo estimado por receita e por porção com cobertura dos ingredientes (parcial sinalizado), custo do cardápio da semana e faltantes sem duplicar. Sem valor nutricional inventado.

### Etapa 4 — relatórios em PDF e interface
- **Painel "📄 Relatórios em PDF" em Preços** (onde já moram gasto, histórico, mercado mais barato e consumo; a ordem aprovada dos painéis não muda e o orçamento continua por último; o painel aparece também quando Preços ainda está vazio). Seis relatórios, gerados **no aparelho, offline, só com os dados existentes** — nenhum cadastro paralelo:
  1. **Mensal de compras e gastos** (mês escolhível): gasto efetivo por tipo, itens por categoria, compras do mês, como foi pago e conferência dos totais (itens × desconto × total pago).
  2. **Estoque atual e vencimentos:** vencidos e próximos do vencimento primeiro, estoque completo por validade, sem validade sinalizado, o que está acabando.
  3. **Histórico e evolução de preços:** todos os produtos, ou um produto específico (com evolução % no período) ou um mercado específico; preço antigo sinalizado; sem conteúdo da embalagem, fora da média por referência e dito.
  4. **Consumo e desperdício** do mês escolhível, reaproveitando o resumo da etapa 3 (motivos, por tipo/produto, recorrentes, parados).
  5. **Comparação de mercados e economia estimada:** ranking com cobertura, preços usados por mercado, economia potencial e acumulada — tudo estimativa com base indicada.
  6. **Anual por período** (de/até escolhíveis): mês a mês, totais que fecham com as compras (nenhuma entra duas vezes nem fica de fora), por tipo, por categoria e produtos que mais pesaram.
- Cada relatório tem título, período, data de geração, tabelas legíveis e avisos de cobertura; **período sem dados gera relatório honesto dizendo isso**, sem número inventado. O PDF é montado no próprio código do app (sem biblioteca nova, sem serviço externo), com **texto selecionável**.
- **Salvar/compartilhar pelo caminho padrão:** "Gerar PDF" salva em Documentos e confere o arquivo antes de dizer que salvou (falha e "salvo sem conferir" têm avisos próprios, sem sucesso falso); "Compartilhar" abre a folha do celular. Fora do app (navegador), baixa o PDF.
- **Refinamentos de interface sem mudar a identidade:** ações dos relatórios a um toque em Preços; linguagem simples explicando estimativas, falhas e dados ausentes; alertas de validade continuam configuráveis em Ajustes > Validade e alertas (sem excesso — só os dias escolhidos, às 9h, e o relatório de estoque lembra onde mudar); acessibilidade prática — rótulos ligados aos campos (Ajustes e Relatórios), áreas de toque de pelo menos 44px, foco visível no teclado e elementos novos só com as variáveis dos 4 temas (contraste conferido nos quatro; descrição dos relatórios em cor de texto principal).

## Decisões onde o plano pedia avaliação

- **Criptografia:** entrou como **opção** — backup com senha (etapa 1). Os dados locais continuam no armazenamento do app como antes (com PIN/digital opcionais por cima); criptografar a base local inteira ficou de fora para não criar risco de perda por chave esquecida. O backup comum e o do Drive seguem sem senha, como aprovado antes.
- **Foto do produto:** ficou **fora**. O cadastro rápido por código de barras já resolve a identificação sem foto; foto opcional aumentaria o tamanho dos dados/backup e o trabalho de cadastro, contra o princípio de reduzir digitação. Os ícones próprios continuam identificando cada item.
- **Enxugar o APK:** feito na etapa 1 (ABIs só ARM + shrinkResources) e confirmado nesta entrega: **25,9 MB → 12,6 MB** (bytes acima), com QR code e código de barras intactos (bibliotecas ARM presentes no APK). O celular do Marcio é ARM, como praticamente todos os Android atuais; emulador x86 não roda esta versão.
- **Fora do escopo, como no plano:** despensa compartilhada/sincronização entre aparelhos, notas de outros estados sem documento real para validar, Play Store e arquivamento de históricos antigos.

## Limites honestos (v2.0.0)

- **Nada foi testado no aparelho real nesta entrega** — os 1.834 checks são automatizados com dados de referência e mocks (salvar/compartilhar, câmera, Drive, digital). O checklist abaixo é a validação que falta, principalmente: nota fiscal verdadeira, código de barras em embalagem real, login Google completo, notificações com o app fechado e os PDFs abertos/compartilhados no celular.
- O login Google continua dependendo do projeto em modo de teste (até 100 usuários de teste); abrir para qualquer pessoa exige verificação do Google.
- A leitura da nota continua validada para o padrão da SEFAZ-PB; outro estado pode precisar de ajuste com nota real daquele estado.
- Previsão, economia e valor de desperdício são estimativas pelos registros — com cobertura/base indicadas; preço antigo entra sinalizado, não como preço atual.
- O PDF usa as fontes padrão (Helvetica) e não embute os ícones/desenhos do app — é um relatório de texto e tabelas, feito para ler, guardar e compartilhar.

## Checklist de testes reais para o Marcio (no aparelho)

1. **Instalar por cima da v1.6.0** e conferir: dados, listas, estoque, preços, receitas e tema intactos; rodapé "Versão 2.0.0 (v26)".
2. **Nota fiscal verdadeira:** ler o QR code de um cupom real no Estoque e comparar produtos, quantidades, preços, desconto, data, mercado e total com o papel; conferir a validade sugerida (ajustar em lote) antes de confirmar.
3. **Mesma nota de novo:** reler o mesmo cupom e confirmar que o app avisa a duplicidade sem lançar segunda compra/estoque/preço.
4. **Sem internet e internet instável** na leitura da nota: erro claro, nada gravado pela metade; com internet de volta, a mesma nota entra normal.
5. **Backup comum:** exportar, achar o arquivo em Documentos, importar de volta e conferir os dados restaurados.
6. **Restaurar do Drive e cópia de antes:** restaurar um backup do Drive; depois usar "Restaurar a cópia de antes" em Ajustes e conferir que voltou ao estado anterior.
7. **Backup com senha:** exportar com senha, importar com a senha certa (abre) e com senha errada (recusa sem mexer nos dados).
8. **Login Google:** entrar, conferir a pasta "Minha Despensa" criada no seu Drive, sincronizar, sair da conta e confirmar que os dados do aparelho continuam.
9. **Notificações de validade com o app fechado:** deixar um produto vencendo nos dias de alerta escolhidos e conferir o aviso às 9h; mudar os dias em Ajustes > Validade e alertas e conferir que só os dias escolhidos avisam.
10. **PIN e digital:** errar o PIN 3 vezes e conferir a espera; durante a espera, desbloquear com a digital; cancelar a digital e voltar ao PIN.
11. **Telas longas:** rolar Lista, Estoque, Preços (com o painel de Relatórios) e as janelas longas até o fim — nenhum rodapé/botão fixo cobrindo o último item.
12. **Código de barras em embalagem real:** ler um produto já cadastrado (reconhece), um novo (cadastro curto uma vez) e reler o novo (reconhece); conferir que o QR da nota continua só QR (não mistura os fluxos).
13. **Previsão no cartão:** produto com baixas registradas mostra a estimativa de dias; produto sem histórico diz que faltam dados; ajustar/desativar a previsão de um produto.
14. **Ranking e economia com preços reais:** com a lista montada, conferir cobertura (X de Y), item sem preço nomeado, preço antigo sinalizado e a base da economia potencial/acumulada.
15. **Lista pelo orçamento:** definir o orçamento, classificar itens (essencial/necessário/opcional), passar do limite e conferir a diferença e a revisão dos opcionais.
16. **Relatórios em PDF:** gerar e compartilhar **cada um** dos seis (mensal, estoque, preços, consumo, mercados, anual), abrir no celular e conferir título, período, totais e tabelas; gerar um de um mês sem compras e conferir o aviso honesto; compartilhar um pelo WhatsApp/e-mail e abrir do outro lado.

---

# Minha Despensa (novo) — Entrega v1.6.0 (reorganização dos botões de todas as telas)

Data: 17/12/2026. Marcio pediu uma análise em cada categoria e organizar os botões do Minha Despensa; a proposta foi apresentada tela por tela e ele aprovou o pacote completo ("Pode organizar assim"). É **só ordem, destaque e agrupamento**: nenhuma função foi removida, dados/logo/Client ID intactos, textos dos botões mantidos exceto onde a proposta cria/ajusta texto (botões novos de atalho, "Remover" com texto, "☆ Favoritar", "Ver ›", títulos dos blocos/painéis novos).

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v25.apk`
- **Tamanho:** 25.887.286 bytes (~24,7 MB) · **MD5:** `31a7de611c468ecea5387e44243f5d5c` (conferido igual no Drive)
- **Versão:** 1.6.0 · **versionCode:** 25 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v24), instala por cima da v1.5.0 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1ob6_I1zDjst5LL4D0zRC2l9eKOqpd29h/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50058583733 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v1.6.0`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (v1.6.0)

**Cabeçalho:** logo, nome e menu de abas fixo abaixo do cabeçalho intactos; seletor de mês mais discreto/menor (ele importa no Início e em Preços). Navegação por toque e deslize lateral intacta.

### 1) Início
- **Atalhos logo depois dos cartões de resumo:** "Ver lista atual" em destaque + "🔁 Repetir compra do mês passado" secundário.
- **Aviso de backup com botão "Fazer backup agora"**, que leva direto à seção de backup em Ajustes (rola até ela).
- **Painel de orçamento com botão discreto "Ajustar orçamento"** (leva a Ajustes → Compras), nos três casos (dentro, acima e sem orçamento definido).
- **"⏳ Usar primeiro" e "⏰ Vence logo" viraram um painel só, "⏰ Vence logo — usar primeiro"**: união dos dois, ordenado pelo que vence antes, sem perder informação (total em casa, local e tamanho do lote que vence).
- "⚠️ Está acabando" com "Jogar na lista" continua em destaque; "⚠ Não tinha no mercado" como estava.
- **Tela vazia com botão "Montar minha primeira lista"** em destaque, levando à Lista.

### 2) Lista
- **Barra de ações agrupada em dois blocos nomeados, tudo visível** (sem menu "Mais"): **"Montar a lista"** (📋 Pré-lista em destaque, 🗓 Montar lista do próximo mês, 🔁 Repetir mês passado) e **"No mercado"** (🛒 Modo mercado, Compartilhar lista, Ordenar por corredor).
- **Formulário recolhido atrás do botão "➕ Adicionar item"**: aberto, primeiro Item (com "🎤 Falar" ao lado do nome), Quantidade, Unidade e Preço; Categoria, Corredor, Quantidade por pessoa, Preço teto (e Subdivisão na Limpeza) em "Mais detalhes" recolhido. "Adicionar vários de uma vez" dentro do mesmo painel. O painel lembra se estava aberto ao re-renderizar (adicionar um item não fecha o formulário).
- **"✅ Fechar compra" fixo embaixo** (sticky), sempre visível ao rolar, junto com "Total previsto" e "Marcados (N): R$ X" — em fluxo, então no fim da rolagem ele fica depois do último item, sem cobrir nada.
- **"✕" de remover virou botão com texto "Remover"**, afastado do "Não tinha" (encostado à direita da linha).
- **No Modo mercado** somem também Pré-lista, Repetir e Montar lista do próximo mês (o bloco "Montar a lista" inteiro); ficam Modo mercado, Compartilhar, Ordenar e o Fechar compra fixo.
- **Aba Limpeza vazia igual às outras abas vazias** (sem totais/Fechar compra sem item).

### 3) Estoque
- **Ordem:** painel "🧾 Chegou do mercado?" (QR code, intocado no topo) → Buscar + filtros de local + cartões → **"➕ Guardar um produto à mão" recolhido** (formulário "Guardar em casa" dentro) → **Histórico de movimentações recolhido** (abre com um toque). Painéis lembram se estavam abertos ao re-renderizar.
- **No cartão:** "Usei 1" em destaque; "Acabou" e "Joguei fora" secundários; **"Desfazer última baixa" como botão de texto discreto, separado** embaixo. Campo "Mínimo" menor, sem competir com o nome.

### 4) Receitas
- **Ordem:** abas (Todas/Dieta/Favoritas) → **Sugestões** → "🍅 O que cozinhar com isto?" → **Cardápio da semana por último**. "＋ Nova receita" continua no topo, como secundário.
- **No cartão, um destaque por situação:** dá para fazer → "Fazer" em destaque; falta → "Falta → lista" em destaque; "Ver receita" secundário; estrela com texto "☆ Favoritar" (★ Favorita quando marcada).
- **Na tela da receita, um único botão laranja conforme a situação** ("🍲 Fazer receita" ou "O que falta → lista"); Favoritar e Editar secundários; **"Remover" separado, sozinho embaixo** (com divisor).

### 5) Preços
- **Busca no topo: "🔎 Buscar produto ou mercado"** (busca nas compras antigas por mercado ou produto).
- **Depois:** Mercado mais barato → Histórico por produto → Gasto do mês → Últimas conferências no caixa. O **orçamento saiu daqui e virou linha-resumo no fim**, com os números (orçamento, gasto, quanto ainda dá/passou, mês passado e média por ida) e link "Ver orçamento no Início".
- **Linha de produto com "Ver ›" no fim.**
- **As abas de tipo do "Mercado mais barato" abrem na aba que ficou aberta na Lista** (trocar de aba na Lista sincroniza; entrar em Preços reabre na aba da Lista; trocar dentro de Preços continua valendo até sair).

### 6) Ajustes
- **Nova ordem dos painéis:** Compras → Validade e alertas → Backup e sincronização → Bloqueio do app → **Tema e nome juntos** (com "Ver o começo guiado de novo" como botão de texto dentro) → Zona de perigo por último.
- **Backup com hierarquia:** "☁️ Sincronizar com Google Drive" em destaque; Exportar/Importar como **par secundário lado a lado**; Compartilhar backup/Exportar para Excel como **botões de texto discretos**; **"Sair da conta Google" discreto perto do e-mail da conta**.
- **Botões "Salvar…" secundários** (Salvar ajustes de compras, Salvar alertas de validade, Salvar nome).

### 7) Janelas que abrem por cima
- **Rodapé fixo nas janelas longas** (pré-lista, montar lista do próximo mês, conferência da nota, fechar compra): Cancelar à esquerda, ação principal à direita, sempre visível sem rolar — inclusive o **total visível no rodapé** do fechar compra ("Total: R$ X", atualiza ao digitar) e da conferência da nota. Cabeçalho da janela também fixo, com respiro (scroll-padding) para o conteúdo nunca ficar escondido atrás do rodapé. O "Fechar" da pré-lista virou "Cancelar", como nas outras.
- **Janela de resultado do backup: um destaque conforme o caso** (falhou salvar → Compartilhar; baixou → Baixar novamente; enviado ao Drive → Fechar), os outros discretos.
- **"✕" de fechar as janelas maior** (44×44px, com borda), fácil de tocar.

## Limites honestos (v1.6.0)

- **Não foi testado no aparelho real.** Testes com mocks (jsdom) e renderização aproximada das telas (capturas em `capturas-v160/`, geradas com WeasyPrint a partir do DOM semeado com dados de exemplo, tema Padrão, largura de celular — o renderizador não é o navegador do Android: botões/sub-abas esticam mais e o comportamento fixo (sticky) do Fechar compra e dos rodapés das janelas só se confirma no aparelho). A validação final é o teste do Marcio no celular.
- **Continuam os limites da leitura da nota (v1.4.x/1.5.0):** internet para buscar a nota na SEFAZ, formato da Paraíba primeiro, possível bloqueio/captcha, validação com cupom real pendente, APK de ~24,7 MB pelo leitor de QR code.
- **Nenhuma função foi removida** — conferido por teste que varre os botões/handlers de todas as telas e pelas 1.402 asserções anteriores continuarem passando (só as de versão, do título da busca em Preços e do botão novo da tela vazia do Início foram atualizadas para a estrutura aprovada, sem afrouxar comportamento).

## Testes (v1.6.0)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Etapa 7 (Drive): 77 · Plugins: 31 · Ícone: 93 · v1.0.9: 88 · v1.1.0: 86 · v1.1.1: 42 · v1.2.0: 39 · v1.3.0: 49 · v1.3.1: 22 · v1.4.0: 79 · v1.4.1: 26 · v1.5.0: 77 · **v1.6.0: 88** — total **1.490 checks "ok", 0 falhas**.
- **Novo `test/test-v160.js` (88 checks):** cabeçalho/mês discreto; Início (tela vazia com botão que leva à Lista, atalhos após os cartões, Ver lista destaque/Repetir secundário, Fazer backup agora e Ajustar orçamento levando à seção certa em Ajustes, painel de validade único ordenado sem perder local/lote/total, Está acabando/Não tinha intactos); Lista (blocos Montar/No mercado com destaques, formulário recolhido com ordem Item/Falar/Qtd/Unidade/Preço → Mais detalhes → vários, abrir/adicionar/adicionar-vários funcionando sem fechar o painel, Fechar compra fixo com marcados/total e CSS sticky, Remover com texto longe do Não tinha, Modo mercado sem botões de montar e com Fechar fixo, Limpeza vazia igual às outras); Estoque (ordem QR → busca/cartões → guardar à mão recolhido → histórico recolhido, guardar funcionando, cartão com Usei 1 destaque/Acabou/Joguei fora secundários/Desfazer texto separado/Mínimo menor); Receitas (ordem abas → Sugestões → cozinhar com isto → cardápio, Nova receita secundário, um destaque por situação no cartão e no detalhe, Ver/Favoritar com texto, Remover sozinho embaixo); Preços (busca no topo, ordem dos painéis, Ver ›, orçamento linha-resumo com link, abas do Mercado mais barato seguindo a aba da Lista); Ajustes (ordem dos painéis, hierarquia do backup, Sair discreto perto do e-mail, Salvar… secundários, Tema e nome juntos com começo guiado em texto); janelas (rodapé/cabeçalho fixos com respiro, ✕ 44px, Cancelar à esquerda nas janelas longas, total no rodapé do fechar compra e da nota atualizando/limpando, resultado do backup com um destaque por caso); nenhuma função removida (varredura de handlers); versão 1.6.0/v25 consistente.
- **Conferência visual:** capturas das telas (Início, Lista, Lista com formulário aberto, Modo mercado, Estoque, Receitas, detalhe da receita, Preços, Ajustes, janelas da pré-lista/fechar compra/nota) em `capturas-v160/*.png`, inspecionadas uma a uma: ordem e destaque conferem com o aprovado, nada sobreposto no render aproximado; o comportamento fixo ao rolar (Fechar compra, rodapés) é CSS sticky padrão e precisa da confirmação no aparelho.
- **Verificação dentro do APK v25:** `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 25, versionName 1.6.0, label "Minha Despensa"; permissão `CAMERA` no manifesto; `apksigner verify` OK, mesma chave da v24 (SHA-256 `1a6e1a9d…aabe04`); `assets/capacitor.plugins.json` com os 6 plugins (ML Kit incluído); `assets/public/index.html` byte-idêntico ao `www/index.html` (md5 `f6d214094a4e2476a962f89f8597104c`), com o rodapé "Versão 1.6.0 (v25)"; Client ID do projeto próprio único no app (o do Minhas Finanças ausente); 102 ícones SVG presentes e logo inalterado (`assets/public/img/app-icon.png` byte-idêntico ao do projeto).
- **Commit:** `9b25b31` (release v1.6.0).

## O que Marcio deve testar no celular (v1.6.0)

- **⚠️ O teste real no celular segue pendente.** Tudo acima foi testado com mocks (jsdom), renderização aproximada e conferência dentro do APK; o comportamento no aparelho real ainda não foi confirmado.
- **Instalar por cima da v1.5.0** e conferir que os dados continuam lá e o rodapé marca "Versão 1.6.0 (v25)".
- **Início:** atalhos logo depois dos cartões; "Fazer backup agora" (se o aviso aparecer) e "Ajustar orçamento" levando ao lugar certo em Ajustes; painel "⏰ Vence logo — usar primeiro" com tudo que vencia antes.
- **Lista:** blocos "Montar a lista"/"No mercado"; tocar em "➕ Adicionar item" e adicionar um item (o formulário não pode fechar na sua cara); rolar a lista e conferir o **"✅ Fechar compra" fixo embaixo** com os marcados, sem cobrir o último item; "Remover" com texto longe do "Não tinha"; **Modo mercado** sem Pré-lista/Repetir/Próximo mês.
- **Estoque:** QR code no topo, busca/cartões, "➕ Guardar um produto à mão" e histórico recolhidos abrindo com um toque; cartão com "Usei 1" em destaque e "Desfazer última baixa" discreto.
- **Receitas:** Sugestões antes do cardápio; um botão laranja por situação no cartão e na tela da receita; "Remover" sozinho embaixo.
- **Preços:** busca no topo; ordem Mercado mais barato → Histórico → Gasto → Conferências; "Ver ›" nos produtos; abas do Mercado mais barato abrindo na aba que ficou na Lista.
- **Ajustes:** nova ordem dos painéis; Sincronizar em destaque, Exportar/Importar lado a lado, Compartilhar/Excel discretos, "Sair da conta Google" perto do e-mail.
- **Janelas longas** (pré-lista, próximo mês, nota, fechar compra): rodapé com Cancelar/ação sempre visível ao rolar, total no rodapé do fechar compra, ✕ maior fácil de tocar.
- Se algo ficar escondido atrás de rodapé fixo ou botão difícil de alcançar, anotar a tela e o que aconteceu — é com isso que o ajuste é feito.

---

# Minha Despensa (novo) — Entrega v1.5.0 (nome bonito do mercado + montar lista do próximo mês)

Data: 17/12/2026. Duas funções aprovadas por Marcio na mesma conversa ("Pode fazer assim" para as duas): **(1)** na conferência da nota, ajustar o nome do mercado (que vem como razão social, ex.: "SUPERMERCADO TAL LTDA") e o app lembrar o nome bonito daquele mercado nas próximas notas; **(2)** aproveitar o histórico real de compras (notas importadas e fechamentos) e o estado do estoque para sugerir a lista de compras do próximo mês, com tela de conferência antes de adicionar.

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v24.apk`
- **Tamanho:** 25.884.362 bytes (~24,7 MB) · **MD5:** `12194d450d44f4ec2cb3b034b6a873c6` (conferido igual no Drive)
- **Versão:** 1.5.0 · **versionCode:** 24 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v23), instala por cima da v1.4.1 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1P3_I3TPWj4zlAelTAcf4NeRcDEEtuFbh/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50042128430 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v1.5.0`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (v1.5.0)

### Função 1 — Nome bonito do mercado

1. **Campo editável na conferência:** o nome do mercado vem preenchido da nota e pode ser ajustado antes de confirmar; a tela explica que o nome ajustado será lembrado para aquele mercado e avisa quando o nome já veio de um ajuste anterior.
2. **Lembrado por mercado:** o nome bonito fica guardado pela chave do CNPJ da nota (se a nota não trouxer CNPJ, a chave é o nome original da nota; mercado diferente não herda o nome de outro). Nas próximas notas do mesmo mercado, o campo já vem preenchido com o nome bonito.
3. **Onde grava:** o nome bonito é o que fica na compra fechada e junto dos preços. Registros antigos **não** são reescritos retroativamente.
4. **Apagar o campo:** nome vazio não é gravado — nesta compra volta o nome vindo da nota e o nome bonito lembrado continua guardado para as próximas.
5. **Backup:** o mapa de nomes bonitos vai no backup (round-trip completo); backup antigo sem o campo não apaga o mapa atual, nem na mescla nem na restauração; mesclar une os mapas sem duplicar, em conflito vence o ajuste mais recente (em empate, o do backup importado).

### Função 2 — Montar lista do próximo mês

1. **Botão "Montar lista do próximo mês" na tela Lista**, perto da Pré-lista. A pré-lista e a função de repetir a compra/lista do mês passado continuam intactas.
2. **Três fontes de sugestão:** (a) compras recentes reais (notas importadas e fechamentos manuais), com a quantidade da última compra de cada item; (b) o que está acabando ou já acabou no estoque (inclusive item sem compra registrada, sugerido pela pré-lista; acabando sem compra sugere o que falta para o mínimo); (c) o que ele compra com regularidade (item comprado em 2 ou mais meses), também com a quantidade da última compra. Item comprado uma única vez há muito tempo não é sugerido.
3. **Bem abastecido não vem marcado:** item cujo estoque atual já é maior ou igual à quantidade típica da compra aparece na conferência **desmarcado e sinalizado** ("ainda tem no estoque"), para não comprar dobrado — decisão registrada: aparece para ele poder marcar se quiser, mas nunca entra sozinho.
4. **Conferência antes de adicionar:** itens agrupados por tipo (Mercado/Feira/Farmácia/Açougue/Frios/Limpeza), marcados/desmarcáveis, quantidade e nome editáveis; item que já está na lista do próximo mês vem desmarcado, sinalizado "já na lista" e com a caixinha desabilitada. Ao confirmar, só os marcados entram, cada um na aba do seu tipo, sem duplicar — confirmar de novo não duplica quem já entrou.
5. **Nome abreviado de nota:** casa com a pré-lista pelos mecanismos existentes (ex.: "ARROZ TP1 5KG" → Arroz); o que não casar aparece como item editável na conferência, nunca some em silêncio.
6. **Honestidade com pouco histórico:** com poucas compras, a tela avisa que a sugestão se baseia na última compra; sem histórico nenhum (nenhuma compra e nada acabando), mostra mensagem clara explicando e nenhum item inventado — o botão de adicionar nem aparece.

## Limites honestos (v1.5.0)

- **A sugestão melhora com o histórico.** No começo ela se baseia mais na última compra; conforme as notas forem sendo importadas mês a mês, o padrão de compra fica mais fiel.
- **Não foi testado com nota real nem no aparelho.** Testes com mocks (jsdom) e fixtures sintéticas; a validação final é o teste do Marcio com cupom real e no celular dele.
- **Continuam os limites da leitura da nota (v1.4.x):** precisa de internet para buscar a nota na SEFAZ (o resto segue offline); formato da Paraíba primeiro (outro estado pode funcionar pelo link do QR code se o layout for o DANFE comum; pela chave digitada, só a PB); a SEFAZ pode bloquear consulta automática ou pedir captcha — nesse caso o app explica e nada é salvo; APK de ~24,7 MB por causa do leitor nativo de QR code (ML Kit).

## Testes (v1.5.0)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Etapa 7 (Drive): 77 · Plugins: 31 · Ícone: 93 · v1.0.9: 88 · v1.1.0: 86 · v1.1.1: 42 · v1.2.0: 39 · v1.3.0: 49 · v1.3.1: 22 · v1.4.0: 79 · v1.4.1: 26 · **v1.5.0: 77** — total **1.402 checks "ok", 0 falhas**. (Asserções antigas de versão atualizadas para 1.5.0/v24, preservando a intenção de cada teste.)
- **Novo `test/test-v150.js` (77 checks):** função 1 — campo editável preenchido da nota, nome bonito gravado na compra fechada e nos preços, mapa lembrado por CNPJ e aplicado na próxima nota do mesmo mercado, compra antiga não reescrita, nome vazio volta ao da nota sem sujar o mapa, sem CNPJ a chave é o nome original, mercado diferente não herda, mapa no backup (round-trip, backup antigo preserva o atual na mescla e na restauração, mescla une sem duplicar, conflito vence o ajuste mais recente e em empate o importado); função 2 — fontes (a)/(b)/(c) com quantidades da última compra, regular fora das recentes, item único antigo fora, bem abastecido desmarcado e sinalizado (inclusive estoque igual à compra típica), acabando/acabou marcados, nome abreviado casando e sem casamento aparecendo editável, conferência agrupada por tipo com já-na-lista desmarcado/sinalizado/desabilitado, marcar/desmarcar/editar e confirmar sem duplicar, sem histórico com mensagem clara e sem item inventado, pouco histórico avisando a base na última compra, pré-lista e repetir mês passado intactos, versão 1.5.0/v24 consistente.
- **Verificação dentro do APK v24:** `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 24, versionName 1.5.0, label "Minha Despensa"; permissão `CAMERA` no manifesto; `apksigner verify` OK, mesma chave da v23 (SHA-256 `1a6e1a9d…aabe04`); `assets/capacitor.plugins.json` com os 6 plugins (ML Kit incluído); `assets/public/index.html` byte-idêntico ao `www/index.html` (md5 `8ff5bba20c01c081343b7f9d89e347cf`); Client ID do projeto próprio único no app (o do Minhas Finanças ausente); 102 ícones SVG presentes e logo inalterado.
- **Commit:** `85c0aa1` (release v1.5.0).

## O que Marcio deve testar no celular (v1.5.0)

- **⚠️ O teste real no celular segue pendente.** Tudo acima foi testado com mocks, fixtures sintéticas e conferência dentro do APK; o comportamento no aparelho real ainda não foi confirmado.
- **Instalar por cima da v1.4.1** e conferir que os dados continuam lá e o rodapé marca "Versão 1.5.0 (v24)".
- **Nome bonito:** ler o QR code de uma nota, ajustar o nome do mercado na conferência (ex.: tirar o "LTDA") e confirmar; depois ler outra nota do mesmo mercado e conferir que o nome bonito já vem preenchido sozinho.
- **Lista do próximo mês:** na tela Lista, tocar em "Montar lista do próximo mês", conferir a sugestão (o que vem marcado, o que vem desmarcado por ainda ter no estoque), desmarcar um item, ajustar uma quantidade e confirmar — os itens têm que entrar na lista do próximo mês, cada um na aba do seu tipo, sem duplicar o que já estava lá.
- Se algo falhar, anotar a mensagem exata e, no caso da nota, a loja/estado do cupom — é com isso que o ajuste é feito.

---

# Minha Despensa (novo) — Entrega v1.4.1 (QR code da nota no Estoque: pós-compra)

Data: 17/12/2026. Correção de enquadramento pedida por Marcio logo depois da v1.4.0: "A idéia não era essa é pra usar depois que realizar as compras ou seja pra alimentar o estoque" — e, perguntado se era só estoque ou estoque + fechar a compra junto, ele escolheu **"Alimentar o estoque e fechar a compra junto"**. Ou seja: a leitura do QR code da nota é função do momento pós-compra, ao chegar em casa, para guardar/alimentar o estoque — não é função de montar lista. O comportamento ao confirmar continua completo: itens no estoque (lotes) **e** compra fechada junto (orçamento, preços na aba Preços).

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v23.apk`
- **Tamanho:** 25.878.290 bytes (~24,7 MB) · **MD5:** `879a1c72dfb3648b0060f4e7a94a9e43` (conferido igual no Drive)
- **Versão:** 1.4.1 · **versionCode:** 23 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v22), instala por cima da v1.4.0 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1aiLONSZDuVB50365ar9ujjs8ahp9EcOc/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50038363991 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v1.4.1`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (só o lugar e o enquadramento)

1. **Botão no Estoque, fora da Lista:** a tela Estoque ganhou no topo o painel **"🧾 Chegou do mercado?"** com o botão **"🧾 Ler QR code da nota"** e a explicação de que os itens entram no estoque e a compra fecha junto, sem digitar item por item. O botão foi **removido da tela Lista** (era justamente a correção dele: não é função da lista). Nenhum outro atalho foi criado — um lugar só, o Estoque. O painel de estoque vazio também aponta para a leitura do QR code.
2. **Textos do fluxo no pós-compra:** título do modal "🧾 Guardar as compras pela nota"; intro "Chegou do mercado? Leia o QR code impresso no cupom da compra para guardar tudo em casa…"; conferência centrada em "Confira o que vai entrar no estoque" e no fecho "os itens marcados entram no estoque, a compra fecha junto (com a data da nota, entrando no orçamento do mês) e os preços vão para a aba Preços"; botão de confirmar "Guardar no estoque e fechar a compra". O casamento com itens da lista do mês continua existindo como bônus silencioso (baixa da lista se casar), sem ser exigência nem o centro da tela.
3. **Depois de confirmar, cai na tela Estoque** (para ver o que foi guardado), com o aviso "Compras guardadas no estoque: R$ X · compra fechada e preços atualizados".
4. **Nada mais mudou:** leitura por câmera/link/chave digitada, busca na página oficial da SEFAZ-PB com internet, conferência marcável com nome editável, tipo da compra, forma de pagamento (vales incluídos), proteção contra duplicidade pela chave, erros honestos sem salvar nada e privacidade (só o endereço oficial da nota) — tudo igual à v1.4.0. Logo, Client ID do projeto próprio, pré-lista de 169 itens, biblioteca de ícones e funcionalidades existentes intactos. Minhas Finanças e o Despensa antigo não foram tocados.
5. **Versão:** 1.4.1 / versionCode 23 (`package.json`, `android/app/build.gradle`, rodapé "Versão 1.4.1 (v23)" e `APP_VERSION`).

## Limites honestos (continuam os da v1.4.0)

- **Precisa de internet para buscar a nota** (a página fica no site da SEFAZ). Sem internet, a importação não acontece — o resto do app segue offline.
- **Formato da Paraíba primeiro.** Outro estado pode funcionar pelo link do QR code se a página seguir o layout DANFE comum; se for diferente, o app avisa e não importa. Pela chave digitada, só a PB é montada.
- **A SEFAZ pode bloquear consulta automática ou pedir captcha** em alguns momentos; nesse caso o app explica e nada é salvo.
- **Não foi testado com nota real nem no aparelho.** Testes com fixtures sintéticas e mocks; a validação final é o teste do Marcio com um cupom real.
- **APK de ~24,7 MB** por causa do leitor nativo de QR code (ML Kit), como na v1.4.0.

## Testes (v1.4.1)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Etapa 7 (Drive): 77 · Plugins: 31 · Ícone: 93 · v1.0.9: 88 · v1.1.0: 86 · v1.1.1: 42 · v1.2.0: 39 · v1.3.0: 49 · v1.3.1: 22 · v1.4.0: 79 · **v1.4.1: 26** — total **1.325 checks "ok", 0 falhas**. (Asserções antigas de versão atualizadas para 1.4.1/v23, preservando a intenção de cada teste; o teste de interface da v1.4.0 passou a esperar o botão no Estoque e a ausência dele na Lista.)
- **Novo `test/test-v141.js` (26 checks):** painel "Chegou do mercado?" e botão presentes no Estoque, ausentes na Lista/Início/Ajustes; fluxo completo a partir do Estoque (intro e conferência enquadradas no pós-compra, título e botão de confirmar novos, confirmar guarda 3 lotes no estoque + fecha a compra + registra preços + cai na tela Estoque mostrando os itens); duplicidade pela chave e erro offline intactos, sem salvar nada; versão 1.4.1/v23 consistente (rodapé, `APP_VERSION`, `package.json`, `build.gradle`, artefato do workflow).
- **Verificação dentro do APK v23:** `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 23, versionName 1.4.1, label "Minha Despensa"; permissão `CAMERA` no manifesto; `apksigner verify` OK, mesma chave da v22 (SHA-256 `1a6e1a9d…aabe04`); `assets/capacitor.plugins.json` com os 6 plugins (ML Kit incluído); `assets/public/index.html` byte-idêntico ao `www/index.html` (md5 `81743b46d98710f3c47d6a18f80262aa`), com o painel do Estoque e o rodapé "Versão 1.4.1 (v23)"; Client ID do projeto próprio único no app (o do Minhas Finanças ausente); 102 ícones SVG e logo do cabeçalho presentes e inalterados.
- **Commit:** `d063c0b` (release v1.4.1).

## O que Marcio deve testar no celular (v1.4.1)

- **⚠️ O teste real no celular segue pendente.** Tudo acima foi testado com mocks (jsdom), fixtures sintéticas e conferência dentro do APK; o comportamento no aparelho real ainda não foi confirmado.
- **Instalar por cima da v1.4.0** e conferir que os dados continuam lá e o rodapé marca "Versão 1.4.1 (v23)".
- **Chegar das compras:** abrir a aba **Estoque**, tocar em "🧾 Ler QR code da nota" no painel "Chegou do mercado?", ler o QR code de um cupom de verdade, conferir os itens na tela de conferência e confirmar em "Guardar no estoque e fechar a compra" — os itens têm que aparecer no estoque e a compra fechada no mês.
- **Conferir que o botão sumiu da Lista** e que ler o mesmo cupom de novo avisa que a nota já foi importada, sem duplicar.
- Se algo falhar, anotar a mensagem exata e a loja/estado do cupom — é com isso que o parser é ajustado.

---

# Minha Despensa (novo) — Entrega v1.4.0 (importar compra pelo QR code da nota fiscal)

Data: 17/12/2026. Marcio aprovou o fluxo: usar o QR code da nota fiscal do mercado (NFC-e) para lançar os itens comprados no Minha Despensa. Botão novo **"🧾 Ler QR code da nota"** na tela Lista, junto à Pré-lista e ao Modo mercado. O app lê o QR code do cupom (ou aceita colar o link / digitar os 44 números da chave), busca os itens na página oficial da SEFAZ, mostra uma **tela de conferência** (marcar/desmarcar, nome editável, quantidade/unidade/preço, tipo da compra, forma de pagamento com vales, desconto) e só salva ao confirmar — reusando o mesmo fechamento de compra de sempre: compra fechada com a data da nota, entrada no estoque por lotes, preços na aba Preços e itens casados baixados da lista do mês. A mesma nota não entra duas vezes (a chave fica guardada e vai no backup).

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v22.apk`
- **Tamanho:** 25.878.070 bytes (~24,7 MB) · **MD5:** `49baa03bd85420e437bdf1f95242efe5` (conferido igual no Drive)
- **Versão:** 1.4.0 · **versionCode:** 22 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v21), instala por cima da v1.3.1 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1gAAJ9_TUQCAccx4iCGgELtdhv6sy6sOx/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50035862058 (workflow `build-apk.yml`, verde, incluindo a verificação dos 6 plugins dentro do APK; artefato `minha-despensa-nova-v1.4.0`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)
- **⚠️ O APK cresceu de ~3,6 MB para ~24,7 MB** por causa do leitor de QR code nativo (ML Kit: modelo de leitura embutido + bibliotecas para todas as arquiteturas). É o preço de ler o cupom com qualidade (papel dobrado, pouca luz) sem depender de download na hora. Se o tamanho incomodar, dá para enxugar depois (só arquiteturas ARM, ou leitor em JavaScript embutido, mais fraco).

## Como funciona

1. **Ler o QR code:** na tela Lista, botão "🧾 Ler QR code da nota" → "Abrir a câmera". A permissão da câmera é pedida na hora, em português, só para ler o cupom; sem permissão, o app explica e oferece a alternativa manual. Leitor: `@capacitor-mlkit/barcode-scanning` 9.0.0 (versão compatível com o Capacitor 9 do projeto, peer `>=9.0.0`), câmera atrás da tela com botão de cancelar por cima, modelo ML Kit embutido no APK (meta-data `barcode_ui` no manifesto) e permissão `CAMERA` declarada.
2. **Alternativa manual:** colar o link do QR code ou digitar os 44 números da chave (com ou sem espaços). Pela chave digitada, a consulta é montada para a Paraíba (`sefaz.pb.gov.br/nfce?p=<chave>`); chave de outro estado pede o link/QR. A chave é validada antes de buscar: estado, modelo 65 (NFC-e; modelo 55 é recusado com explicação) e dígito verificador. Link de domínio antigo da PB (`receita.pb.gov.br`, extinto) é aceito e trocado para o domínio atual. Só endereço oficial `.gov.br` é aberto — QR code qualquer não é acessado.
3. **Buscar a nota:** HTTP nativo do Capacitor (`CapacitorHttp`, do próprio `@capacitor/core` — não aparece no `capacitor.plugins.json`, é registrado pelo Bridge; a configuração que ligaria o patch do `fetch` global **não** foi ligada, para não mudar o resto do app). Tenta `https://` no mesmo endereço primeiro e, se não der, o `http://` original do QR code — o manifesto libera http só para os domínios da SEFAZ-PB (`network_security_config.xml`), nunca para o resto. A página é decodificada respeitando o charset dela (ISO-8859-1/UTF-8), para os acentos dos nomes não quebrarem.
4. **Ler a página (parser):** a consulta da SEFAZ mostra o DANFE em HTML, layout parecido entre os estados. O parser é defensivo, em camadas: linhas de tabela no formato "Descrição (Código: x) Qtde.: q UN: u Vl. Unit.: p | Vl. Total t", o mesmo padrão no texto corrido e tabela genérica com cabeçalho (Descrição/Quantidade/Unidade/Valor). Lê itens (nome, quantidade — inclusive decimal, ex. 0,79 kg —, unidade, preço unitário e total do item), loja e CNPJ, data/hora da emissão, desconto, acréscimo, valor a pagar e forma(s) de pagamento (Pix, dinheiro, cartão, vale alimentação/refeição; cheque/boleto/outros não são pré-preenchidos, a pessoa escolhe). Valores pt-BR ("1.234,56") e unidades da nota (UN, KG, LT, PCT, DZ...) mapeados para as unidades do app. Se não reconhecer os itens, dá erro claro em vez de importar errado. Nota de outro estado: tenta o mesmo parser genérico; se o layout for diferente, avisa com clareza.
5. **Conferência (nada salvo antes):** cada item com caixinha marcar/desmarcar, nome editável (na nota vem abreviado, ex. "ARROZ TP1 5KG"), sugestão de casamento com item da lista do mês/pré-lista quando reconhece (normaliza caixa/acentos/abreviações: "LEITE COND 395G" → Leite condensado, "SABAO PO 800G" → Sabão em pó; na dúvida, mantém o nome da nota), quantidade/unidade/preço conferíveis, tipo da compra (Mercado padrão, pode trocar), loja, desconto/acréscimo da nota e forma(s) de pagamento — pré-preenchidas da nota quando reconhecidas, incluindo pagamento dividido e vales. Desmarcar item ou mudar desconto ajusta o valor a pagar (com uma forma de pagamento, o valor acompanha sozinho; com várias, o app avisa se a soma não fechar).
6. **Confirmar:** cria o fechamento reusando o padrão existente (sem caminho paralelo): compra registrada com nome da loja e **data/mês da nota** (orçamento e relatórios caem no mês certo), total fechado batendo com a nota (itens − desconto + acréscimo = valor a pagar, pagamento dividido somando o valor a pagar), entrada no estoque por lotes, preços no histórico da aba Preços e itens casados com a lista do mês baixados dela igual ao fechamento manual (item marcado à mão na lista **não** entra junto na nota). O fechamento manual não mudou: sem os campos novos, ele se comporta exatamente como antes.
7. **Duplicidade:** as chaves das notas importadas ficam guardadas nos dados do app (`importedNfceKeys`) e **vão no backup** (restaurar/mesclar junta as chaves sem duplicar). Ler a mesma nota de novo avisa que já foi importada e não duplica — a conferência nem abre, e a chave é gravada no mesmo salvamento da compra (se salvar falhar, nada fica pela metade).
8. **Erros honestos, nada salvo, sem travar:** sem internet, portal fora do ar/bloqueado (403/429), captcha da SEFAZ, QR code que não é de NFC-e, nota cancelada, nota não encontrada (contingência), layout não reconhecido, permissão de câmera negada — todos com explicação em português simples e o caminho manual disponível.
9. **Privacidade:** o app só acessa o endereço da SEFAZ que veio no QR code (ou o montado da chave digitada). Nada mais sai do celular: sem servidor intermediário, sem analytics. O resto do app continua offline; internet só para buscar a nota.
10. **Versão:** 1.4.0 / versionCode 22 (`package.json`, `android/app/build.gradle`, rodapé "Versão 1.4.0 (v22)" e `APP_VERSION`). Logo, Client ID do projeto próprio, pré-lista de 169 itens, biblioteca de ícones e funcionalidades existentes intactos. Minhas Finanças e o Despensa antigo não foram tocados.

## Limites honestos

- **Precisa de internet para buscar a nota** (a página fica no site da SEFAZ). Sem internet, a importação não acontece — o resto do app segue offline.
- **Formato da Paraíba primeiro.** Outro estado pode funcionar pelo link do QR code se a página seguir o layout DANFE comum; se for diferente, o app avisa e não importa. Pela chave digitada, só a PB é montada.
- **A SEFAZ pode bloquear consulta automática ou pedir captcha** em alguns momentos; nesse caso o app explica e nada é salvo (dá para abrir o link no navegador e lançar à mão).
- **Não foi testado com nota real nem no aparelho.** Os testes usam fixtures HTML sintéticas fiéis ao layout conhecido das consultas (nenhuma nota de ninguém foi acessada) e mocks de câmera/rede. A validação final depende do teste do Marcio com um cupom real — principalmente: a página da SEFAZ-PB responder ao app, o layout real bater com o parser e a câmera ler o QR code impresso.
- **APK maior (~24,7 MB)** por causa do leitor nativo de QR code (ver acima).

## Testes (v1.4.0)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Etapa 7 (Drive): 77 · Plugins: 31 · Ícone: 93 · v1.0.9: 88 · v1.1.0: 86 · v1.1.1: 42 · v1.2.0: 39 · v1.3.0: 49 · v1.3.1: 22 · **v1.4.0: 78** — total **1.298 checks "ok", 0 falhas**. (Asserções antigas de versão/plugins atualizadas para 1.4.0/v22 e 6 plugins, preservando a intenção de cada teste.)
- **Novo `test/test-v140.js` (78 checks):** extração da chave (URL PB válida, domínio antigo, outra UF, modelo 55, QR inválido/não-NFC-e, chave digitada com espaços, chave de outro estado, dígito verificador); parser com fixtures sintéticas (itens, quantidade decimal, preços, desconto, total, loja/CNPJ, data da emissão × data da consulta, pagamento dividido com vale alimentação + cartão, Pix + dinheiro, vale refeição, tabela genérica, nota cancelada, captcha, inexistente, layout irreconhecível, charset ISO-8859-1/UTF-8); casamento com pré-lista/lista (abreviações, preferência pela lista do mês, desconhecido não casa à força); conferência (marcar/desmarcar, editar nome, totais); confirmação gerando fechamento + estoque + preços + orçamento, com item marcado à mão fora da nota; duplicidade pela chave; erros (offline/portal bloqueado/captcha/QR inválido) sem salvar nada; câmera mockada (permissão concedida lê e abre a conferência; negada explica e oferece a chave); backup incluindo as chaves (restaurar e mesclar sem duplicar); interface/versão/plugin/manifesto.
- **Verificação dentro do APK v22:** pacote `com.marcioconcampos.minhadespensa2`, versionCode 22, versionName 1.4.0, label "Minha Despensa"; assinatura v2 válida, 1 assinante, mesma chave da v21 (SHA-256 acima); `assets/capacitor.plugins.json` com os **6 plugins** (os 5 anteriores + `@capacitor-mlkit/barcode-scanning`; o CapacitorHttp é do `@capacitor/core` e não entra no JSON); permissão `CAMERA` no manifesto; `assets/public/index.html` byte-idêntico ao `www/index.html` (md5 `aaa403df48aedcf43ac59fb40822b9df`), com `APP_VERSION='1.4.0'`, rodapé 1.4.0 (v22) e o botão da nota; Client ID do projeto próprio presente uma vez e nenhum outro; logo do cabeçalho byte-idêntico ao da v21; 102 ícones de itens presentes; modelo ML Kit e bibliotecas nativas do leitor dentro do APK.
- **Commit:** `30516d8` (release v1.4.0).

## O que Marcio deve testar no celular (v1.4.0)

- **⚠️ O teste real no celular segue pendente** — e nesta versão ele é decisivo, porque a leitura da nota de verdade (página real da SEFAZ-PB + câmera no cupom impresso) só dá para validar no aparelho, com um cupom dele.
- **Instalar por cima da v1.3.1** (o arquivo cresceu para ~24,7 MB) e conferir que os dados continuam lá e o rodapé marca "Versão 1.4.0 (v22)".
- **Ler um cupom de verdade:** Lista → "🧾 Ler QR code da nota" → "Abrir a câmera" (aceitar a permissão) → apontar para o QR code do cupom. Conferir se a tela de conferência abre com os itens, quantidades, preços, desconto, total e forma de pagamento batendo com o cupom.
- **Na conferência:** desmarcar um item e ver o total mudar; corrigir um nome abreviado; trocar o tipo da compra se precisar; confirmar e conferir a compra fechada, o estoque (aba Estoque) e os preços (aba Preços).
- **Duplicidade:** ler o **mesmo** cupom de novo — tem que avisar que a nota já foi importada, sem duplicar a compra.
- **Digitação manual:** no mesmo botão, digitar os 44 números da chave de um cupom da Paraíba (ou colar o link) e buscar a nota.
- **Sem internet:** com o Wi-Fi/dados desligados, tentar ler — tem que explicar que precisa de internet e não salvar nada.
- Se algo falhar, anotar a mensagem exata que o app mostrar (e, se der, qual era a loja/estado do cupom) — é com isso que o parser é ajustado.

---
# Minha Despensa (novo) — Entrega v1.3.1 (novo logo aprovado)

Data: 17/12/2026. Marcio pediu um logo novo a partir do carrinho vazado azul da tela Lista, com sacola de papel pardo sem alça e produtos saindo da sacola, mostrando a prévia antes de alterar no app. Ele gostou da opção 3 (carrinho meio de frente) com os produtos da opção 2 (cenouras, maçã e pão) e aprovou a versão ajustada em 17/12/2026: "Aprovado, pode aplicar como logo". Combinado ao aplicar: tirar o fundo branco da arte (para não virar quadrado branco no tema escuro) e manter o logo igual dentro e fora do app. Versão **só de troca de logo**: funcionalidades, dados, nomes, categorias, biblioteca de ícones dos itens e Client ID intactos.

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v21.apk`
- **Tamanho:** 3.767.142 bytes (~3,6 MB) · **MD5:** `8f0fb836981dcc74e9924e969a9fa54d` (conferido igual no Drive)
- **Versão:** 1.3.1 · **versionCode:** 21 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v20; SHA-1 `75db7d4c2f90e846cf04b51ece03070367a6dc6a`), instala por cima da v1.3.0 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1mwy4Iwt10dQliuRi4LjUW67O-gAx19Ta/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 50031993651 (workflow `build-apk.yml`, verde, incluindo a verificação dos plugins dentro do APK; artefato `minha-despensa-nova-v1.3.1`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (v1.3.1)

1. **Novo logo (arte aprovada):** carrinho vazado azul-claro meio de frente, sacola de papel pardo sem alça dentro, cenouras com folhas, maçã vermelha e pão saindo da sacola — substitui o carrinho azul-marinho com duas sacolas pardas. Fonte: `icon-options/media-generation-logo-opcao3-produtos-opcao2-0-d43b352d-abb3-4596-a7af-56bb1452b936.webp` (1600×1600, fundo branco).
2. **Fundo branco removido (transparência):** máscara morfológica sobre a arte (o fundo é branco neutro; o interior mais claro do desenho fica bem acima do limiar) com descontaminação das bordas — sem halo branco e sem comer as partes claras (brilho do pão/maçã intactos); os vãos entre os arames do carrinho ficaram transparentes. Arte-mestre transparente versionada em `icon-options/logo-aprovado-transparente.png` (1024×1024, arte com 92% da altura, centrada) — é dela que saem todos os tamanhos. Prévia conferida em `previa-logo-v131.png` (raiz do projeto).
3. **Ícone do launcher (todas as densidades):** legacy `ic_launcher`/`ic_launcher_round` (48–192px) sobre fundo branco, arte com 88% da altura (raio máximo ~0,46 do tamanho — sem corte na máscara circular). Ícone adaptativo: fundo branco `#FFFFFF` (o adaptativo exige camada de fundo; branco combina com a arte aprovada e com o legacy) + `ic_launcher_foreground` transparente (108–432px) com a arte dentro da zona segura de 66dp (raio máximo medido ~32dp de 108 — sem corte em círculo, quadrado arredondado nem squircle). Estrutura de recursos inalterada (mesmos arquivos/XMLs, só os PNGs novos).
4. **Logo do cabeçalho = mesma arte, transparente:** `www/img/app-icon.png` agora é a arte aprovada com fundo transparente (384×384 RGBA, cantos transparentes, zero pixel branco opaco). O `.logo` perdeu o tile branco (fundo, raio e sombra de tile): fundo transparente com sombra suave só no desenho (`drop-shadow`) — **sem quadrado branco em nenhum dos 4 temas** (Padrão escuro, Horta, Feira, Fresco). `aria-label` atualizado para "Minha Despensa — carrinho de compras com sacola de papel, cenouras, maçã e pão". Dentro e fora são a mesma arte (mesma arte-mestre; enquadramento ajustado a cada uso).
5. **Versão:** 1.3.1 / versionCode 21 (`package.json`, `android/app/build.gradle`, rodapé "Versão 1.3.1 (v21)" e `APP_VERSION`). O nome do artefato do workflow passou para `minha-despensa-nova-v1.3.1`.
6. **O resto NÃO mudou:** funcionalidades, dados, nomes/quantidades/unidades/categorias, pré-lista de 169 itens, biblioteca de 102 ícones dos itens (`www/icons/`) e Client ID do projeto próprio "Minha Despensa" (único no APK) intactos. Minhas Finanças e o Despensa antigo não foram tocados.

## Testes (v1.3.1)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Etapa 7 (Drive): 77 · Plugins: 30 · Ícone: 93 · v1.0.9: 88 · v1.1.0: 86 · v1.1.1: 42 · v1.2.0: 39 · v1.3.0: 49 · v1.3.1: 22 — total **1.219 checks "ok", 0 falhas**. (Asserções antigas de versão atualizadas para 1.3.1/v21, preservando a intenção de cada teste.)
- **`test/test-icon.js` reescrito para a arte aprovada (84 → 93 checks):** 15 PNGs nas dimensões certas; legacy com cantos brancos e arte nova no centro (azul-claro/pardo); foreground RGBA transparente nos cantos, arte opaca no centro e dentro da zona segura (66dp); fundo adaptativo `#FFFFFF` e XMLs anydpi apontando foreground/background; cabeçalho com `<img>` da arte aprovada, `.logo` transparente sem tile branco, `aria-label` novo, sem SVG à mão nem gradiente verde antigo; `www/img/app-icon.png` 384×384 RGBA com cantos transparentes, zero branco opaco, as 5 cores-assinatura (azul-claro, pardo, verde, laranja, vermelho), proporção da arte (~0,84) e preenchimento do tile; launcher e foreground xxxhdpi com as mesmas 5 cores-assinatura (mesma arte dentro e fora); arte-mestre 1024×1024 transparente com as 5 cores.
- **Novo `test/test-v131.js` (22 checks):** versão 1.3.1/v21 consistente (rodapé, `APP_VERSION`, `package.json`, `build.gradle`, artefato do workflow, cadeia do `npm test`); escopo só-logo (Client ID próprio único, biblioteca de 102 SVG intacta, 4 temas presentes, cabeçalho sem tile branco, `aria-label` novo, marcadores da pré-lista intactos); arquivos da arte presentes (arte-mestre, prévia, logo do cabeçalho, 15 PNGs do launcher).
- **Conferência visual:** `previa-logo-v131.png` renderizada e inspecionada — ícone adaptativo e legacy em tamanho de tela inicial (56px) e ampliado, máscaras círculo/quadrado arredondado/squircle sobre papel de parede claro e escuro (sem corte do carrinho nem dos produtos, legível pequeno); cabeçalho nos 4 temas (sem quadrado branco, arte legível no escuro e no claro); arte-mestre sobre branco e preto (vãos do carrinho transparentes, sem halo nas bordas — conferido também em zoom da alça/arames).
- **Verificação dentro do APK v21:** `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 21, versionName 1.3.1, label "Minha Despensa"; `apksigner verify` OK (v2, 1 assinante CN=Marcio Campos, mesma chave da v20); `assets/capacitor.plugins.json` com os 5 plugins; **102 arquivos em `assets/public/icons/`**; `assets/public/index.html` byte-idêntico ao `www/index.html` (md5 `55af148105037e97dfd7b7b71d6a574b`), contendo `APP_VERSION='1.3.1'` e o rodapé 1.3.1 (v21); Client ID do projeto próprio presente uma vez e nenhum outro Client ID no app; `assets/public/img/app-icon.png` byte-idêntico ao `www/img/app-icon.png` (384×384, transparente, 5 cores-assinatura); os 15 PNGs do launcher dentro do APK são a arte nova (5 cores-assinatura em todos; xxxhdpi legacy e foreground pixel-idênticos aos do projeto, diferença máxima 0); comparando a listagem completa v20 × v21 (1.097 arquivos nos dois), só diferem 18: `AndroidManifest.xml` (versão), `assets/public/index.html`, `assets/public/img/app-icon.png` e os 15 PNGs do ícone — exatamente o escopo logo + versão.
- **Commit:** `dc9bbdd` (release v1.3.1).

## O que Marcio deve testar no celular (v1.3.1)

- **⚠️ O teste real no celular segue pendente.** Tudo acima foi testado com mocks (jsdom), renderização e conferência dentro do APK; o comportamento no aparelho real ainda não foi confirmado.
- **Instalar por cima da v1.3.0** e conferir que os dados continuam lá e o rodapé marca "Versão 1.3.1 (v21)".
- **Ícone na tela inicial:** o carrinho azul-claro com a sacola parda, cenouras, maçã e pão, sobre fundo branco, sem corte nas bordas (se o ícone antigo persistir, pode ser cache do launcher — remover e readicionar o atalho costuma resolver).
- **Logo no cabeçalho:** abrir o app e conferir a mesma arte no topo, **sem quadrado branco** — principalmente no tema Padrão (escuro); trocar para Horta, Feira e Fresco em Ajustes e conferir nos quatro.
- **O resto continua igual:** pré-lista de 169 itens e ícones dos itens, repetir compra do mês passado, item marcado no final, vales, login Google, backup/Excel/compartilhar — se algo falhar, anotar a mensagem exata.

---
# Minha Despensa (novo) — Entrega v1.3.0 (ícones refeitos/novos + pré-lista expandida)

Data: 14/12/2026. Feedback de Marcio ao ver a v1.2.0: "a linguiça e a salsicha achei estranho o peito de frango também está estranho, a carne cupim ela podia ser marmorada pra lembrar realmente cupim a picanha pode ser um formato da picanha né que tem aquela capinha de gordura ah o óleo e o azeite parece um copo pingando uma gota de café, mas não parece óleo nem azeite. O mamão pode ser a fruta fechada você fez ela cortada ficou meio confusa. E você pode adicionar outras frutas. aumente essa lista. Como coentro, salsa, coisas que eu não coloquei você pode adicionar porque essa lista ela está faltando muitos itens. Então eu estou te dando a permissão para criar mais. Como sal, não lembro se eu botei mas açúcar, então pode aumentar a lista."

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v20.apk`
- **Tamanho:** 3.582.226 bytes (~3,4 MB) · **MD5:** `3dce001a6395826a688d7411d3da8220` (conferido igual no Drive)
- **Versão:** 1.3.0 · **versionCode:** 20 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v19), instala por cima da v1.2.0 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1p9NETxYo-05Eu3kLvRJTUnckNieSUgKp/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 49404670630 (workflow `build-apk.yml`, verde, incluindo a verificação dos plugins dentro do APK; artefato `minha-despensa-nova-v1.3.0`)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (v1.3.0)

1. **Ícones refeitos (4):** linguiça (elo grosso em U amarrado, com pontinhos de gordura — calabresa e toscana compartilham), salsicha (individual, reta e fina, sem pão), peito de frango (filé espesso com linha do tendão) e mamão **fechado/inteiro** (verde com manchas amarelas de maturação; ele revogou o cortado ao meio da v1.2.0).
2. **Ícones novos para itens que estavam com emoji (4):** cupim **marmorizado** (veios de gordura na carne), picanha em formato de peça com a **capinha de gordura** branca, óleo de soja em garrafa PET transparente com óleo dourado e azeite em garrafa de vidro verde com pictograma de azeitona — garrafas de verdade, diferenciadas (não é mais o 🫗 "copo pingando").
3. **Pré-lista expandida: 81 → 169 itens** (permissão expressa dele). 88 itens novos somados ao catálogo atual na atualização, sem duplicar (item igual já cadastrado por ele é mantido) e sem perder edições/exclusões dos 81 originais (flag `preListExpansionV130`, entra uma vez; depois exclusões no modo de edição são respeitadas; a flag vai no backup). Sal e açúcar já existiam e não duplicaram. Farmácia ganhou básicos sem receita (curativo adesivo, gaze). Novos por categoria:
   - **Feira (+23):** abacaxi, abóbora, abobrinha, berinjela, beterraba, brócolis, chuchu, coentro, couve-flor, gengibre, goiaba, inhame, kiwi, maçã, melancia, melão, morango, pepino, pera, quiabo, repolho, salsa, vagem.
   - **Açougue (+11):** acém, alcatra, contrafilé, costelinha suína, fígado, fraldinha, frango inteiro, lombo suíno, maminha, músculo, patinho.
   - **Frios (+9):** bacon, iogurte, manteiga, mortadela, mussarela, presunto, queijo coalho, queijo minas, salame.
   - **Mercado (+26):** atum em lata, biscoito, canela, chá, chocolate, coco ralado, colorau, cominho, farinha de rosca, fermento, gelatina, goiabada, leite, leite em pó, lentilha, mel, milho de pipoca, molho de tomate, orégano, pimenta-do-reino, polvilho, refrigerante, sardinha em lata, suco, tapioca (goma), vinagre.
   - **Farmácia (+2):** curativo adesivo, gaze.
   - **Limpeza da casa (+7):** desengordurante, flanela, inseticida, limpa-vidros, palha de aço, papel toalha, saco de lixo.
   - **Higiene pessoal (+10):** absorvente, algodão, condicionador, cotonete, desodorante, escova de dentes, fio dental, hidratante, lenço umedecido, protetor solar.
4. **Biblioteca de ícones: 36 → 102 arquivos SVG** (`www/icons/`, mesmo padrão visual). 103 dos 169 itens com desenho próprio (linguiças compartilham); 66 reaproveitam emoji que representa corretamente o item (frutas 🍍🍆🥦🥝🍎🍉🍈🍓🥒🍐, bacon 🥓, manteiga 🧈, biscoito 🍪, chocolate 🍫, mel 🍯, suco 🧃, curativo 🩹, escova de dentes 🪥 e cortes bovinos em peça 🥩/suínos 🍖, que compartilham o desenho da família). Ícone próprio onde o emoji era errado/confuso/inexistente: coentro ≠ salsa ≠ cheiro-verde, atum ≠ sardinha, leite ≠ leite em pó ≠ leite condensado ≠ creme de leite, mortadela ≠ salame ≠ presunto, queijos distintos, tapioca ≠ polvilho, temperos distintos, desengordurante ≠ desinfetante ≠ limpa-vidros, papel toalha ≠ papel higiênico etc. Item digitado também resolve para a biblioteca, com guardas (óleo de coco, leite de coco, doce de leite, algodão doce, frango genérico, pimenta fresca etc. seguem com emoji). Toast/compartilhar (texto puro) continuam com emoji, com correções (vinagre não é mais 🧴, absorvente não é mais 👶, fio dental não é mais 🪥).
5. **Versão:** 1.3.0 / versionCode 20 (`package.json`, `android/app/build.gradle`, rodapé "Versão 1.3.0 (v20)" e `APP_VERSION`).
6. **Ícone do app, logo do cabeçalho e Client ID NÃO mudaram.** Nomes/quantidades/unidades/categorias dos 81 originais intactos; funcionalidades e dados preservados.

## Testes (v1.3.0)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Etapa 7 (Drive): 77 · Plugins: 30 · Ícone: 84 · v1.0.9: 88 · v1.1.0: 86 · v1.1.1: 42 · v1.2.0: 39 · v1.3.0: 49 — total **1.188 checks "ok", 0 falhas**. (Asserções antigas de contagem/versão atualizadas para o catálogo de 169 e a v1.3.0/v20, preservando a intenção de cada teste.)
- **Novo `test/test-v130.js` (49 checks):** catálogo expandido (169; contagens por tipo/subgrupo; coentro/salsa/frutas presentes; sal/açúcar sem duplicar; 81 originais intactos); associação item → ícone nos 169 (103 biblioteca × 66 emoji); 102 arquivos SVG válidos/leves/sem órfãos e toda regra com arquivo; diferenciações críticas (linguiça × salsicha, cupim × picanha, óleo × azeite, coentro × salsa, atum × sardinha, leites, queijos, embutidos, farinhas, tapioca × polvilho, temperos, borrifadores, papel toalha × higiênico, frango inteiro × cortes, guardas); migração da expansão (soma sem duplicar item cadastrado à mão, preserva exclusão/edição anteriores, roda uma vez); backup (flag no backup, round-trip com exclusão respeitada, backup antigo ganha a expansão sem duplicar, mesclar backup antigo não duplica); interface (pop-up com 169 caixas e 103 `<img>`, sem 🌭/🫗); versão 1.3.0/v20 consistente.
- **Conferência visual dos 169 itens:** folha de contato renderizada (ícone grande e pequeno a 24px, fundos claro e escuro) e inspecionada item a item: `folha169-escuro-1.png`, `folha169-escuro-2.png`, `folha169-escuro-3.png`, `folha169-claro-1.png`, `folha169-claro-2.png`, `folha169-claro-3.png` na raiz do projeto. Refeitos legíveis e distinguíveis (linguiça em U × salsicha reta fina, peito de frango, mamão fechado), cupim marmorizado × picanha com capa, óleo × azeite em garrafa; nenhum ícone trocado, todos identificáveis em tamanho pequeno nos dois fundos.
- **Verificação dentro do APK v20:** `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 20, versionName 1.3.0, label "Minha Despensa"; `apksigner verify` OK, mesma chave da v19; `assets/capacitor.plugins.json` com os 5 plugins; **102 arquivos em `assets/public/icons/`**; `assets/public/index.html` byte-idêntico ao `www/index.html` (md5 `835bbbbe0bd5b11fcfb52fd831b26381`), contendo `APP_VERSION='1.3.0'`; Client ID do projeto próprio presente uma vez, o do Minhas Finanças ausente; comparando a listagem completa v19 × v20, só diferem os 66 ícones novos, os 4 ícones refeitos, o `index.html` e o `AndroidManifest.xml` (versão) — ícone do launcher e logo do cabeçalho inalterados.
- **Commit:** `12bc400` (release v1.3.0).

## O que Marcio deve testar no celular (v1.3.0)

- **⚠️ O teste real no celular segue pendente.** Tudo acima foi testado com mocks (jsdom), renderização e conferência dentro do APK; o comportamento no aparelho real ainda não foi confirmado.
- **Instalar por cima da v1.2.0** e conferir que os dados continuam lá e o rodapé marca "Versão 1.3.0 (v20)".
- **Ícones refeitos/novos:** abrir a 📋 Pré-lista e conferir linguiça × salsicha, peito de frango, mamão fechado, cupim marmorizado, picanha com capinha, óleo e azeite em garrafa.
- **Pré-lista maior:** conferir os itens novos (coentro, salsa, mais frutas, farmácia com curativo e gaze etc.) — o catálogo foi de 81 para 169 itens, sem apagar nada do que ele já tinha; montar a lista do mês marcando itens novos e antigos.
- **O resto continua igual:** repetir compra do mês passado, item marcado no final, vales, pré-lista sem apagar no desmarcar, ícone/logo, login Google, backup/Excel/compartilhar — se algo falhar, anotar a mensagem exata.

---
# Minha Despensa (novo) — Entrega v1.2.0 (biblioteca própria de ícones)

Data: 14/12/2026. Comando definitivo de Marcio (análise cruzada com o ChatGPT sobre o PDF de auditoria dos ícones): revisão visual completa dos 81 itens da pré-lista, corrigindo ícones e criando ícones personalizados para os produtos sem representação adequada em emoji — coleção própria do Minha Despensa, sem depender dos emojis nativos do Android. Correção expressa dele: "Lembrando que Mandarina é uma tangerina... faça a correção pra tangerina, isso foi um erro". Tarefa exclusivamente visual: nomes, quantidades, unidades, categorias, funcionalidades, dados e estrutura da pré-lista intactos.

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v19.apk`
- **Tamanho:** 3.530.602 bytes (~3,4 MB) · **MD5:** `66bc65d054913643d136c90468007ddc`
- **Versão:** 1.2.0 · **versionCode:** 19 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v18; SHA-1 `75db7d4c2f90e846cf04b51ece03070367a6dc6a`), instala por cima da v1.1.1 sem perder dados.
- **Drive:** ⚠️ upload pendente — em 14/12/2026 a API do Drive rejeitou a credencial conectada (401 em qualquer chamada, apesar do status "connected"); subir `minha-despensa-nova-release-v19.apk` para a pasta "Minha Despensa" (ID `1Mk2qqOAicT5vXT_ouxcWlD4ytrw8Ioy1`) depois que Marcio reconectar o Google Drive.
- **Build:** GitHub Actions, run 49400851188 (workflow `build-apk.yml`, verde, incluindo a verificação dos plugins dentro do APK; nome do artefato ainda `minha-despensa-nova-v1.1.1`, cosmético)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (v1.2.0)

1. **Biblioteca própria de ícones (`www/icons/`, 36 arquivos SVG vetoriais, fundo transparente, viewBox 64×64, ~59 KB no total).** Padrão visual único (ilustrado amigável, "emoji 3D suave": gradiente vertical, brilho alto-esquerda, contorno sutil da mesma cor, sombra de chão, cores naturais, sem texto/marcas) documentado em `icon-library-spec.md`. Associação produto → ícone por regras de palavra-chave (`ICON_LIBRARY_RULES`/`iconLibraryFile`); `itemIconHtml()` devolve o `<img>` da biblioteca na interface (pré-lista, lista do mês, estoque, preços, receitas, histórico) e o emoji reaproveitado quando não há desenho próprio. Contextos de texto puro (toast, mensagem compartilhada) continuam com emoji. Item digitado pelo usuário também resolve para a biblioteca (ex.: "tangerina", "pasta de dente", "espaguete", "macaxeira"), com guardas para não herdar desenho errado (álcool em gel, goma de tapioca, flocão de arroz, coxinha, peito de peru, queijo, manteiga, óleo de soja, macarrão genérico etc. seguem com emoji). Para adicionar/trocar um ícone: colocar o SVG na pasta e ajustar a regra — a interface não muda.
2. **37 itens da pré-lista ganharam desenho próprio** (36 arquivos; linguiça calabresa e toscana compartilham `linguica.svg`): Feira — aipim (raiz de mandioca com corte branco), mandarina (**tangerina**, achatada com duas folhas, diferente da laranja 🍊), mamão (cortado ao meio, sementes). Açougue — asinha, coxa e sobrecoxa, peito de frango (filé), linguiça (grossa, curva, amarrada), salsicha (individual, reta, fina). Frios — margarina (pote tampa amarela), queijo ralado (raspas), requeijão (pote de vidro tampa azul). Mercado — achocolatado, açúcar (açucareiro), água com gás (bolhas), carvão (torrões), creme de leite (caixinha), farinha de mandioca (tigela bege grossa), farinha de trigo (saco branco com espiga), flocão de milho (flocos crus), ketchup, leite condensado (lata), macarrão para lasanha (folhas onduladas), macarrão para sopa (argolinhas), macarrão tradicional (maço de espaguete), maionese (pote com ovo), mostarda (garrafa amarela com sementes), proteína de soja (pedaços texturizados, não feijão), whey protein (pote escuro com haltere). Limpeza da casa — álcool (chama), amaciante (rosa com flor), água sanitária (galão com camiseta), desinfetante (borrifador roxo com escudo), detergente (amarelo com bolhas), pano de chão (dobrado com listras), sabão em pó (caixa azul). Higiene pessoal — creme dental (tubo).
3. **44 itens reaproveitam o emoji atual, inalterados** (já estavam corretamente representados): alface, alho, banana, batata-doce, batata inglesa, cenoura, cebola, cheiro-verde, couve, laranja, limão, manga, morango congelado, pimentão, tomate, uva; bisteca suína, camarão, costela bovina, cupim, peixe, pernil suíno, picanha, ponta de agulha; queijo; azeite, azeitona, arroz, aveia, café, ervilha, extrato de tomate, feijão, milho verde, óleo de soja, ovos, pão, sal; esponja, sabão em barra, vassoura; papel higiênico, sabonete, shampoo. Ícones de categoria (🥬🥩🧀🛒🧴💊) inalterados.
4. **Versão:** 1.2.0 / versionCode 19 (`package.json`, `android/app/build.gradle`, rodapé "Versão 1.2.0 (v19)" e `APP_VERSION`).
5. **Ícone do app, logo do cabeçalho e Client ID NÃO mudaram** (carrinho com sacolas pardas; Client ID do projeto próprio "Minha Despensa", único no APK).

## Testes (v1.2.0)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Etapa 7 (Drive): 77 · Plugins: 30 · Ícone: 84 · v1.0.9: 88 · v1.1.0: 86 · v1.1.1: 42 · v1.2.0: 39 — total **1.139 checks "ok", 0 falhas**. (Asserções antigas de versão atualizadas para 1.2.0/v19; a asserção da v1.1.1 sobre o pop-up passou a esperar `icons/aipim.svg`.)
- **Novo `test/test-v120.js` (39 checks):** associação dos 81 itens (37 biblioteca × 44 emoji reaproveitado, item a item); 36 arquivos SVG existem, válidos (viewBox padrão, xmlns, sem referência externa/script, leves), sem órfãos e toda regra com arquivo; diferenciações críticas (tangerina ≠ laranja, calabresa = toscana, salsicha ≠ linguiça, aipim ≠ batata-doce, farinhas distintas, 3 macarrões distintos, 5 líquidos de limpeza distintos, ketchup ≠ maionese ≠ mostarda, cortes de frango distintos, margarina ≠ requeijão ≠ queijo, pano ≠ vassoura, sabão em pó ≠ barra/sabonete, creme dental ≠ escova, proteína de soja ≠ feijão, flocão ≠ arroz); guardas e item digitado; interface (pop-up com 37 `<img>` da biblioteca + emojis reaproveitados, lista do mês com SVG e emoji, texto puro continua emoji); dados/seed intactos (81 itens, nomes/quantidades/unidades/categorias); versão 1.2.0/v19 consistente.
- **Conferência visual dos 81 itens:** folha de contato renderizada (ícone grande e pequeno/tamanho real, fundos claro e escuro) e inspecionada item a item: `folha81-claro-1.png`, `folha81-claro-2.png`, `folha81-escuro-1.png`, `folha81-escuro-2.png` na raiz do projeto. Todos identificáveis em tamanho pequeno nos dois fundos; compartilhado (linguiças) adequado; nenhum ícone trocado.
- **Verificação dentro do APK v19:** `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 19, versionName 1.2.0, label "Minha Despensa"; `apksigner verify` OK, mesma chave da v18; `assets/capacitor.plugins.json` com os 5 plugins; **36 arquivos em `assets/public/icons/`**; `assets/public/index.html` byte-idêntico ao `www/index.html` (md5 `068744b65c42fe6d7e953d7600693b7e`), contendo `APP_VERSION='1.2.0'`; Client ID do projeto próprio presente uma vez, o do Minhas Finanças ausente; logo do cabeçalho idêntico ao da v18 e, comparando a listagem completa v18 × v19, só diferem os 36 ícones novos e o `index.html`.
- **Commit:** `55b85cd` (release v1.2.0).

## O que Marcio deve testar no celular (v1.2.0)

- **⚠️ O teste real no celular segue pendente.** Tudo acima foi testado com mocks (jsdom), renderização e conferência dentro do APK; o comportamento no aparelho real ainda não foi confirmado.
- **Instalar por cima da v1.1.1** e conferir que os dados continuam lá e o rodapé marca "Versão 1.2.0 (v19)".
- **Ícones novos:** abrir a 📋 Pré-lista e conferir os desenhos próprios — aipim, tangerina (mandarina), mamão cortado, cortes de frango, linguiça × salsicha, margarina × requeijão, os 3 macarrões, ketchup × maionese × mostarda, os 5 produtos de limpeza diferenciados, pano de chão, sabão em pó e tubo de creme dental. Os demais itens continuam com o emoji de sempre.
- **Lista do mês e estoque:** adicionar itens da pré-lista e conferir que o desenho próprio acompanha na lista; item digitado à mão (ex.: "tangerina", "pasta de dente") também ganha o desenho da biblioteca.
- **O resto continua igual:** repetir compra do mês passado, item marcado no final, vales, pré-lista sem apagar no desmarcar, ícone/logo, login Google, backup/Excel/compartilhar — se algo falhar, anotar a mensagem exata.

---
# Minha Despensa (novo) — Entrega v1.1.1 (ícones dos itens corrigidos + pré-lista sem apagar no ✕)

Data: 14/12/2026. Duas correções pedidas por Marcio ao testar a v1.1.0: (1) ícones errados — "tem ícone que é mostarda maionese, aí tá lá um ícone de saleiro, aí aipim você botou o ícone de batata doce então verifica os ícones aí que os desenhos tem coisas que não estão nada a ver tipo salsicha, salsicha você desenhou um cachorro quente calabresa você botou o ícone de cachorro quente também"; (2) o ✕ da pré-lista apagava o item do catálogo para sempre — "quando a gente clica fechar pra tirar o item, quando a gente abre de novo esse item não aparece... é pra ele aparecer novamente... quando a gente for montar uma nova lista aquele item tem que estar novamente disponível porque talvez naquela compra a gente não vai comprar aquele item, mas futuramente pode ser que a gente compre novamente". Nenhuma funcionalidade mudou além dessas duas correções.

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v18.apk`
- **Tamanho:** 3.502.975 bytes (~3,3 MB) · **MD5:** `9df6e76c846ccd061b57a39252fc2fba` (conferido igual no Drive)
- **Versão:** 1.1.1 · **versionCode:** 18 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v17; SHA-1 `75db7d4c2f90e846cf04b51ece03070367a6dc6a` = o do cliente Android do Despensa), instala por cima da v1.1.0 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1bX5yd9gXjtKxVLTJCGr9gr_3SBt8FNM9/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 49388113081 (workflow `build-apk.yml`, verde, incluindo a verificação dos plugins dentro do APK)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (v1.1.1)

1. **Ícones dos itens — auditoria completa dos 81 do catálogo + mapa de palavras-chave** (`ICON_RULES`/`itemIcon`, um mapa só: vale para pré-lista, lista do mês, estoque, preços, compartilhar e toasts). Regra: o desenho tem que ser do próprio item — nunca o de outro item específico nem de prato pronto no lugar do ingrediente; sem emoji específico, genérico da família. Corrigidos no catálogo: Aipim 🍠→🫚 (raiz; 🍠 é só da batata-doce), Cheiro-verde 🛒→🌿, Mandarina 🛒→🍊, Camarão 🐟→🦐, Linguiça calabresa 🌭→🍖, Linguiça toscana 🌭→🍖, Ponta de agulha 🛒→🥩, Salsicha 🌭→🍖, Achocolatado 🥛→🍫, Extrato de tomate 🍅→🥫 (lata; 🍅 é o tomate fresco), Farinha de mandioca 🍠→🌾, Flocão de milho 🌽→🍚 (🌽 é o milho verde), Ketchup 🧂→🍅, Maionese 🧂→🫙 (pote), Mostarda 🧂→🫙, Proteína de soja 🛒→🫘, Whey protein 🛒→🫙. 🧂 (saleiro) ficou só para o sal e 🌭 saiu do mapa. No mapa (item digitado também sai certo): mandioca/macaxeira/beterraba/inhame/cará/mandioquinha/gengibre 🫚, presunto/mortadela/salame 🍖, bacon 🥓, tempero/caldos 🧂→🫙, fermento 🍮→🫙 (gelatina continua 🍮), bolo 🎂→🍰, bisteca 🍖, lagosta 🦞, polvo 🐙, lula 🦑, caranguejo/siri 🦀, soja 🫘 (óleo de soja continua 🫗), creatina/suplemento 🫙; guardas novos para farinha (🌾), flocão/cuscuz (🍚) e extrato/molho de tomate (🥫) não serem capturados por mandioca/milho/tomate. Os demais 64 itens do catálogo já estavam certos e não mudaram; ícones de categoria (🥬🥩🧀🛒🧴💊) inalterados.
2. **Pré-lista: tirar o item é só desmarcar.** O ✕ saiu das linhas do pop-up — no modo de seleção não há botão que apague do catálogo. O que ficar desmarcado continua na pré-lista e aparece de novo ao montar a próxima lista (o texto do pop-up explica isso). Apagar para sempre continua possível, mas só no modo **✏️ Editar pré-lista**, com lixeira 🗑 por item e confirmação explicando que some das próximas listas (e que, se for só desta compra, é cancelar e deixar desmarcado). Reabrir o pop-up sempre volta ao modo de seleção.
3. **Reparo único na atualização:** itens originais dos 81 que o ✕ da v1.1.0 apagou sem querer voltam automaticamente, na posição original, sem duplicar os que existem e preservando itens cadastrados e quantidades editadas por ele (flag `preListRepairV111`, que também vai no backup). Depois do reparo, exclusões explícitas no modo de edição são respeitadas — inclusive ao importar backup novo em outro aparelho; backup antigo sem a flag passa pelo reparo na importação. A decisão anterior "esvaziar o catálogo não ressemeia" foi revogada só para este reparo: catálogo esvaziado pelo ✕ na v1.1.0 volta aos 81 uma vez.
4. **Versão:** 1.1.1 / versionCode 18 (`package.json`, `android/app/build.gradle`, rodapé "Versão 1.1.1 (v18)" e `APP_VERSION`). O nome do artefato do workflow passou para `minha-despensa-nova-v1.1.1`.
5. **Ícone, logo do cabeçalho e Client ID NÃO mudaram:** continua o carrinho com sacolas pardas de papel sobre fundo branco, o logo do cabeçalho igual ao ícone e o Client ID do projeto próprio "Minha Despensa" (`390543938673-ob8lsehd...`), único no APK e igual ao da v17.

## Testes (v1.1.1)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Etapa 7 (Drive): 77 · Plugins: 30 · Ícone: 84 · v1.0.9: 88 · v1.1.0: 86 · v1.1.1: 42 — total **1.100 checks "ok", 0 falhas**. (Asserções antigas de versão atualizadas para 1.1.1/v18; expectativas de ícone da Etapa 2 atualizadas para os desenhos corrigidos; o teste da v1.1.0 "remover pelo pop-up" virou o fluxo novo com confirmação.)
- **Novo `test/test-v111.js` (42 checks):** casos citados (aipim ≠ batata-doce, mostarda/maionese ≠ 🧂, salsicha/linguiças ≠ 🌭, sal continua 🧂, batata-doce continua 🍠); tabela esperada dos 81 itens do catálogo (nenhum com 🛒 genérico) e pop-up sem 🌭; mapa de itens digitados (mandioca, presunto, bacon, tempero, caldo, extrato ≠ tomate, flocão ≠ milho, óleo de soja não quebrou etc.); ícones de categoria inalterados; pré-lista sem ✕/lixeira no modo seleção, 81 caixas, tirar (desmarcar) + fechar + reabrir mantém item selecionável, montar lista e reabrir com todos disponíveis; modo de edição com lixeira, cancelar mantém, confirmar apaga, reabrir volta à seleção; reparo único (itens apagados voltam sem duplicar, item/edição do usuário preservados, posição original, flag marcada, exclusão explícita posterior respeitada, catálogo vazio da v1.1.0 restaurado); backup com flag (round-trip respeita exclusão; backup antigo sem flag passa pelo reparo).
- **Verificação dentro do APK v18 (obrigatória, feita antes de entregar):** `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 18, versionName 1.1.1, label "Minha Despensa"; `apksigner verify` OK, mesma chave da v17 (SHA-256 `1a6e1a9d...aabe04`, SHA-1 `75db7d4c...dc6a`); `assets/capacitor.plugins.json` com os 5 plugins (@capacitor/filesystem, @capacitor/local-notifications, @capacitor/share, @capgo/capacitor-native-biometric, @capgo/capacitor-social-login); `assets/public/index.html` dentro do APK **byte-idêntico** ao `www/index.html` (md5 `4c20bd537dc673161f307fa220d32456`), contendo `APP_VERSION='1.1.1'`, o reparo da pré-lista e os ícones corrigidos (🧂 só na regra do sal, 🌭 só no comentário); Client ID do projeto próprio presente uma vez e o do Minhas Finanças ausente; ícone do launcher e logo do cabeçalho inalterados — comparando todos os 995 arquivos do APK v17 × v18, só `AndroidManifest.xml` (versão) e `assets/public/index.html` (o app) diferem.
- **Commit:** `6bea867` (release v1.1.1).

## O que Marcio deve testar no celular (v1.1.1)

- **⚠️ O teste real no celular segue pendente.** Tudo acima foi testado com mocks (jsdom) e conferido dentro do APK; o comportamento no aparelho real ainda não foi confirmado.
- **Instalar por cima da v1.1.0** e conferir que os dados continuam lá e o rodapé marca "Versão 1.1.1 (v18)".
- **Itens que ele tirou voltaram:** abrir a 📋 Pré-lista e conferir que os itens que tinham sumido pelo ✕ estão de volta no catálogo.
- **Ícones corrigidos:** na pré-lista, conferir aipim (raiz, diferente da batata-doce), mostarda e maionese (pote, sem saleiro — saleiro só no sal), salsicha e linguiças (carne, sem cachorro-quente), camarão, cheiro-verde, mandarina, ponta de agulha, extrato de tomate, farinha de mandioca, flocão, ketchup, proteína de soja e whey.
- **Tirar sem apagar:** desmarcar um item na pré-lista, fechar, abrir de novo e conferir que ele continua lá, disponível para escolher. Montar a lista do mês, salvar e abrir a pré-lista outra vez: todos os itens têm que estar disponíveis de novo (os que já entraram aparecem como "já na lista").
- **Apagar para sempre (se quiser):** botão "✏️ Editar pré-lista" → lixeira 🗑 → confirmação. Cancelar mantém o item.
- **O resto continua igual:** repetir compra do mês passado, item marcado indo para o final, vales no fechamento, ícone/logo, login Google, backup/Excel/compartilhar — se algo falhar, anotar a mensagem exata.

---

# Minha Despensa (novo) — Entrega v1.1.0 (categoria Limpeza com divisão + pré-lista)

Data: 14/12/2026. As duas novidades pedidas por Marcio: (1) nova categoria Limpeza, com divisão interna — "dentro dessa categoria quando abrir lá vai ter limpeza, higiene pessoal pra dividir"; (2) pré-lista: botão na Lista que abre um pop-up com o catálogo para escolher os itens, "não ter que ficar preenchendo coisa por coisa escrevendo", já carregada com a lista que ele mandou. Todas as funções existentes foram mantidas (repetir mês passado, item marcado no final, vales etc.).

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v17.apk`
- **Tamanho:** 3.501.315 bytes (~3,3 MB) · **MD5:** `8dd1d221fa124f74faec0e7fedf8d003` (conferido igual no Drive)
- **Versão:** 1.1.0 · **versionCode:** 17 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v16; SHA-1 `75db7d4c2f90e846cf04b51ece03070367a6dc6a` = o do cliente Android do Despensa), instala por cima da v1.0.9 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1Bjehs-P-F8rp7YOkhin62Im7NmWEWou0/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 49378416711 (workflow `build-apk.yml`, verde, incluindo a verificação dos plugins dentro do APK)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (v1.1.0)

1. **Categoria Limpeza (🧴) separada, como Feira/Farmácia/Açougue/Frios:** novo tipo `limpeza` em todos os lugares onde os outros tipos aparecem — sub-abas da Lista (agora 6), formulário e cadastro rápido por aba, fechamento de compra, resumo do mês e orçamento no Início (card "Mercado · Feira · Farmácia · Açougue · Frios · Limpeza"), relatório "Por tipo de compra" em Preços, sub-abas do "Mercado mais barato", busca de compras antigas, últimas conferências, compartilhar lista por tipo, repetir compra do mês passado, histórico de preços e Excel (coluna Tipo).
2. **Divisão interna da Limpeza:** dentro da aba Limpeza, os itens ficam agrupados sob os dois títulos **🧴 Limpeza da casa** e **🪥 Higiene pessoal** (nas duas seções, Lista do mês e O resto deste mês; item marcado continua indo para o fim do seu grupo). No cadastro de item de limpeza há o campo "Subdivisão da Limpeza" e cada linha da lista tem um seletor para trocar o item de grupo. Cadastro rápido/voz/repetir mês inferem a subdivisão do catálogo/produto/compra anterior. O gasto continua sendo **um tipo só (Limpeza)** no fechamento, orçamento e relatórios — a divisão é só para organizar os itens. O texto compartilhado da Limpeza também sai agrupado nos dois títulos.
3. **Pré-lista (catálogo com pop-up):** botão **📋 Pré-lista** na tela Lista abre um pop-up com o catálogo agrupado por tipo (Feira, Açougue, Frios, Mercado, Limpeza com os dois subgrupos e Farmácia), caixas de seleção (com "Marcar todos" por grupo) e o botão "Adicionar N itens à lista do mês" — cada item escolhido entra na lista do mês, na aba do seu tipo, com a quantidade/unidade do catálogo. Item que já está na lista aparece como **"já na lista"**, com a caixa desabilitada, e não duplica.
4. **Catálogo já carregado com a lista do Marcio (81 itens):** Feira 19, Açougue 13, Frios 5, Mercado 30, Limpeza da casa 10, Higiene pessoal 4 (Farmácia vazia, pronta para cadastrar). Quantidades/unidades como ele mandou (ex.: 30 un de ovos, 1 maço de alface, 1 lata de ervilha, 1 pote de whey protein). Unidades novas no app: **maço, pct, lata, pote** (também aceitas no cadastro rápido).
5. **Catálogo editável no próprio pop-up:** ajustar quantidade/unidade (e a subdivisão, na Limpeza) de qualquer item — o ajuste vale para a lista e fica guardado na pré-lista —, remover item (✕) e cadastrar item novo (nome, quantidade, unidade, tipo e subdivisão), que já vem marcado para adicionar. Ninguém fica preso à lista inicial; apagar tudo deixa a pré-lista vazia (não volta à padrão sozinha).
6. **Migração e backup:** quem atualizar da v1.0.9 recebe a pré-lista carregada sem perder nada (dados antigos ganham o catálogo semeado; instalação nova também). A pré-lista faz parte dos dados e do backup (a prévia de importação mostra a contagem "Pré-lista"). Restaurar backup antigo (sem o campo da pré-lista) **não apaga nem volta à padrão** a pré-lista atual do aparelho — vale para restauração total e para mesclagem. Backup novo faz round-trip incluindo a pré-lista editada e o tipo Limpeza com subdivisões; mesclar backup novo une a pré-lista sem duplicar.
7. **Versão:** 1.1.0 / versionCode 17 (`package.json`, `android/app/build.gradle`, rodapé "Versão 1.1.0 (v17)" e `APP_VERSION`). O nome do artefato do workflow passou para `minha-despensa-nova-v1.1.0`.
8. **Ícone, logo do cabeçalho e Client ID NÃO mudaram:** continua o carrinho com sacolas pardas de papel sobre fundo branco, o logo do cabeçalho igual ao ícone e o Client ID do projeto próprio "Minha Despensa" (`390543938673-ob8lsehd...`), único no APK e igual ao da v16.

## Testes (v1.1.0)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Etapa 7 (Drive): 77 · Plugins: 30 · Ícone: 84 · v1.0.9: 88 · v1.1.0: 85 — total **1.057 checks "ok", 0 falhas**. (As asserções antigas de versão/tipos foram atualizadas para 1.1.0/v17 e para os 6 tipos; a prévia de backup agora soma a pré-lista no total.)
- **Novo `test/test-v110.js` (85 checks):** Limpeza em sub-abas/isolamento/formulário (campo de subdivisão), cadastro pelo formulário e rápido (subdivisão inferida do catálogo, unidades novas), compartilhar agrupado, agrupamento na tela sob os dois títulos (mês + resto, inclusive aba vazia), marcado no fim do grupo, edição de subdivisão pela linha, fechamento como um gasto só guardando subdivisões, estoque, resumo/orçamento, Início, relatório por tipo, mais barato, busca, últimas conferências, histórico, Excel e repetir mês passado preservando tipo/subdivisão; pré-lista com 81 itens e contagem por tipo/subgrupo, quantidades/unidades da lista dele, catálogo semeado não contando como dados (onboarding/restauração intactos); pop-up abrindo pelo botão, grupos, 81 caixas, escolher itens de tipos diferentes e adicionar na lista do mês nas abas certas com quantidade/unidade/subdivisão, "já na lista" sinalizado/desabilitado e sem duplicar, marcar todos e quantidade ajustada no pop-up; catálogo editável (adicionar, não duplicar, Farmácia, Limpeza/Higiene, ajustar quantidade/unidade, remover, formulário do pop-up, esvaziar sem ressemear ao reabrir); migração de dados da v1.0.9 sem perder nada e com a pré-lista semeada; backup antigo sem pré-lista não apagando a atual (mesclado e restauração total); round-trip do backup novo com pré-lista editada + Limpeza; mesclagem de backup novo unindo a pré-lista sem duplicar.
- **Verificação dentro do APK v17 (obrigatória, feita antes de entregar):** `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 17, versionName 1.1.0, label "Minha Despensa"; `apksigner verify` OK, mesma chave da v16 (SHA-256 `1a6e1a9d...aabe04`, SHA-1 `75db7d4c...dc6a`); `assets/capacitor.plugins.json` com os 5 plugins (@capacitor/filesystem, @capacitor/local-notifications, @capacitor/share, @capgo/capacitor-native-biometric, @capgo/capacitor-social-login); `assets/public/index.html` dentro do APK **byte-idêntico** ao `www/index.html` (311.361 bytes), contendo o tipo Limpeza, o catálogo da pré-lista e o rodapé 1.1.0 (v17); Client ID do projeto próprio presente e igual ao da v16 (único no APK); ícone do launcher e logo do cabeçalho inalterados — comparando todos os arquivos do APK v16 × v17, só `AndroidManifest.xml` (versão) e `assets/public/index.html` (o app) diferem; `assets/public/img/app-icon.png` e os recursos do ícone são idênticos.
- **Commit:** `54478d0` (release v1.1.0).

## O que Marcio deve testar no celular (v1.1.0)

- **⚠️ O teste real no celular segue pendente.** Tudo acima foi testado com mocks (jsdom) e conferido dentro do APK; o comportamento no aparelho real ainda não foi confirmado.
- **Instalar por cima da v1.0.9** e conferir que os dados continuam lá (listas, compras, estoque) e o rodapé marca "Versão 1.1.0 (v17)".
- **Aba Limpeza:** na Lista agora são 6 abas — abrir a **🧴 Limpeza** e ver os dois grupos, **Limpeza da casa** e **Higiene pessoal**. Cadastrar um item de cada grupo pelo formulário (campo "Subdivisão da Limpeza"), marcar, fechar a compra da aba e conferir no Início o valor de Limpeza no card dos tipos.
- **Pré-lista:** tocar no botão **📋 Pré-lista** na tela Lista — o pop-up abre com a sua lista já carregada, agrupada por tipo. Marcar itens de tipos diferentes (ex.: banana da Feira, picanha do Açougue, arroz do Mercado, detergente e sabonete da Limpeza) e tocar em "Adicionar … à lista do mês": cada um tem que cair na aba do seu tipo, com a quantidade da pré-lista. Abrir a pré-lista de novo: quem já entrou aparece como "já na lista". Testar também ajustar uma quantidade no pop-up, remover um item do catálogo e cadastrar um item novo.
- **O resto continua igual:** repetir compra do mês passado (agora trazendo Limpeza também), item marcado indo para o final, vales no fechamento, ícone/logo, login Google, backup/Excel/compartilhar — se algo falhar, anotar a mensagem exata.

---

# Minha Despensa (novo) — Entrega v1.0.9 (marcado vai para o final + Açougue/Frios + vales)

Data: 14/12/2026. As três mudanças pedidas por Marcio: (1) "item já marcado na lista ir para o final"; (2) "separa açougue e frios, do mesmo jeito que foi feito com feira e farmácia"; (3) "nas opções forma de pagamento incluir vale alimentação e vale refeição".

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v16.apk`
- **Tamanho:** 3.495.935 bytes (~3,3 MB) · **MD5:** `c0e47cddd08949264df3135db6506afd`
- **Versão:** 1.0.9 · **versionCode:** 16 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v15; SHA-1 `75:DB:7D:4C:2F:90:E8:46:CF:04:B5:1E:CE:03:07:03:67:A6:DC:6A` = o do cliente Android do Despensa), instala por cima da v1.0.8 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1MrW3T00S_9cpOm7ASqKu1moVNKj_n4hI/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 49366568865 (workflow `build-apk.yml`, verde, incluindo a verificação dos plugins dentro do APK)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (v1.0.9)

1. **Item marcado vai para o final da lista:** dentro de cada seção (Lista do mês / O resto deste mês) de cada aba, os itens não marcados vêm primeiro e os marcados (pego) depois, na ordem em que foram marcados — o recém-marcado é sempre o último. Desmarcar devolve o item à posição original entre os não marcados (a ordem de cadastro guardada nunca muda, só a exibição). O carimbo de marcação (`checkedAt`) fica salvo no aparelho e no backup, então a ordem sobrevive a fechar/abrir o app. "Não tinha" continua com os não marcados (ainda precisa de atenção), e "Ordenar por corredor" continua valendo para os não marcados, com os marcados sempre depois. Item antigo já marcado, sem carimbo, abre no fim mantendo a ordem de cadastro entre os marcados. Fechar a compra desmarca tudo e a lista volta à ordem de cadastro.
2. **Açougue e Frios separados, como Feira e Farmácia:** novos tipos `acougue` (🥩 Açougue) e `frios` (🧀 Frios) ao lado de Mercado/Feira/Farmácia em todos os lugares onde Feira/Farmácia aparecem — sub-abas da Lista (agora 5), formulário e cadastro rápido por aba, fechamento de compra, resumo do mês e orçamento no Início (card "Mercado · Feira · Farmácia · Açougue · Frios"), relatório "Por tipo de compra" em Preços, sub-abas do "Mercado mais barato", busca de compras antigas, últimas conferências, compartilhar lista por tipo, repetir compra do mês passado (preserva o tipo), histórico de preços e Excel (coluna Tipo). Backups antigos importam sem erro (tipos novos são aditivos; resumo mostra açougue/frios zerados).
3. **Vale alimentação e vale refeição nas formas de pagamento:** novas formas `vale-alimentacao` ("Vale alimentação") e `vale-refeicao` ("Vale refeição") ao lado de Pix/Dinheiro/Cartão em todos os lugares onde elas aparecem — fechamento de compra (inclusive pagamento dividido, cada linha com as 5 opções), forma de pagamento padrão em Ajustes, mensagem de erro sem pagamento e Excel (coluna Forma de pagamento, com rótulo e valor). Backups antigos importam sem erro e a forma padrão antiga continua valendo.
4. **Versão:** 1.0.9 / versionCode 16 (`package.json`, `android/app/build.gradle`, rodapé "Versão 1.0.9 (v16)" e `APP_VERSION`). O nome do artefato do workflow passou para `minha-despensa-nova-v1.0.9`.
5. **Ícone, logo do cabeçalho e Client ID NÃO mudaram:** continua a opção 9 (carrinho azul-marinho com sacolas pardas sobre fundo branco), o `<img src="img/app-icon.png">` no cabeçalho e o Client ID do projeto próprio "Minha Despensa" (`390543938673-ob8lsehd...`); o antigo do Minhas Finanças continua com 0 ocorrências.

## Testes (v1.0.9)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Etapa 7 (Drive): 77 · Plugins: 30 · Ícone: 84 · v1.0.9: 88 — total **972 checks "ok", 0 falhas**.
- **Novo `test/test-v109.js` (88 checks):** marcar manda para o final (ordem de marcação, recém-marcado por último), desmarcar volta à posição original, ordem guardada não muda, marcado não pula de seção (mês/resto, conferido também no DOM), carimbo salvo e ordem estável ao reabrir, "Não tinha" com os não marcados, corredor + marcados por último, marcar/desmarcar via `updateListItem`, item antigo marcado sem carimbo, fechamento limpa o carimbo e restaura a ordem, texto compartilhado com marcado no fim; açougue/frios em sub-abas, isolamento por aba, cadastro rápido, compartilhar, fechamento, estoque, resumo/orçamento, Início, relatório por tipo, mais barato, busca, últimas conferências, Excel e repetir mês passado; vales nas opções, forma padrão salva e estável ao reabrir, dividido com os dois vales + Pix, só vale refeição, erro citando os vales, Excel com rótulos/valores e modal de fechamento com as opções em cada linha do dividido; backup antigo (só mercado/feira/farmácia, pix/dinheiro/cartão, marcado sem carimbo) importa sem erro (restauração total e mesclado), e backup novo faz round-trip preservando açougue/vale/marcado no fim.
- **Verificação dentro do APK v16 (obrigatória, feita antes de entregar):** `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 16, versionName 1.0.9, label "Minha Despensa"; `apksigner verify` OK (esquema v2, 1 assinante, CN=Marcio Campos, mesmo SHA-256 da v15; SHA-1 75:DB:7D:4C... = o do cliente Android do Despensa); `assets/capacitor.plugins.json` presente com os 5 plugins (Filesystem, LocalNotifications, Share, NativeBiometric, SocialLogin) e `assets/capacitor.config.json` presente; `assets/public/index.html` dentro do APK byte-idêntico ao `www/index.html` (md5 `fb89a078722f6f66734cd07f153ffdb2`), contendo açougue/frios, os dois vales, `checkedAt` e o rodapé 1.0.9 (v16); Client ID do projeto próprio presente (1 ocorrência), antigo do MF e duplicado com 0; `assets/public/img/app-icon.png` presente (19.178 bytes, md5 `4bc0e34a0662ecb166f7631c951356c6`, igual ao `www/img/app-icon.png`); ícone do launcher inalterado — `ic_launcher` e `ic_launcher_round` xxxhdpi (192 px) e foreground xxxhdpi (432 px) extraídos do APK são pixel-idênticos aos do projeto (diferença máxima 0), e o logo do cabeçalho dentro do APK é pixel-idêntico ao launcher dentro do APK (diferença máxima 0). O `npx cap sync android` local não apagou ícones nem o `www/img/app-icon.png` (conferido depois do sync).
- **Commit:** `e0de5b6` (release v1.0.9).

## O que Marcio deve testar no celular (v1.0.9)

- **⚠️ O teste real no celular segue pendente.** Tudo acima foi testado com mocks (jsdom) e conferido dentro do APK; o comportamento no aparelho real ainda não foi confirmado.
- **Item marcado no final:** instalar por cima da v1.0.8, abrir a Lista e marcar um item do meio — ele tem que ir para o fim da seção dele (Lista do mês ou O resto deste mês), abaixo dos não marcados. Marcar outro: vai para depois do já marcado. Desmarcar: volta para o lugar dele entre os não marcados. Fechar e reabrir o app: marcados continuam no fim, na mesma ordem.
- **Açougue e Frios:** na Lista agora são 5 abas — Mercado, Feira, Farmácia, Açougue (🥩) e Frios (🧀). Cadastrar um item em cada uma, marcar, fechar a compra de cada aba e conferir no Início o card com os 5 valores e em Preços o gasto por tipo separado.
- **Vales:** no fechamento da compra, as formas de pagamento agora incluem Vale alimentação e Vale refeição (dá para dividir, ex.: parte no vale e parte no Pix). Em Ajustes, dá para deixar um dos vales como forma de pagamento padrão.
- **O resto continua igual à v1.0.8:** ícone e logo do cabeçalho (opção 9), login Google mostrando "Minha Despensa", Exportar/Importar backup, Excel, Compartilhar, notificações às 9h e digital — se algo disso falhar, anotar a mensagem exata.

---

# Minha Despensa (novo) — Entrega v1.0.8 (logo do cabeçalho = mesma arte do launcher)

Data: 10/12/2026. Marcio notou que o ícone de DENTRO do app (cabeçalho) era outro, diferente do ícone da tela inicial: o cabeçalho usava um SVG desenhado à mão (carrinho em traço creme sobre losango verde). Agora o cabeçalho usa a MESMA arte da opção 9 do launcher — carrinho azul-marinho com duas sacolas pardas de papel sobre fundo branco.

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v15.apk`
- **Tamanho:** 3.495.051 bytes (~3,3 MB) · **MD5:** `533f9f453c3eca9bf64791ca4c5380e4`
- **Versão:** 1.0.8 · **versionCode:** 15 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v14; SHA-1 `75:DB:7D:4C:2F:90:E8:46:CF:04:B5:1E:CE:03:07:03:67:A6:DC:6A` = o do cliente Android do Despensa), instala por cima da v1.0.7 sem perder dados.
- **Drive:** https://drive.google.com/file/d/14Gd7KKe75FI4kNwcLWjk9PoVwN7bMAzI/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 48617756069 (workflow `build-apk.yml`, verde, incluindo a verificação dos plugins dentro do APK)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (v1.0.8)

1. **Logo do cabeçalho = arte da opção 9:** o SVG desenhado à mão sumiu de `www/index.html` (cesta, alça, rodinhas e sacolas em `#d9a86c`/`#c89b62` não existem mais no código). No lugar, um `<img src="img/app-icon.png">` dentro do `.logo`, com o `aria-label` mantido ("Minha Despensa — carrinho de compras com sacolas de papel"). O arquivo `www/img/app-icon.png` é uma cópia do `ic_launcher.png` xxxhdpi (192 px) do próprio launcher — ou seja, o logo de dentro do app é byte a byte o mesmo arquivo do ícone da tela inicial, carregado offline junto com o app.
2. **Tile branco, sem verde:** o `.logo` perdeu o fundo em gradiente verde (`linear-gradient(145deg,#1d7a3d,#14532d)`) e a sombra verde; agora é tile branco (`background:#ffffff`), 48 px, cantos arredondados de 16 px, igual ao ícone do launcher. A imagem preenche o tile inteiro (48×48). Nada mais da interface foi tocado.
3. **Client ID do Google NÃO mudou:** continua o do projeto próprio "Minha Despensa" (`390543938673-ob8lsehd...`); o antigo do projeto compartilhado e o duplicado continuam com 0 ocorrências.
4. **Versão:** 1.0.8 / versionCode 15 (`package.json`, `android/app/build.gradle`, rodapé "Versão 1.0.8 (v15)" e `APP_VERSION`). O nome do artefato do workflow passou para `minha-despensa-nova-v1.0.8`.
5. **O resto é igual à v1.0.7:** mesmo código do Drive, mesmos plugins, Exportar/Importar/Excel/Compartilhar, digital e notificações — nada foi tocado neles.

## Testes (v1.0.8)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Etapa 7 (Drive): 77 · Plugins: 30 · Ícone: 84 — total **884 checks "ok", 0 falhas**.
- **`test/test-icon.js` reescrito para o logo da opção 9 no cabeçalho (81 → 84 checks):** os checks do SVG antigo (cesta, alça, rodinhas, sacolas `#d9a86c`/`#c89b62`) foram substituídos por checks que exigem o `<img src="img/app-icon.png">` dentro do `.logo` com o aria-label mantido, o `.logo` com tile branco 48 px e raio 16 px, ausência do gradiente verde e dos caminhos do SVG antigo, e — o principal — que `www/img/app-icon.png` seja **pixel-idêntico** ao `ic_launcher.png` xxxhdpi (192 px), com canto branco e a arte no centro.
- **`test/test-etapa1.js` atualizado:** o check do "logo SVG próprio" agora exige o `<img>` da opção 9 no `.logo`; marcador de versão 1.0.8. **`test/test-plugins.js` atualizado (30 checks):** agora exige versão 1.0.8/v15. Os testes das etapas 2 e 6 passaram a exigir o rodapé "Versão 1.0.8 (v15)".
- **Verificação dentro do APK v15 (obrigatória, feita antes de entregar):** `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 15, versionName 1.0.8, label "Minha Despensa"; `apksigner verify` OK (esquema v2, 1 assinante, CN=Marcio Campos, mesmo SHA-256 da v14; SHA-1 75:DB:7D:4C... = o do cliente Android do Despensa); `assets/capacitor.plugins.json` presente com os 5 plugins (Filesystem, LocalNotifications, Share, NativeBiometric, SocialLogin); `assets/public/index.html` dentro do APK byte-idêntico ao `www/index.html` (md5 `eb2e664e168c943e894772758f07c75d`), com o `<img src="img/app-icon.png">` (1 ocorrência) e 0 ocorrências do SVG antigo e do gradiente verde; `assets/public/img/app-icon.png` presente no APK (19.178 bytes, md5 `4bc0e34a0662ecb166f7631c951356c6`, igual ao `www/img/app-icon.png` e ao `ic_launcher.png` xxxhdpi); comparação pixel a pixel dentro do APK — o `ic_launcher` xxxhdpi extraído do APK (`res/o-.png`, 192 px) é pixel-idêntico ao do projeto (diferença máxima 0 em 36.864 pixels) e pixel-idêntico ao `app-icon.png` do APK (diferença máxima 0); o `ic_launcher_round` xxxhdpi (`res/Gc.png`) e o foreground xxxhdpi (`res/as.png`, 432 px) também são pixel-idênticos aos do projeto; o Client ID presente no app continua o `ob8lsehd...` (1 ocorrência) e o antigo do MF tem 0 ocorrências (o duplicado também 0). O `npx cap sync android` não apagou os ícones do `res/` nem o `www/img/app-icon.png` (conferido depois do sync).
- **Conferência visual do logo:** o Chromium headless desta máquina não inicia (erro de política "Hatch WebGL domain policy is required for browser startup"), então não foi possível tirar screenshot da página renderizada. No lugar, a comparação é pixel a pixel (diferença máxima 0 entre o logo do cabeçalho e o launcher, dentro do APK) e uma composição fiel ao CSS (tile 48 px, fundo branco, raio 16 px, sobre o fundo escuro do tema Padrão) mostra o carrinho azul-marinho com as duas sacolas pardas legível em 48 px, idêntico ao launcher no mesmo tamanho. O teste visual no celular dele segue pendente.
- **Commit:** `042487c` (release v1.0.8).

## O que Marcio deve testar no celular (v1.0.8)

- **⚠️ O teste real no celular segue pendente.** Tudo acima foi testado com mocks e conferido dentro do APK; o comportamento no aparelho real ainda não foi confirmado.
- **Logo de dentro do app:** depois de instalar por cima da v1.0.7, abrir o app e conferir que o logo ao lado de "Minha Despensa" no cabeçalho é o MESMO da tela inicial — carrinho azul-marinho com as duas sacolas de papel pardo sobre fundo BRANCO, num quadradinho branco de cantos arredondados (nada de carrinho em traço creme sobre fundo verde).
- **Ícone da tela inicial:** continua o mesmo da v1.0.7 (carrinho com sacolas pardas sobre fundo branco). Se o ícone antigo continuar aparecendo, limpar o cache do launcher ou reiniciar o celular.
- **Login com o projeto próprio:** continua igual à v1.0.7 — Ajustes → "Sincronizar com Google Drive" → a tela do Google deve mostrar **"Minha Despensa"** ao pedir a permissão.
- **O resto continua igual à v1.0.7:** Exportar backup em Documentos, Importar backup, Excel, Compartilhar backup, notificações às 9h e digital — se algo disso falhar, anotar a mensagem exata.

---

# Minha Despensa (novo) — Entrega v1.0.7 (ícone opção 9 + projeto próprio no Google Cloud)

Data: 10/12/2026. Duas correções que o Marcio pediu depois de testar o login na v1.0.6: (1) o ícone do carrinho verde estava feio — agora é a opção 9, carrinho com sacolas pardas de papel sobre fundo branco; (2) a tela do Google mostrava "Minhas Finanças" no login do Despensa — agora o app usa o projeto próprio "Minha Despensa" no Google Cloud, então a tela de permissão mostra "Minha Despensa".

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v14.apk`
- **Tamanho:** 3.476.047 bytes (~3,3 MB) · **MD5:** `c110e514e31d6cf4378076f8fe69c498`
- **Versão:** 1.0.7 · **versionCode:** 14 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v13; SHA-1 `75:DB:7D:4C:2F:90:E8:46:CF:04:B5:1E:CE:03:07:03:67:A6:DC:6A` = o do cliente Android do Despensa), instala por cima da v1.0.6 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1MhfVPUAnwDmFIUkCbuMaz_Bz0kc4KO2-/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 48609239519 (workflow `build-apk.yml`, verde, incluindo a verificação dos plugins dentro do APK)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (v1.0.7)

1. **Ícone novo — opção 9:** carrinho de mercado azul-marinho com duas sacolas pardas de papel dentro, sobre fundo BRANCO (nada de verde: nem o fundo #013F1F nem o verde-claro do carrinho da v1.0.4). Gerado a partir de `icon-options/icone-opcao9-carrinho-sacolas-papel.webp` (conferido visualmente: a imagem original tem cantos pretos fora do quadrado arredondado e fundo em degradê claro — os cantos pretos foram descartados na máscara e o fundo foi recomposto em branco puro #FFFFFF, então os cantos do ícone são brancos). 15 PNGs (`ic_launcher`/`round` 48–192 px e `ic_launcher_foreground` 108–432 px), foreground com a arte em 44% da largura, dentro do círculo seguro de 66 dp. Fundo adaptativo (`res/values/ic_launcher_background.xml` e `res/drawable/ic_launcher_background.xml`) agora #FFFFFF.
2. **Logo do cabeçalho alinhado ao ícone novo:** o SVG do cabeçalho (`www/index.html`) agora tem o carrinho com as duas sacolas de papel pardo (tons #d9a86c e #c89b62) por cima da borda da cesta, nas cores do desenho original adaptadas para o cabeçalho escuro (sem quadrado branco atrás). O traço do carrinho em creme (#f7f3ea) e as rodinhas não mudaram; o `aria-label` passou a "carrinho de compras com sacolas de papel". Nada mais da interface foi tocado.
3. **Client ID da Web trocado para o projeto próprio "Minha Despensa":** a constante `GOOGLE_CLIENT_ID` em `www/index.html` agora é `390543938673-ob8lsehd8escef44926dai3k0mre2bqb.apps.googleusercontent.com` — projeto "Minha Despensa" (ID minha-despensa-517317, número 390543938673, Drive API ativada, tela de permissão "Minha Despensa", usuário de teste marcioconcampos1@gmail.com). O Client ID antigo do projeto compartilhado (`448045848545-fkrvh02o...`) NÃO aparece mais em lugar nenhum do app (0 ocorrências no código e no APK), nem o duplicado `6m44in6p...`. O projeto compartilhado "Minhas Financas" fica só para o Minhas Finanças. O cliente Android do Despensa continua o mesmo (pacote + SHA-1 de sempre); nada mudou no fluxo de login, pasta ou upload — só o projeto que aparece na tela do Google.
4. **Versão:** 1.0.7 / versionCode 14 (`package.json`, `android/app/build.gradle`, rodapé "Versão 1.0.7 (v14)" e `APP_VERSION`). O nome do artefato do workflow passou para `minha-despensa-nova-v1.0.7`.
5. **O resto é igual à v1.0.6:** mesmo código do Drive, mesmos plugins, Exportar/Importar/Excel/Compartilhar, digital e notificações — nada foi tocado neles.

## Testes (v1.0.7)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Etapa 7 (Drive): 77 · Plugins: 30 · Ícone: 81 — total **881 checks "ok", 0 falhas**.
- **`test/test-icon.js` reescrito para a opção 9 (80 → 81 checks):** o detector de arte agora aceita o azul-marinho do carrinho e o pardo das sacolas (antes só o verde-claro); os checks de canto exigem branco #FFFFFF (antes #013F1F); o fundo adaptativo tem que ser #FFFFFF sem #013F1F; o cabeçalho tem que ter as duas sacolas (`fill="#d9a86c"` e `fill="#c89b62"`) e "sacolas de papel" no aria-label, mantendo cesta, alça e rodinhas do carrinho.
- **`test/test-etapa7.js` atualizado (76 → 77 checks):** o Client ID configurado no código é exatamente o `ob8lsehd...` (o da Web do projeto próprio); o ID antigo do projeto compartilhado (`fkrvh02o...`) e o duplicado (`6m44in6p...`) têm que ter 0 ocorrências no app; o sync completo com mock usa o ID real carregado do HTML (sem override) e o `initialize` recebe o ID novo.
- **`test/test-plugins.js` atualizado (30 checks):** agora exige versão 1.0.7/v14. Os testes das etapas 1, 2 e 6 passaram a exigir o rodapé "Versão 1.0.7 (v14)".
- **Verificação dentro do APK v14 (obrigatória, feita antes de entregar):** `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 14, versionName 1.0.7, label "Minha Despensa"; `apksigner verify` OK (esquema v2, 1 assinante, CN=Marcio Campos, mesmo SHA-256 da v13; SHA-1 75:DB:7D:4C... = o do cliente Android do Despensa); `assets/capacitor.plugins.json` presente com os 5 plugins (Filesystem, LocalNotifications, Share, NativeBiometric, SocialLogin); `assets/public/index.html` dentro do APK byte-idêntico ao `www/index.html` (md5 `86a70dc2a1fb7a5510ef6562f898f84a`); o Client ID presente no app é o `ob8lsehd...` (1 ocorrência, na constante) e o antigo do MF tem 0 ocorrências (o duplicado também 0); ícone conferido VISUALMENTE dentro do APK — `ic_launcher` xxxhdpi (192 px, extraído do APK via `aapt2 dump resources` → `res/o-.png`) e foreground xxxhdpi (432 px, `res/as.png`) mostram o carrinho azul-marinho com as duas sacolas pardas sobre fundo branco, cantos brancos, nada cortado; os dois PNGs extraídos são pixel-idênticos aos do projeto (diferença máxima 0 — o MD5 muda só porque o aapt2 re-empacota o PNG). O `npx cap sync android` não apagou os ícones novos do `res/` (conferido depois do sync).
- **Commit:** `6cee182` (release v1.0.7).

## O que Marcio deve testar no celular (v1.0.7)

- **⚠️ O teste real do login no celular segue pendente.** Tudo acima foi testado com mocks e conferido dentro do APK; o login de verdade com a conta Google dele ainda não foi testado em nenhum aparelho.
- **Ícone novo na tela inicial:** depois de instalar por cima da v1.0.6, o ícone tem que ser o carrinho azul-marinho com as sacolas de papel pardo sobre fundo BRANCO (nada de carrinho verde nem fundo verde-escuro). Se o ícone antigo continuar aparecendo, limpar o cache do launcher ou reiniciar o celular.
- **Cabeçalho do app:** o carrinho ao lado de "Minha Despensa" está com as duas sacolinhas de papel pardo.
- **Login com o projeto próprio:** Ajustes → "Sincronizar com Google Drive" → a tela do Google agora deve mostrar **"Minha Despensa"** (antes mostrava "Minhas Finanças") ao pedir a permissão → entrar com a conta Google → conferir o modal "Backup enviado ao Google Drive" com o nome do arquivo e a pasta "Minha Despensa" → abrir o Drive no celular e conferir que o arquivo está dentro da pasta "Minha Despensa" → voltar ao app e conferir que Ajustes mostra "Conectado como <e-mail>" e a data do último envio.
- **O Gmail dele precisa estar na lista de usuários de teste do projeto próprio** (marcioconcampos1@gmail.com já está nela, segundo a configuração do Google Cloud). Se entrar com outra conta que não esteja na lista, o Google recusa o login — isso é esperado enquanto o projeto estiver em modo de teste.
- **Se o login falhar:** anotar a mensagem exata que aparece. A mais provável continua sendo "O Google recusou o login: a configuração do projeto (Client ID ou SHA-1) não confere" (Client ID da Web errado, ou o cliente Android com o pacote/SHA-1 do Despensa não confere no projeto novo).
- **O resto continua igual à v1.0.6:** Exportar backup em Documentos, Importar backup, Excel, Compartilhar backup, notificações às 9h e digital — se algo disso falhar, anotar a mensagem exata.

---

# Minha Despensa (novo) — Entrega v1.0.6 (login com Google funcionando)

Data: 10/12/2026. O Client ID da Web do projeto no Google Cloud foi colocado no app: o botão "Sincronizar com Google Drive" agora entra com a conta Google de verdade, procura/cria a pasta "Minha Despensa" no Drive da pessoa e envia o backup JSON para dentro dela. Nada mais muda no app — é a v1.0.5 com o login ligado.

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v13.apk`
- **Tamanho:** 3.383.919 bytes (~3,2 MB) · **MD5:** `7def1fd12885b7af49e8ee3879151694`
- **Versão:** 1.0.6 · **versionCode:** 13 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v12), instala por cima da v1.0.5 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1ZkDPU5wZUhoYICjQn_5I8iz_rj5KaChE/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 48600766102 (workflow `build-apk.yml`, todos os passos verdes, incluindo a verificação dos plugins dentro do APK)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (v1.0.6)

1. **Client ID da Web configurado:** a constante `GOOGLE_CLIENT_ID` em `www/index.html` agora é `448045848545-fkrvh02oc2a92phrpp9c2nkqannd1n1v.apps.googleusercontent.com` — o cliente Web registrado como o Client ID Web do projeto "Minhas Financas" (ID charming-sky-517316-f1, número 448045848545, Drive API ativada). O botão "Sincronizar com Google Drive" não mostra mais "Google Drive ainda não configurado"; ele chama o login do Google com esse ID (`initialize({google:{webClientId, mode:'online'}})`) e segue o fluxo da v1.0.5 (login → busca/cria a pasta "Minha Despensa" → upload → confirmação).
2. **O cliente Web duplicado NÃO foi usado:** existe um segundo cliente Web com o mesmo nome "Minhas Finanças Web" (448045848545-6m44in6p...). Ele não está no app (testado: 0 ocorrências no código e no APK) e nada foi apagado no Google Cloud — o duplicado pode ser apagado depois no console, se o Marcio quiser.
3. **Cliente Android do Despensa já existia** (448045848545-8d2hg5iidrrkg9vce4v6cune77gq058d.apps.googleusercontent.com, pacote com.marcioconcampos.minhadespensa2, SHA-1 75:DB:7D:4C:2F:90:E8:46:CF:04:B5:1E:CE:03:07:03:67:A6:DC:6A — o mesmo SHA-1 da chave que assinou este APK, conferido com `apksigner verify`). Nada mudou nele.
4. **Versão:** 1.0.6 / versionCode 13 (`package.json`, `android/app/build.gradle`, rodapé "Versão 1.0.6 (v13)" e `APP_VERSION`, que estava desatualizada em 1.0.4). O nome do artefato do workflow passou para `minha-despensa-nova-v1.0.6`.
5. **O resto é igual à v1.0.5:** mesmo código do Drive, mesmos plugins, mesmo ícone do carrinho, Exportar/Importar/Excel/Compartilhar, digital e notificações — nada foi tocado neles.

## Testes (v1.0.6)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Etapa 7 (Drive): 76 · Plugins: 30 · Ícone: 80 — total **879 checks "ok", 0 falhas**.
- **Novo em `test/test-etapa7.js` (68 → 76 checks):** o Client ID configurado no código é exatamente o `fkrvh02o...` (o da Web do projeto); o duplicado `6m44in6p...` não aparece em lugar nenhum do app; e um sync completo com mock usando o ID real carregado do HTML (sem override) — o `initialize` recebe o ID real, o login é chamado, o sync termina em modo drive com o modal "Backup enviado ao Google Drive" e não cai no aviso de "ainda não configurado". O teste de "sem Client ID" continua existindo (com o ID forçado para vazio, o app explica o que falta sem tentar logar).
- **`test/test-plugins.js` atualizado (29 → 30 checks):** agora exige versão 1.0.6/v13 e `APP_VERSION` 1.0.6, além dos 5 plugins. Os testes das etapas 1, 2 e 6 passaram a exigir o rodapé "Versão 1.0.6 (v13)".
- **Verificação dentro do APK v13 (obrigatória, feita antes de entregar):** `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 13, versionName 1.0.6, label "Minha Despensa"; `apksigner verify` OK (mesmo SHA-256 da v12; SHA-1 75:DB:7D:4C... = o do cliente Android do Despensa); `assets/capacitor.plugins.json` presente com os 5 plugins (Filesystem, LocalNotifications, Share, NativeBiometric, SocialLogin); `assets/capacitor.config.json` com SocialLogin só-Google; `assets/public/index.html` dentro do APK byte-idêntico ao `www/index.html`; o Client ID presente no app é o `fkrvh02o...` (1 ocorrência, na constante) e o duplicado tem 0 ocorrências; ícone do carrinho intacto — o foreground xxxhdpi (432x432) dentro do APK é pixel-idêntico ao do projeto (cor mais comum (181,221,157), o verde-claro do carrinho, cantos transparentes).
- **Commit:** `daf88e4` (release v1.0.6).

## O que Marcio deve testar no celular (v1.0.6)

- **⚠️ O teste real no celular segue pendente.** Tudo acima foi testado com mocks e conferido dentro do APK; o login de verdade com a conta Google dele ainda não foi testado em nenhum aparelho.
- **Como testar o login:** instalar a v1.0.6 por cima da v1.0.5 (não precisa desinstalar) → Ajustes → "Sincronizar com Google Drive" → entrar com a conta Google → conferir o modal "Backup enviado ao Google Drive" com o nome do arquivo e a pasta "Minha Despensa" → abrir o Drive no celular e conferir que a pasta "Minha Despensa" foi criada (se não existia) e que o arquivo está dentro dela → voltar ao app e conferir que Ajustes mostra "Conectado como <e-mail>" e a data do último envio → testar "Sair da conta Google" (pede confirmação e desconecta).
- **O Gmail dele precisa estar na lista de usuários de teste do projeto** (marcioconcampos1@gmail.com já está nela, segundo a configuração do Google Cloud). Se entrar com outra conta que não esteja na lista, o Google recusa o login — isso é esperado enquanto o projeto estiver em modo de teste.
- **Se o login falhar:** anotar a mensagem exata que aparece. As mais prováveis: "O Google recusou o login: a configuração do projeto (Client ID ou SHA-1) não confere" (Client ID da Web errado, ou o cliente Android com o pacote/SHA-1 do Despensa não confere) e "Não encontrei uma conta Google neste celular" (sem conta Google no aparelho).
- **O resto continua igual à v1.0.5:** Exportar backup em Documentos, Importar backup, Excel, Compartilhar backup, notificações às 9h e digital — se algo disso falhar, anotar a mensagem exata.

---

# Minha Despensa (novo) — Entrega v1.0.5 (login com Google + envio ao Drive)

Data: 10/12/2026. Conexão com o Google Drive autorizada pelo Marcio ("Sim, conecta o Drive"): o botão "Sincronizar com Google Drive" agora entra com a conta Google, procura/cria a pasta "Minha Despensa" no Drive da pessoa e envia o backup JSON para dentro dela.

## ⚠️ PENDENTE DE CONFIGURAÇÃO — ler antes de testar o login

O código do app está pronto, mas o login ainda NÃO funciona nesta versão, porque falta o **Client ID da Web** do projeto no Google Cloud. Isso é de propósito: o Marcio está criando o projeto ele mesmo, seguindo o guia, e nenhum ID foi inventado.

- **O que falta (só isso): o Client ID da Web.** Quando o Marcio mandar o Client ID (termina em `.apps.googleusercontent.com`), o Muse coloca o ID na constante `GOOGLE_CLIENT_ID` no topo do código do Drive (`www/index.html`) e gera a v1.0.6 com o login funcionando. Enquanto o ID não estiver lá, tocar em "Sincronizar com Google Drive" mostra um aviso explicando que a conexão ainda não foi configurada — e nada tenta logar.
- **Cliente Android do Despensa (no mesmo projeto do Google Cloud):** além do cliente Web, o projeto precisa de um cliente OAuth **Android** com pacote `com.marcioconcampos.minhadespensa2` e o SHA-1 da chave de assinatura **do Despensa**: `75:DB:7D:4C:2F:90:E8:46:CF:04:B5:1E:CE:03:07:03:67:A6:DC:6A`. Atenção: esse SHA-1 é **DIFERENTE** do SHA-1 do Minhas Finanças (o Despensa usa outro keystore, o do projeto antigo do Despensa). O guia que o Marcio recebeu foi feito para o Minhas Finanças (pacote `com.marcioconcampos.meufinanceiro` e SHA-1 do MF) — para o Despensa, o cliente Android pode ser criado **dentro do mesmo projeto**, como um segundo cliente OAuth, com o pacote e o SHA-1 do Despensa. Também é preciso ativar a **API do Google Drive** no projeto (o guia já cobre isso para o MF; vale para o mesmo projeto).
- **Usuário de teste:** enquanto o projeto estiver em modo de teste, só entra quem estiver na lista de usuários de teste (até 100 e-mails, sem custo) — o Gmail do Marcio precisa estar nela. Abrir para qualquer pessoa depois vai precisar da verificação do Google (política de privacidade etc.) — fora deste escopo.
- **O que JÁ funciona nesta v1.0.5 sem o Client ID:** tudo o que já existia (Exportar backup em Documentos, Importar backup, Excel, Compartilhar backup, digital, notificações) e o aviso honesto de "ainda não configurado" no botão Sincronizar.

## APK final instalável

- **Arquivo local:** `~/workspace/minha-despensa-nova/releases/minha-despensa-nova-release-v12.apk`
- **Tamanho:** 3.383.871 bytes (~3,2 MB) · **MD5:** `4b7a9ba0fee70f14c1916210b030988f`
- **Versão:** 1.0.5 · **versionCode:** 12 · **Pacote Android:** `com.marcioconcampos.minhadespensa2`
- **Assinatura:** mesma chave das versões anteriores (SHA-256 `1a6e1a9d92288772003428a6d41009897736b405daf25fc97e301bd359aabe04`, igual ao da v11), instala por cima da v1.0.4 sem perder dados.
- **Drive:** https://drive.google.com/file/d/1f06icG_6XIImHlVf1_wB8hIk4JpI3MVb/view?usp=drivesdk (pasta "Minha Despensa")
- **Build:** GitHub Actions, run 48595873378 (workflow `build-apk.yml`, verde)
- **Código-fonte:** https://github.com/marcioconcampos1-spec/minha-despensa-nova (projeto local: `~/workspace/minha-despensa-nova/`)

## O que mudou (v1.0.5)

1. **Plugin de login — `@capgo/capacitor-social-login` 9.0.2:** escolhido porque é mantido, é do mesmo fornecedor da digital (`@capgo/capacitor-native-biometric`, já usado no app) e tem peer `@capacitor/core ^9.0.0` — compatível com o Capacitor 9 do projeto. O plugin sugerido no briefing (`@codetrix-studio/capacitor-google-auth`) foi avaliado e descartado: a última versão (3.4.0-rc.4) tem peer de Capacitor 6, o projeto original está praticamente arquivado (o próprio Capgo diz isso no README do fork) e não há versão para Capacitor 9. O `capacitor.config.json` só liga o Google no SocialLogin (Facebook, Apple e Twitter desligados, para não embutir SDKs que o app não usa).
2. **MainActivity modificada (obrigatório para o escopo drive.file):** `android/app/src/main/java/com/marcioconcampos/minhadespensa2/MainActivity.java` agora implementa `ModifiedMainActivityForSocialLoginPlugin` e repassa o resultado da tela de autorização do Google ao plugin (`onActivityResult` → `handleGoogleLoginIntent`). Sem isso, o login com escopos personalizados trava ou falha no Android — é o que diz o README do plugin, e o código segue o MainActivity de exemplo dele.
3. **Fluxo do botão "Sincronizar com Google Drive" (novo `syncBackup`):** pede o login com Google (uma vez, mostrando a conta que entrou) → procura no Drive DA CONTA LOGADA a pasta "Minha Despensa" (`files.list` com `name='Minha Despensa' and mimeType='application/vnd.google-apps.folder'`) → cria na raiz se não existir → envia o JSON do backup (upload multipart) para dentro dela → mostra confirmação com nome do arquivo, nome da pasta e conta, e registra a data do último envio. Se a pasta guardada tiver sido apagada no Drive, o app procura/cria de novo e repete o envio uma vez. Cada pessoa usa a PRÓPRIA conta e a PRÓPRIA pasta no PRÓPRIO Drive — nada se mistura. Escopo `drive.file`: o app só vê e só mexe nos arquivos que ELE criou.
4. **Erros honestos, nunca sucesso falso:** sem internet → avisa "Sem internet... Nada foi enviado" e não chama o Drive; login cancelado → "Login cancelado. Nenhuma conta foi conectada." e não marca backup feito; erro 28444 (Client ID ou SHA-1 não confere) → explica a configuração; sem conta Google no celular → orienta adicionar uma conta; token expirado (401) → faz login de novo uma vez e repete; falha no envio → não marca backup feito nem mostra modal de sucesso. O backup só é marcado como feito com a confirmação do Drive (id do arquivo).
5. **Token guardado com segurança:** o token de acesso fica na memória e numa cópia no cofre seguro do celular (NativeBiometric — o mesmo cofre da digital), NUNCA em texto puro no localStorage e NUNCA dentro do backup (testado: o JSON do backup não contém o token). Se o cofre não estiver disponível, o token vive só na memória e o login é pedido de novo na próxima sincronização. O token dura cerca de 1 hora; se expirar, o app pede o login de novo (basta escolher a mesma conta).
6. **Ajustes — seção "Backup e sincronização":** mostra o status da conta ("Conectado como <e-mail>" ou "não conectado"), a data do último envio ao Drive e o botão **"Sair da conta Google"** (pede confirmação; apaga login, token e pasta guardada; os backups já enviados ficam no Drive e os dados do aparelho não são apagados). O texto "Saiba mais" foi reescrito: explica como funciona a pasta, o escopo drive.file, que cada pessoa usa a própria conta/pasta, que o Drive precisa de internet, que o app continua offline, e a limitação dos usuários de teste. O botão **"Compartilhar backup"** (folha do celular, sem login) continua como alternativa, ao lado de Exportar/Importar/Excel.
7. **Restauração total preserva a conta do Drive:** ao importar um backup que zera o aparelho, a conta Google, a pasta e o último envio guardados no aparelho são mantidos (como já acontecia com tema e último backup) — a conta é do aparelho, não do backup.
8. **Versão:** 1.0.5 / versionCode 12 (`package.json`, `android/app/build.gradle`, rodapé "Versão 1.0.5 (v12)"). O nome do artefato do workflow passou de `minha-despensa-nova-v1.0.2` para `minha-despensa-nova-v1.0.5`.

## Testes (v1.0.5)

- **`npm test` passando 100% (exit 0):** Etapa 1: 114 · Etapa 2: 129 · Etapa 3: 124 · Etapa 4: 69 · Etapa 5: 71 · Etapa 6: 186 · Etapa 7 (nova, Drive): 68 · Plugins: 29 · Ícone: 80 — total **870 checks "ok", 0 falhas**.
- **Novo `test/test-etapa7.js` (68 checks):** plugin instalado e MainActivity modificada; `GOOGLE_CLIENT_ID` vazio por padrão (nada inventado); mensagens de erro do login (cancelado, 28444, sem conta); busca da pasta (reutiliza a existente, cria se não existir, com a query certa); upload multipart (nome do arquivo, pasta e JSON); sync completo (modal de confirmação, último backup marcado, pasta guardada e reutilizada no 2º sync); sem Client ID → explica o que falta sem logar; sem internet → não envia e não marca; login cancelado / sem accessToken / falha no envio → nunca marca sucesso; 401 → login de novo e repete; token no cofre seguro (salva, restaura sem novo login, apaga ao desconectar) e ausente do backup; desconectar pede confirmação e limpa tudo; Ajustes mostra status e o fallback do compartilhamento.
- **`test/test-plugins.js` atualizado (29 checks):** agora exige os 5 plugins (entrou o SocialLogin), versão 1.0.5/v12, MainActivity modificada e config só-Google. **`test/test-etapa6.js` atualizado:** os 2 blocos de "compartilhar" passaram a testar `shareBackupFile('drive')` (o fallback), porque o `syncBackup` antigo (que só abria a folha) deixou de existir.
- **Verificação dentro do APK v12 (obrigatória, feita antes de entregar):** `aapt2 dump badging` = pacote `com.marcioconcampos.minhadespensa2`, versionCode 12, versionName 1.0.5, label "Minha Despensa"; `apksigner verify` OK (1 assinante, mesmo SHA-256 da v11); `assets/capacitor.plugins.json` presente com os 5 plugins (Filesystem, LocalNotifications, Share, NativeBiometric, SocialLogin); `assets/capacitor.config.json` com SocialLogin só-Google; `assets/public/index.html` dentro do APK byte-idêntico ao `www/index.html`; ícone do carrinho intacto — foreground xxxhdpi (432px) pixel-idêntico ao da v1.0.4 (cor mais comum (181,221,157), o verde-claro do carrinho) e fundo adaptativo #013F1F.
- **Commit:** `3b06db6` (release v1.0.5).

## O que Marcio deve testar no celular (v1.0.5)

- **Primeiro: mandar o Client ID da Web.** Sem ele, tocar em "Sincronizar com Google Drive" mostra o aviso "Google Drive ainda não configurado" — isso é o esperado nesta versão, não é erro. Depois que ele mandar o ID, sai a v1.0.6 com o login funcionando.
- **Depois da v1.0.6 (com o Client ID):** Ajustes → "Sincronizar com Google Drive" → entrar com a conta Google (o Gmail dele precisa estar na lista de usuários de teste do projeto) → conferir o modal "Backup enviado ao Google Drive" com o nome do arquivo e a pasta "Minha Despensa" → abrir o Drive no celular e conferir que a pasta "Minha Despensa" foi criada (se não existia) e que o arquivo está dentro dela → voltar ao app e conferir que Ajustes mostra "Conectado como <e-mail>" e a data do último envio → testar "Sair da conta Google" (pede confirmação e desconecta).
- **Se o login falhar:** anotar a mensagem exata que aparece. As mais prováveis: "O Google recusou o login: a configuração do projeto (Client ID ou SHA-1) não confere" (falta o cliente Android com o pacote e o SHA-1 do Despensa, ou o ID da Web está errado) e "Não encontrei uma conta Google neste celular" (sem conta Google no aparelho).
- **O resto continua igual à v1.0.4:** Exportar backup em Documentos, Importar backup, Excel, Compartilhar backup, notificações às 9h e digital — se algo disso falhar, anotar a mensagem exata.

---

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
