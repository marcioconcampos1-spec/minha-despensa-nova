package com.marcioconcampos.minhadespensa2;

import android.app.Activity;
import android.app.Dialog;
import android.graphics.Color;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.SslErrorHandler;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;
import org.json.JSONTokener;

/**
 * Plugin local (manual, fora do capacitor.plugins.json) que abre a
 * consulta pública da NFC-e da SEFAZ-PB numa WebView visível e lê o
 * resultado pelas abas do ATF, devolvendo o texto concatenado para o
 * parser JS existente.
 *
 * Contrato JS:
 *   NfceWebView.openConsulta({key, url, timeoutMs})
 *     -> {html, text, url, source:'webview'}
 *     -> rejeita com code: CANCELLED, TIMEOUT, CAPTCHA_TIMEOUT,
 *        BLOCKED_NAVIGATION, WEBVIEW_ERROR, BUSY, INVALID_KEY,
 *        INVALID_URL
 *   NfceWebView.cancelConsulta({}) -> {}
 *   evento "progress" {stage, message}
 *     stages: opening, consulting, reading, captcha, manual
 *
 * v2.4.4 — a v2.4.3 abria a janelinha e a nota até aparecia, mas
 * nenhum item chegava ao app. Causa provável no código: a casca ATF
 * embute o conteúdo num iframe; se esse iframe é de outra origem
 * (subdomínio diferente), o script injetado no quadro principal não
 * lê nem clica dentro dele — e a v2.4.3 descartava esse iframe em
 * silêncio, sem diagnóstico, até o limite de tempo fechar tudo com
 * erro genérico. Agora: (1) a sondagem relata os iframes de outra
 * origem e, sendo o conteúdo principal em .gov.br oficial, o quadro
 * principal navega direto para ele (tudo na mesma origem); (2) a
 * busca de Consultar/Exibir em abas/abas é tolerante (texto
 * normalizado, qualquer elemento clicável, alt/title/aria-label);
 * (3) toda falha diz a etapa (abrir, consultar, exibir em abas, ler
 * os itens) e, quando a página carregou mas a automação travou, a
 * janela NÃO fecha sem dizer nada: fica aberta com o botão "Já estou
 * vendo os itens — ler agora" para a leitura manual no estado certo.
 *
 * Segurança: só navega em https de host .gov.br; subrecursos só
 * .gov.br e os hosts do reCAPTCHA (www.google.com, www.gstatic.com,
 * www.recaptcha.net), sempre https. A chave nunca é escrita em log.
 * Captcha de verdade nunca é contornado: a automação pausa, a
 * janelinha fica visível para a pessoa resolver (ou cancelar) e a
 * leitura retoma quando a página avança.
 */
@CapacitorPlugin(name = "NfceWebView")
public class NfceWebViewPlugin extends Plugin {

    private static final long DEFAULT_TIMEOUT_MS = 120_000L;
    private static final long MIN_TIMEOUT_MS = 30_000L;
    private static final long MAX_TIMEOUT_MS = 300_000L;
    private static final long POLL_MS = 700L;
    private static final int MAX_CONSULT_CLICKS = 4;
    private static final int MAX_EXIBIR_CLICKS = 3;
    private static final int MAX_SESSION_RELOADS = 2;
    private static final long MIN_MS_BETWEEN_CONSULT_CLICKS = 6_000L;
    private static final long OPENING_SOFT_LIMIT_MS = 90_000L;
    private static final long CONSULTING_SOFT_LIMIT_MS = 90_000L;
    private static final long WAIT_TABS_SOFT_LIMIT_MS = 45_000L;
    private static final int MAX_TEXT_CHARS = 400_000;
    /** Navegações do quadro principal para o iframe de conteúdo. */
    private static final int MAX_FRAME_NAVIGATIONS = 3;
    /** Sondagens seguidas sem resposta antes de desistir da etapa. */
    private static final int MAX_NULL_PROBES = 25;

    /** Abas lidas, nesta ordem. Só as necessárias ao parser, para não
     *  duplicar itens nem gastar tempo nas demais. */
    private static final String[] TAB_ORDER = {
        "NFC-e",
        "Emitente",
        "Produtos e Serviços",
        "Totais",
        "Cobrança"
    };

    private enum State {
        OPENING,      // aguardando o formulário (ou resultado direto)
        CONSULTING,   // clicou Consultar, aguardando "Exibir em abas"
        WAIT_TABS,    // clicou "Exibir em abas", aguardando as abas
        READING,      // percorrendo as abas e extraindo o texto
        MANUAL_WAIT   // automação travou com a página aberta: espera
                      // a pessoa deixar os itens visíveis e tocar em
                      // "Já estou vendo os itens — ler agora" (a
                      // sondagem continua: se as abas aparecerem, a
                      // leitura retoma sozinha)
    }

    /** Uma consulta por vez; tudo roda na thread principal. */
    private Session session;

    private static final class Session {
        final PluginCall call;
        final String key;
        final String initialUrl;
        final long deadlineMs;
        final Handler handler = new Handler(Looper.getMainLooper());

        Dialog dialog;
        WebView webView;
        TextView statusView;
        boolean finished = false;

        State state = State.OPENING;
        long stateSinceMs = System.currentTimeMillis();
        boolean captchaActive = false;
        long captchaSinceMs = 0L;
        long captchaTotalMs = 0L;
        String lastStage = "";
        String lastMessage = "";

        int consultClicks = 0;
        long lastConsultClickMs = 0L;
        long formFirstSeenMs = 0L;
        int exibirClicks = 0;
        long lastExibirClickMs = 0L;
        int sessionReloads = 0;
        int terminalErrorSeen = 0;
        String lastAlert = "";
        long lastAlertMs = 0L;
        int mainFrameHttpError = 0;
        boolean mainFrameLoaded = false;
        int frameNavigations = 0;
        int crossFrameSeen = 0;
        int nullProbes = 0;
        final java.util.Set<String> visitedFrameUrls = new java.util.HashSet<>();
        String manualHintStage = "abrir a consulta";
        Runnable tickRunnable;

        // Leitura das abas
        int tabIndex = 0;
        boolean tabClicked = false;
        long tabClickMs = 0L;
        String lastSnapshotCandidate = null;
        int stablePolls = 0;
        final List<String> snapshots = new ArrayList<>();
        final List<String> snapshotLabels = new ArrayList<>();
        boolean produtosMissing = false;

        Session(PluginCall call, String key, String initialUrl, long timeoutMs) {
            this.call = call;
            this.key = key;
            this.initialUrl = initialUrl;
            this.deadlineMs = System.currentTimeMillis() + timeoutMs;
        }
    }

    // ------------------------------------------------------------------
    // Métodos do plugin
    // ------------------------------------------------------------------

    @PluginMethod
    public void openConsulta(PluginCall call) {
        String rawKey = call.getString("key");
        String key = rawKey == null ? "" : rawKey.replaceAll("[^0-9]", "");
        if (key.length() != 44 || (rawKey != null && rawKey.replaceAll("[0-9\\s]", "").length() > 0)) {
            call.reject("Chave de acesso inválida: são esperados 44 dígitos.", "INVALID_KEY");
            return;
        }

        String url = call.getString("url");
        if (!isAllowedInitialUrl(url)) {
            call.reject("Endereço de consulta inválido: só é aceito https de site .gov.br.", "INVALID_URL");
            return;
        }

        // getDouble porque o número vindo do JS pode chegar como
        // Integer e PluginCall.getLong só aceita Long.
        Double timeoutArg = call.getDouble("timeoutMs");
        long timeoutMs = timeoutArg == null ? DEFAULT_TIMEOUT_MS : timeoutArg.longValue();
        timeoutMs = Math.max(MIN_TIMEOUT_MS, Math.min(MAX_TIMEOUT_MS, timeoutMs));

        Activity activity = getActivity();
        if (activity == null || activity.isFinishing() || activity.isDestroyed()) {
            call.reject("Não foi possível abrir a janelinha da SEFAZ agora.", "WEBVIEW_ERROR");
            return;
        }

        final Session newSession = new Session(call, key, url, timeoutMs);
        activity.runOnUiThread(() -> {
            synchronized (NfceWebViewPlugin.this) {
                if (session != null && !session.finished) {
                    call.reject("Já existe uma consulta da nota em andamento.", "BUSY");
                    return;
                }
                session = newSession;
            }
            startSession(newSession, activity);
        });
    }

    @PluginMethod
    public void cancelConsulta(PluginCall call) {
        Activity activity = getActivity();
        Runnable cancel = () -> {
            Session current;
            synchronized (NfceWebViewPlugin.this) {
                current = session;
            }
            if (current != null && !current.finished) {
                finishWithError(current, "Consulta cancelada.", "CANCELLED");
            }
            call.resolve(new JSObject());
        };
        if (activity != null) {
            activity.runOnUiThread(cancel);
        } else {
            cancel.run();
        }
    }

    @Override
    protected void handleOnDestroy() {
        Session current;
        synchronized (this) {
            current = session;
        }
        if (current != null) {
            // A Activity está morrendo: só limpa, sem tentar resolver
            // uma chamada cuja ponte já não existe.
            cleanup(current);
        }
        super.handleOnDestroy();
    }

    // ------------------------------------------------------------------
    // Abertura da janelinha
    // ------------------------------------------------------------------

    private void startSession(Session s, Activity activity) {
        try {
            buildDialog(s, activity);
            configureWebView(s);
            emitProgress(s, "opening", "Abrindo a SEFAZ…");
            s.dialog.show();
            Window window = s.dialog.getWindow();
            if (window != null) {
                window.setLayout(
                    WindowManager.LayoutParams.MATCH_PARENT,
                    WindowManager.LayoutParams.MATCH_PARENT
                );
            }
            clearSessionCookies(() -> {
                if (s.finished) return;
                s.webView.loadUrl(s.initialUrl);
                scheduleTick(s, POLL_MS);
            });
        } catch (Exception e) {
            finishWithError(s, "Etapa: abrir a consulta — não foi possível abrir a janelinha da SEFAZ.", "WEBVIEW_ERROR");
        }
    }

    private void buildDialog(Session s, Activity activity) {
        float density = activity.getResources().getDisplayMetrics().density;
        int pad = Math.round(16 * density);

        LinearLayout root = new LinearLayout(activity);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.WHITE);

        LinearLayout header = new LinearLayout(activity);
        header.setOrientation(LinearLayout.VERTICAL);
        header.setBackgroundColor(Color.rgb(31, 41, 55));
        header.setPadding(pad, pad, pad, pad);

        TextView title = new TextView(activity);
        title.setText("Consulta da nota na SEFAZ");
        title.setTextColor(Color.WHITE);
        title.setTextSize(18);
        header.addView(title);

        LinearLayout statusRow = new LinearLayout(activity);
        statusRow.setOrientation(LinearLayout.HORIZONTAL);
        statusRow.setGravity(Gravity.CENTER_VERTICAL);
        statusRow.setPadding(0, Math.round(6 * density), 0, 0);

        ProgressBar spinner = new ProgressBar(activity);
        int spinnerSize = Math.round(18 * density);
        statusRow.addView(spinner, new LinearLayout.LayoutParams(spinnerSize, spinnerSize));

        s.statusView = new TextView(activity);
        s.statusView.setText("Abrindo a SEFAZ…");
        s.statusView.setTextColor(Color.rgb(229, 231, 235));
        s.statusView.setTextSize(15);
        LinearLayout.LayoutParams statusParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        );
        statusParams.leftMargin = Math.round(10 * density);
        statusRow.addView(s.statusView, statusParams);
        header.addView(statusRow);
        root.addView(header, new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        ));

        s.webView = new WebView(activity);
        root.addView(s.webView, new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f
        ));

        // Rodapé: dica + leitura manual + cancelar. O botão manual
        // existe desde a abertura: se a nota aparecer na tela e a
        // automação não trouxer nada, a pessoa aciona a leitura no
        // estado certo em vez de esperar o tempo vencer.
        TextView hint = new TextView(activity);
        hint.setText("Se a nota aparecer e nada acontecer, deixe os itens "
            + "visíveis na página e toque no botão verde.");
        hint.setTextColor(Color.rgb(55, 65, 81));
        hint.setTextSize(13);
        int margin = Math.round(12 * density);
        LinearLayout.LayoutParams hintParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        );
        hintParams.setMargins(margin, margin, margin, 0);
        root.addView(hint, hintParams);

        Button manualButton = new Button(activity);
        manualButton.setText("Já estou vendo os itens — ler agora");
        manualButton.setTextSize(16);
        manualButton.setAllCaps(false);
        manualButton.setBackgroundColor(Color.rgb(22, 163, 74));
        manualButton.setTextColor(Color.WHITE);
        manualButton.setOnClickListener(v -> manualRead(s));
        LinearLayout.LayoutParams manualParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        );
        manualParams.setMargins(margin, Math.round(8 * density), margin, 0);
        root.addView(manualButton, manualParams);

        Button cancelButton = new Button(activity);
        cancelButton.setText("Cancelar consulta");
        cancelButton.setTextSize(16);
        cancelButton.setAllCaps(false);
        cancelButton.setOnClickListener(v ->
            finishWithError(s, "Consulta cancelada.", "CANCELLED"));
        LinearLayout.LayoutParams cancelParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        );
        cancelParams.setMargins(margin, Math.round(8 * density), margin, margin);
        root.addView(cancelButton, cancelParams);

        Dialog dialog = new Dialog(activity, android.R.style.Theme_DeviceDefault_NoActionBar);
        dialog.setContentView(root);
        dialog.setCancelable(true);
        dialog.setCanceledOnTouchOutside(false);
        // Botão voltar do Android também cancela a consulta.
        dialog.setOnCancelListener(d ->
            finishWithError(s, "Consulta cancelada.", "CANCELLED"));
        s.dialog = dialog;
    }

    private void configureWebView(Session s) {
        WebView webView = s.webView;
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setTextZoom(100);
        // O ATF é um sistema antigo: parte dos arquivos dele pode
        // vir em http no mesmo host oficial. Com NEVER_ALLOW esses
        // scripts morriam e os botões da página não faziam nada (a
        // nota aparecia, mas Consultar/Exibir em abas não reagiam).
        // COMPATIBILITY só libera o que o interceptador abaixo
        // aprovar: .gov.br oficial e reCAPTCHA, sempre.
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setGeolocationEnabled(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setSafeBrowsingEnabled(true);
        // User-agent de Chrome de computador, com a mesma versão do
        // Chrome do aparelho. O próprio portal avisa que os serviços
        // do ATF "ainda não estão disponíveis em dispositivos
        // móveis" e que navegador não suportado "pode se comportar
        // de forma inesperada" — com UA móvel a casca pode montar
        // um layout quebrado (iframe sem altura, botões ocultos).
        // O fluxo confirmado em navegador foi o de computador.
        String userAgent = settings.getUserAgentString();
        if (userAgent != null) {
            java.util.regex.Matcher m = java.util.regex.Pattern
                .compile("Chrome/([0-9.]+)").matcher(userAgent);
            String chromeVersion = m.find() ? m.group(1) : "126.0.0.0";
            settings.setUserAgentString(
                "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                + "(KHTML, like Gecko) Chrome/" + chromeVersion
                + " Safari/537.36");
        }

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        // O ATF e o reCAPTCHA trabalham com iframes; sem cookie de
        // terceiros a sessão visitante pode não se manter.
        cookieManager.setAcceptThirdPartyCookies(webView, true);

        webView.setDownloadListener((url, userAgentDl, contentDisposition, mimeType, contentLength) -> {
            // Download não faz parte da consulta: bloqueia em silêncio
            // e avisa no status, sem sair da janelinha.
            setStatus(s, "Download bloqueado nesta consulta.");
        });

        webView.setWebViewClient(new ConsultaWebViewClient(s));
        webView.setWebChromeClient(new ConsultaWebChromeClient(s));
    }

    /**
     * Limpa os cookies antes e depois da consulta para não reutilizar
     * sessão velha do ATF. CookieManager é compartilhado pelo app,
     * mas o app em si não guarda dados em cookies (o armazenamento
     * dele é localStorage/arquivos, que NÃO são tocados aqui — em
     * especial, nunca chamar WebStorage.deleteAllData(), que
     * apagaria os dados do app).
     */
    private void clearSessionCookies(Runnable after) {
        try {
            CookieManager cookieManager = CookieManager.getInstance();
            cookieManager.removeAllCookies(removed -> {
                cookieManager.flush();
                if (after != null) after.run();
            });
        } catch (Exception e) {
            if (after != null) after.run();
        }
    }

    // ------------------------------------------------------------------
    // Política de navegação e subrecursos
    // ------------------------------------------------------------------

    private static boolean isGovBrHost(String host) {
        if (host == null) return false;
        String h = host.toLowerCase(Locale.ROOT);
        return h.equals("gov.br") || h.endsWith(".gov.br");
    }

    private static boolean isRecaptchaHost(String host) {
        if (host == null) return false;
        String h = host.toLowerCase(Locale.ROOT);
        return h.equals("www.google.com")
            || h.equals("www.gstatic.com")
            || h.equals("www.recaptcha.net");
    }

    private static boolean isAllowedInitialUrl(String url) {
        if (TextUtils.isEmpty(url)) return false;
        Uri uri = Uri.parse(url);
        if (!"https".equalsIgnoreCase(uri.getScheme())) return false;
        if (!isGovBrHost(uri.getHost())) return false;
        if (uri.getUserInfo() != null) return false;
        int port = uri.getPort();
        return port == -1 || port == 443;
    }

    /** Remove a chave e parâmetros sensíveis da URL devolvida ao JS. */
    private static String sanitizeUrl(String url, String fallback) {
        if (TextUtils.isEmpty(url)) return sanitizeUrl(fallback, "");
        try {
            Uri uri = Uri.parse(url);
            if (!isGovBrHost(uri.getHost())) {
                return TextUtils.isEmpty(fallback) ? "" : sanitizeUrl(fallback, "");
            }
            Uri.Builder builder = new Uri.Builder()
                .scheme("https")
                .authority(uri.getAuthority())
                .path(uri.getPath());
            for (String name : uri.getQueryParameterNames()) {
                String lower = name.toLowerCase(Locale.ROOT);
                if (lower.equals("chnfe") || lower.equals("chave")
                        || lower.equals("chaveacesso") || lower.equals("p")) {
                    continue;
                }
                for (String value : uri.getQueryParameters(name)) {
                    builder.appendQueryParameter(name, value);
                }
            }
            return builder.build().toString();
        } catch (Exception e) {
            return "";
        }
    }

    private final class ConsultaWebViewClient extends WebViewClient {
        private final Session s;

        ConsultaWebViewClient(Session s) {
            this.s = s;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return handleNavigation(request.getUrl(), request.isForMainFrame(), request.hasGesture());
        }

        @SuppressWarnings("deprecation")
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return handleNavigation(Uri.parse(url), true, false);
        }

        private boolean handleNavigation(Uri uri, boolean mainFrame, boolean hasGesture) {
            if (uri == null) return true;
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            String host = uri.getHost();

            if ("https".equals(scheme) && isGovBrHost(host)) {
                return false; // navegação oficial: deixa seguir
            }
            if ("http".equals(scheme) && isGovBrHost(host)) {
                if (mainFrame) {
                    // Sobe para https no mesmo endereço oficial.
                    Uri upgraded = uri.buildUpon().scheme("https").build();
                    s.webView.loadUrl(upgraded.toString());
                }
                // iframe http dentro de página https seria conteúdo
                // misto: bloqueia (a consulta oficial é toda https).
                return true;
            }
            // Qualquer outra coisa (outro host, intent:, file:,
            // content:, javascript:, data:, tel:, mailto:...) fica
            // bloqueada dentro da janelinha.
            if (mainFrame && ("https".equals(scheme) || "http".equals(scheme)) && !hasGesture) {
                // A página tentou sair sozinha para fora do .gov.br:
                // encerra com erro claro em vez de esperar o timeout.
                finishWithError(s,
                    "Etapa: " + stageLabel(s) + " — a página da consulta tentou abrir um endereço fora do site oficial e foi bloqueada.",
                    "BLOCKED_NAVIGATION");
            } else if (hasGesture) {
                setStatus(s, "Esse link não faz parte da consulta e foi bloqueado.");
            }
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri == null) return blockedResponse();
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            if (scheme.equals("data") || scheme.equals("blob") || scheme.equals("about")) {
                return null; // imagem embutida etc.: deixa o WebView cuidar
            }
            if ("https".equals(scheme)
                    && (isGovBrHost(uri.getHost()) || isRecaptchaHost(uri.getHost()))) {
                return null; // oficial ou reCAPTCHA: carrega normal
            }
            if ("http".equals(scheme) && isGovBrHost(uri.getHost())) {
                // Arquivo antigo do próprio site oficial em http:
                // libera só o subrecurso (a navegação continua
                // subindo para https). Sem isso o JavaScript do ATF
                // pode não carregar e os botões ficam mortos.
                return null;
            }
            // Todo o resto (host externo, file:, content:...) é
            // bloqueado com resposta vazia. Nada além da chave
            // sai do aparelho, e só para o site oficial.
            return blockedResponse();
        }

        private WebResourceResponse blockedResponse() {
            WebResourceResponse response = new WebResourceResponse(
                "text/plain", "UTF-8",
                new ByteArrayInputStream(new byte[0]));
            response.setStatusCodeAndReasonPhrase(204, "No Content");
            return response;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            s.mainFrameLoaded = true;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request != null && request.isForMainFrame()) {
                // Não encerra na hora: o ATF pode se recuperar num
                // redirecionamento. Se o formulário nunca aparecer,
                // o limite suave do estado OPENING encerra com
                // WEBVIEW_ERROR citando a falha de rede.
                s.mainFrameHttpError = error != null ? error.getErrorCode() : -1;
            }
        }

        @Override
        public void onReceivedHttpError(WebView view, WebResourceRequest request,
                                        WebResourceResponse errorResponse) {
            if (request != null && request.isForMainFrame() && errorResponse != null) {
                s.mainFrameHttpError = errorResponse.getStatusCode();
            }
        }

        @Override
        public void onReceivedSslError(WebView view, SslErrorHandler handler,
                                       android.net.http.SslError error) {
            // Nunca ignora erro de certificado.
            handler.cancel();
            finishWithError(s,
                "Etapa: abrir a consulta — a conexão segura com a SEFAZ falhou (certificado). Tente de novo mais tarde.",
                "WEBVIEW_ERROR");
        }
    }

    private final class ConsultaWebChromeClient extends WebChromeClient {
        private final Session s;

        ConsultaWebChromeClient(Session s) {
            this.s = s;
        }

        @Override
        public boolean onJsAlert(WebView view, String url, String message, JsResult result) {
            // Alertas do ATF costumam trazer o motivo (chave inválida,
            // nota não encontrada...). Guarda para a máquina de
            // estados e fecha o alerta para a página não travar.
            // A mensagem não vai para log nenhum.
            s.lastAlert = message == null ? "" : message;
            s.lastAlertMs = System.currentTimeMillis();
            result.confirm();
            return true;
        }

        @Override
        public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
            result.cancel();
            return true;
        }

        @Override
        public boolean onJsPrompt(WebView view, String url, String message,
                                  String defaultValue, JsPromptResult result) {
            result.cancel();
            return true;
        }

        @Override
        public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture,
                                      android.os.Message resultMsg) {
            return false; // sem janelas/popups novos
        }
    }

    // ------------------------------------------------------------------
    // Progresso, status e encerramento
    // ------------------------------------------------------------------

    private void setStatus(Session s, String message) {
        if (s.statusView != null) {
            s.statusView.setText(message);
        }
    }

    private void emitProgress(Session s, String stage, String message) {
        setStatus(s, message);
        if (stage.equals(s.lastStage) && message.equals(s.lastMessage)) return;
        s.lastStage = stage;
        s.lastMessage = message;
        JSObject data = new JSObject();
        data.put("stage", stage);
        data.put("message", message);
        notifyListeners("progress", data);
    }

    private void finishWithText(Session s, String text) {
        if (s.finished) return;
        String safeText = text == null ? "" : text;
        if (safeText.length() > MAX_TEXT_CHARS) {
            safeText = safeText.substring(0, MAX_TEXT_CHARS);
        }
        String finalUrl = s.webView != null ? s.webView.getUrl() : null;
        JSObject result = new JSObject();
        result.put("text", safeText);
        // html é só o texto escapado dentro de <pre>: o parser JS lê
        // o texto concatenado das abas e nada do HTML da página é
        // repassado (sem scripts, sem duplicar itens).
        result.put("html", "<pre>" + escapeHtml(safeText) + "</pre>");
        result.put("url", sanitizeUrl(finalUrl, s.initialUrl));
        result.put("source", "webview");
        cleanup(s);
        s.call.resolve(result);
    }

    private void finishWithError(Session s, String message, String code) {
        if (s.finished) return;
        cleanup(s);
        s.call.reject(message, code);
    }

    /** Idempotente: para o polling, destrói WebView/diálogo e limpa
     *  os cookies da sessão. Não toca nos dados do app. */
    private void cleanup(Session s) {
        if (s.finished) return;
        s.finished = true;
        synchronized (this) {
            if (session == s) session = null;
        }
        s.handler.removeCallbacksAndMessages(null);
        try {
            if (s.webView != null) {
                s.webView.stopLoading();
                s.webView.clearCache(true);
                s.webView.clearHistory();
                s.webView.clearFormData();
                ViewGroup parent = (ViewGroup) s.webView.getParent();
                if (parent != null) parent.removeView(s.webView);
                s.webView.removeAllViews();
                s.webView.destroy();
                s.webView = null;
            }
        } catch (Exception ignored) {
            // Limpeza nunca pode travar o encerramento da consulta.
        }
        try {
            if (s.dialog != null && s.dialog.isShowing()) {
                s.dialog.dismiss();
            }
            s.dialog = null;
        } catch (Exception ignored) {
        }
        clearSessionCookies(null);
    }

    private static String escapeHtml(String text) {
        return text.replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;");
    }

    private static String normalize(String text) {
        if (text == null) return "";
        String stripped = Normalizer.normalize(text, Normalizer.Form.NFD)
            .replaceAll("\\p{M}+", "");
        return stripped.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ").trim();
    }

    // ------------------------------------------------------------------
    // Máquina de estados (polling com evaluateJavascript)
    // ------------------------------------------------------------------

    private void scheduleTick(Session s, long delayMs) {
        if (s.finished) return;
        // Uma cadeia de sondagem só: o botão manual também agenda
        // tick, e duas cadeias clicariam nas abas em dobro.
        if (s.tickRunnable != null) {
            s.handler.removeCallbacks(s.tickRunnable);
        }
        s.tickRunnable = () -> tick(s);
        s.handler.postDelayed(s.tickRunnable, delayMs);
    }

    private void tick(Session s) {
        if (s.finished) return;
        long now = System.currentTimeMillis();

        if (now >= s.deadlineMs) {
            if (s.captchaActive) {
                finishWithError(s,
                    "Etapa: " + stageLabel(s) + " — a verificação de segurança "
                        + "(captcha) não foi concluída a tempo. Tente de novo e "
                        + "resolva a verificação na janelinha, ou cancele.",
                    "CAPTCHA_TIMEOUT");
            } else {
                finishWithError(s,
                    "Etapa: " + stageLabel(s) + " — a consulta na SEFAZ demorou "
                        + "demais e foi interrompida nesta etapa. Tente de novo; "
                        + "se a nota aparecer na tela, toque em \"Já estou vendo "
                        + "os itens — ler agora\".",
                    "TIMEOUT");
            }
            return;
        }

        // Na leitura das abas o comando varia (clicar aba / extrair);
        // nos demais estados é só sondar a página.
        if (s.state == State.READING) {
            tickReading(s, now);
            return;
        }
        runScript(s, "probe", "", probe -> handleProbe(s, probe));
    }

    private void enterState(Session s, State next) {
        if (s.state != next) {
            s.state = next;
            s.stateSinceMs = System.currentTimeMillis();
            s.terminalErrorSeen = 0;
        }
    }

    /** Nome da etapa atual em linguagem simples, para a mensagem
     *  de falha dizer exatamente onde parou. */
    private String stageLabel(Session s) {
        switch (s.state) {
            case OPENING: return "abrir a consulta";
            case CONSULTING: return "consultar a nota";
            case WAIT_TABS: return "exibir em abas";
            case READING: return "ler os itens";
            case MANUAL_WAIT: return s.manualHintStage;
            default: return "consultar a nota";
        }
    }

    /**
     * A página carregou, mas a automação não avançou nesta etapa.
     * Em vez de fechar sem trazer nada (o defeito relatado na
     * v2.4.3), a janela fica aberta: a pessoa deixa os itens
     * visíveis na página e toca em "Já estou vendo os itens — ler
     * agora". A sondagem continua e, se as abas aparecerem, a
     * leitura retoma sozinha. O prazo total continua valendo.
     */
    private void enterManualWait(Session s, String stage, String detail) {
        s.manualHintStage = stage;
        enterState(s, State.MANUAL_WAIT);
        emitProgress(s, "manual",
            "Etapa: " + stage + " — " + detail
            + " Se você está vendo os itens na página, toque no botão verde "
            + "\"Já estou vendo os itens — ler agora\". Se não, toque em "
            + "\"Exibir em abas\" e na aba \"Produtos e Serviços\" na página "
            + "e depois no botão verde. Ou cancele.");
    }

    /**
     * Leitura manual acionada pelo botão verde: extrai do estado
     * atual da página. Se as abas estão lá, percorre as abas; se só
     * o "Exibir em abas", clica nele; se os itens já estão visíveis
     * no texto, devolve o texto; se o conteúdo está num iframe de
     * outra origem, abre esse conteúdo direto no quadro principal
     * (a consulta recomeça lá, onde a automação enxerga tudo). Se
     * nada disso der, a janela continua aberta com a orientação —
     * nunca fecha sem dizer nada.
     */
    private void manualRead(Session s) {
        if (s.finished) return;
        if (s.state == State.READING) {
            setStatus(s, "Já estou lendo as abas da nota…");
            return;
        }
        setStatus(s, "Lendo os itens da tela…");
        runScript(s, "probe", "", probe -> {
            if (s.finished) return;
            long now = System.currentTimeMillis();
            boolean hasTabs = probe != null && probe.optJSONArray("tabs") != null
                && probe.optJSONArray("tabs").length() >= 2;
            boolean hasExibir = probe != null && probe.optBoolean("hasExibir");
            if (hasTabs) {
                leaveCaptcha(s, now);
                startReading(s);
                scheduleTick(s, 300);
                return;
            }
            if (hasExibir) {
                leaveCaptcha(s, now);
                clickExibir(s, now);
                scheduleTick(s, POLL_MS);
                return;
            }
            runScript(s, "extract", "alt", result -> {
                if (s.finished) return;
                String text = result == null ? "" : result.optString("text", "");
                String alt = result == null ? "" : result.optString("altText", "");
                String joined = joinWithoutDuplicate(text, alt);
                String normalized = normalize(joined);
                if (normalized.contains("descricao")
                        && (normalized.contains("qtd")
                            || normalized.contains("quantidade"))) {
                    finishWithText(s, joined);
                    return;
                }
                // Conteúdo preso num iframe de outra origem: abre
                // direto no quadro principal e a automação refaz a
                // consulta onde consegue enxergar formulário e abas.
                String frameUrl = pickCrossOriginFrameUrl(probe);
                if (frameUrl != null && s.frameNavigations < MAX_FRAME_NAVIGATIONS
                        && !s.visitedFrameUrls.contains(frameUrl)) {
                    navigateToFrameContent(s, frameUrl);
                    return;
                }
                enterManualWait(s, stageLabel(s),
                    "ainda não vi os itens nesta tela.");
            });
        });
    }

    /**
     * Escolhe o iframe de outra origem que é o conteúdo principal
     * da consulta: https em .gov.br oficial, grande na tela, o
     * maior deles. Devolve null se não houver candidato. A URL só
     * é usada para navegar na própria janelinha; nunca vai a log
     * nem de volta para o app (finishWithText saneia a URL final).
     */
    private String pickCrossOriginFrameUrl(JSONObject probe) {
        if (probe == null) return null;
        JSONArray frames = probe.optJSONArray("frames");
        if (frames == null) return null;
        String best = null;
        double bestArea = 0;
        for (int i = 0; i < frames.length(); i++) {
            JSONObject frame = frames.optJSONObject(i);
            if (frame == null || !frame.optBoolean("cross")) continue;
            String src = frame.optString("src", "");
            if (!isAllowedInitialUrl(src)) continue;
            double w = frame.optDouble("w", 0);
            double h = frame.optDouble("h", 0);
            if (w < 200 || h < 200) continue;
            double area = w * h;
            if (area > bestArea) {
                bestArea = area;
                best = src;
            }
        }
        return best;
    }

    private void navigateToFrameContent(Session s, String frameUrl) {
        s.frameNavigations++;
        s.visitedFrameUrls.add(frameUrl);
        s.crossFrameSeen = 0;
        s.formFirstSeenMs = 0;
        enterState(s, State.OPENING);
        emitProgress(s, "opening",
            "Abrindo o conteúdo da consulta direto, para conseguir ler os itens…");
        if (s.webView != null) {
            s.webView.loadUrl(frameUrl);
        }
        scheduleTick(s, 1_200);
    }

    /** Tempo no estado atual, descontando o tempo parado no captcha. */
    private long stateElapsedMs(Session s, long now) {
        long captchaMs = s.captchaTotalMs;
        if (s.captchaActive && s.captchaSinceMs > 0) {
            captchaMs += now - s.captchaSinceMs;
        }
        return Math.max(0, now - s.stateSinceMs - captchaMs);
    }

    private void handleProbe(Session s, JSONObject probe) {
        if (s.finished) return;
        long now = System.currentTimeMillis();
        if (probe == null || probe.has("error")) {
            // Sondagem sem resposta: na v2.4.3 isso reagendava para
            // sempre, até o prazo total fechar tudo sem explicação.
            // Agora tem limite próprio e falha dizendo a etapa.
            s.nullProbes++;
            if (s.nullProbes >= MAX_NULL_PROBES) {
                if (s.mainFrameLoaded && s.state != State.MANUAL_WAIT) {
                    s.nullProbes = 0;
                    enterManualWait(s, stageLabel(s),
                        "a página carregou, mas não respondeu à leitura automática.");
                } else if (s.state == State.MANUAL_WAIT) {
                    // Na espera manual quem manda é o botão verde e
                    // o prazo total; só zera o contador.
                    s.nullProbes = 0;
                } else {
                    finishWithError(s,
                        "Etapa: " + stageLabel(s) + " — a página da SEFAZ não "
                            + "respondeu à leitura automática"
                            + (s.mainFrameHttpError != 0
                                ? " (erro " + s.mainFrameHttpError + ")" : "")
                            + ". Confira a internet e tente de novo.",
                        "WEBVIEW_ERROR");
                    return;
                }
            }
            scheduleTick(s, POLL_MS);
            return;
        }
        s.nullProbes = 0;

        boolean hasTabs = probe.optJSONArray("tabs") != null
            && probe.optJSONArray("tabs").length() >= 2;
        boolean hasExibir = probe.optBoolean("hasExibir");
        boolean hasForm = probe.optBoolean("hasField") && probe.optBoolean("hasConsultar");
        boolean captcha = probe.optBoolean("captcha");
        boolean processing = probe.optBoolean("processing");

        // Resultado já visível tem prioridade sobre captcha residual:
        // se as abas ou o "Exibir em abas" apareceram, a verificação
        // já passou, mesmo que algum quadro do reCAPTCHA ainda exista.
        if (hasTabs) {
            leaveCaptcha(s, now);
            startReading(s);
            scheduleTick(s, 300);
            return;
        }
        if (hasExibir && s.state != State.WAIT_TABS) {
            leaveCaptcha(s, now);
            clickExibir(s, now);
            scheduleTick(s, POLL_MS);
            return;
        }

        // Conteúdo principal preso num iframe de outra origem: o
        // script do quadro principal não lê nem clica lá dentro, e
        // era assim que a nota aparecia sem nada chegar ao app.
        // Antes de qualquer clique de consulta, navega o quadro
        // principal direto para esse conteúdo oficial (.gov.br),
        // onde formulário, botões e abas ficam na mesma origem.
        // Exige duas sondagens seguidas para não reagir a iframe
        // transitório, e nunca repete o mesmo endereço.
        if (s.state == State.OPENING && s.consultClicks == 0
                && !hasForm && !hasExibir && !hasTabs && !captcha) {
            String frameUrl = pickCrossOriginFrameUrl(probe);
            if (frameUrl != null && s.frameNavigations < MAX_FRAME_NAVIGATIONS
                    && !s.visitedFrameUrls.contains(frameUrl)) {
                s.crossFrameSeen++;
                if (s.crossFrameSeen >= 2) {
                    navigateToFrameContent(s, frameUrl);
                    return;
                }
                scheduleTick(s, POLL_MS);
                return;
            }
            s.crossFrameSeen = 0;
        }

        if (captcha) {
            if (!s.captchaActive) {
                s.captchaActive = true;
                s.captchaSinceMs = now;
            }
            emitProgress(s, "captcha",
                "A SEFAZ pediu uma verificação de segurança. Resolva na janelinha ou toque em Cancelar.");
            scheduleTick(s, POLL_MS);
            return;
        }
        leaveCaptcha(s, now);

        // Erros que a própria página mostra (sessão expirada, nota
        // não encontrada, chave inválida, bloqueio...). Exige duas
        // sondagens seguidas para não reagir a texto transitório.
        String alertNorm = normalize(s.lastAlert);
        boolean alertTerminal = !alertNorm.isEmpty()
            && now - s.lastAlertMs > 1_500
            && (alertNorm.contains("nao encontrada") || alertNorm.contains("nao localizado")
                || alertNorm.contains("chave") && alertNorm.contains("invalid")
                || alertNorm.contains("sessao expirada") || alertNorm.contains("cancelada"));
        boolean sessionExpired = probe.optBoolean("sessionExpired")
            || alertNorm.contains("sessao expirada");
        // Com o formulário ainda na tela (abertura), palavras como
        // "cancelada" podem vir de menu/ajuda da casca do ATF: só
        // contam como resultado depois da consulta ou via alerta.
        boolean shellTextOnly = hasForm && s.state == State.OPENING && !alertTerminal;
        boolean terminalMessage = probe.optBoolean("invalidKeyMsg")
            || probe.optBoolean("blockedMsg")
            || (!shellTextOnly && (probe.optBoolean("notFound")
                || probe.optBoolean("cancelledMsg")))
            || alertTerminal;

        if ((sessionExpired || terminalMessage) && !hasExibir
                && s.state != State.MANUAL_WAIT) {
            s.terminalErrorSeen++;
            if (s.terminalErrorSeen >= 2) {
                if (sessionExpired && s.sessionReloads < MAX_SESSION_RELOADS
                        && s.state != State.WAIT_TABS) {
                    s.sessionReloads++;
                    s.terminalErrorSeen = 0;
                    s.formFirstSeenMs = 0;
                    s.lastAlert = "";
                    enterState(s, State.OPENING);
                    emitProgress(s, "opening", "A sessão da SEFAZ expirou. Abrindo de novo…");
                    clearSessionCookies(() -> {
                        if (!s.finished && s.webView != null) {
                            s.webView.loadUrl(s.initialUrl);
                        }
                    });
                    scheduleTick(s, 1_500);
                    return;
                }
                // Devolve o texto da página para o parser/mensagem
                // que o JS já sabe mostrar (não encontrada etc.).
                extractAndFinish(s);
                return;
            }
            scheduleTick(s, POLL_MS);
            return;
        }
        s.terminalErrorSeen = 0;

        switch (s.state) {
            case OPENING: {
                emitProgress(s, "opening", "Abrindo a SEFAZ…");
                if (hasForm && !probe.optBoolean("consultarDisabled")) {
                    // Espera o formulário estabilizar (scripts e
                    // reCAPTCHA invisível carregando) antes de clicar.
                    if (s.formFirstSeenMs == 0) {
                        s.formFirstSeenMs = now;
                    } else if (now - s.formFirstSeenMs >= 900) {
                        consult(s, now);
                    }
                } else if (stateElapsedMs(s, now) > OPENING_SOFT_LIMIT_MS) {
                    if (!s.mainFrameLoaded) {
                        finishWithError(s,
                            "Etapa: abrir a consulta — a página da SEFAZ não carregou"
                                + (s.mainFrameHttpError != 0
                                    ? " (erro " + s.mainFrameHttpError + ")" : "")
                                + ". Confira a internet e tente de novo.",
                            "WEBVIEW_ERROR");
                        return;
                    }
                    enterManualWait(s, "abrir a consulta",
                        "a página abriu, mas não achei o formulário de consulta sozinho.");
                }
                break;
            }
            case CONSULTING: {
                emitProgress(s, "consulting",
                    processing ? "Consultando a nota na SEFAZ…" : "Consultando a nota…");
                boolean backToForm = hasForm && !processing
                    && !probe.optBoolean("consultarDisabled")
                    && now - s.lastConsultClickMs > MIN_MS_BETWEEN_CONSULT_CLICKS;
                if (backToForm) {
                    if (s.consultClicks < MAX_CONSULT_CLICKS) {
                        // Voltou ao formulário (ex.: depois do captcha
                        // resolvido): preenche e consulta de novo,
                        // no máximo algumas vezes.
                        consult(s, now);
                    } else {
                        // Tentativas esgotadas: devolve o texto da
                        // página (mensagem da SEFAZ, se houver).
                        extractAndFinish(s);
                        return;
                    }
                } else if (stateElapsedMs(s, now) > CONSULTING_SOFT_LIMIT_MS) {
                    enterManualWait(s, "consultar a nota",
                        "consultei, mas o resultado não apareceu para mim.");
                }
                break;
            }
            case WAIT_TABS: {
                emitProgress(s, "reading", "Lendo os itens da nota…");
                if (hasExibir && now - s.lastExibirClickMs > 5_000
                        && s.exibirClicks < MAX_EXIBIR_CLICKS) {
                    clickExibir(s, now);
                } else if (stateElapsedMs(s, now) > WAIT_TABS_SOFT_LIMIT_MS) {
                    // Sem abas: se o texto já traz os itens, aproveita;
                    // senão a janela fica aberta para a leitura manual
                    // em vez de fechar sem trazer nada.
                    runScript(s, "extract", "alt", result -> {
                        String text = result == null ? "" : result.optString("text", "");
                        String alt = result == null ? "" : result.optString("altText", "");
                        String joined = joinWithoutDuplicate(text, alt);
                        if (normalize(joined).contains("descricao")) {
                            finishWithText(s, joined);
                        } else {
                            enterManualWait(s, "exibir em abas",
                                "a nota abriu, mas as abas com os itens não apareceram para mim.");
                            scheduleTick(s, POLL_MS);
                        }
                    });
                    return;
                }
                break;
            }
            case MANUAL_WAIT: {
                // Sondagem continua: abas ou "Exibir em abas" que
                // aparecerem retomam a leitura sozinhos (tratado no
                // topo). Aqui só mantém a orientação na tela.
                break;
            }
            default:
                break;
        }
        scheduleTick(s, POLL_MS);
    }

    private void leaveCaptcha(Session s, long now) {
        if (s.captchaActive) {
            s.captchaActive = false;
            if (s.captchaSinceMs > 0) {
                s.captchaTotalMs += now - s.captchaSinceMs;
                s.captchaSinceMs = 0;
            }
        }
    }

    private void consult(Session s, long now) {
        s.consultClicks++;
        s.lastConsultClickMs = now;
        enterState(s, State.CONSULTING);
        emitProgress(s, "consulting", "Consultando a nota…");
        runScript(s, "fillConsult", s.key, result -> {
            // Nada aqui é registrado (a chave não vai a log). Se o
            // clique não pegou, libera a próxima tentativa já na
            // sondagem seguinte em vez de esperar o intervalo todo.
            if (s.finished) return;
            boolean clicked = result != null && result.optBoolean("clicked");
            if (!clicked && s.consultClicks < MAX_CONSULT_CLICKS) {
                s.lastConsultClickMs = System.currentTimeMillis()
                    - MIN_MS_BETWEEN_CONSULT_CLICKS;
                emitProgress(s, "consulting",
                    "Não achei o botão Consultar ainda. Tentando de novo…");
            }
        });
    }

    private void clickExibir(Session s, long now) {
        s.exibirClicks++;
        s.lastExibirClickMs = now;
        enterState(s, State.WAIT_TABS);
        emitProgress(s, "reading", "Lendo os itens da nota…");
        runScript(s, "clickText", "Exibir em abas", result -> {
            if (s.finished) return;
            boolean clicked = result != null && result.optBoolean("clicked");
            if (!clicked && s.exibirClicks < MAX_EXIBIR_CLICKS) {
                s.lastExibirClickMs = System.currentTimeMillis() - 5_000L;
                emitProgress(s, "reading",
                    "Não achei o botão \"Exibir em abas\" ainda. Tentando de novo…");
            }
        });
    }

    private void extractAndFinish(Session s) {
        runScript(s, "extract", "alt", result -> {
            String text = result == null ? "" : result.optString("text", "");
            String alt = result == null ? "" : result.optString("altText", "");
            if (text.trim().length() < 40 && alt.trim().length() > text.trim().length()) {
                text = alt;
            }
            if (text.trim().isEmpty()) {
                enterManualWait(s, stageLabel(s),
                    "a SEFAZ respondeu, mas não consegui ler o resultado sozinho.");
                scheduleTick(s, POLL_MS);
            } else {
                finishWithText(s, text);
            }
        });
    }

    // ------------------------------------------------------------------
    // Leitura das abas
    // ------------------------------------------------------------------

    private void startReading(Session s) {
        enterState(s, State.READING);
        s.tabIndex = 0;
        s.tabClicked = false;
        s.lastSnapshotCandidate = null;
        s.stablePolls = 0;
        // Relendo (ex.: botão verde depois de uma leitura que não
        // fechou): snapshots da tentativa anterior não podem se
        // somar aos novos — era um caminho para item duplicado.
        s.snapshots.clear();
        s.snapshotLabels.clear();
        s.produtosMissing = false;
        emitProgress(s, "reading", "Lendo os itens da nota…");
    }

    private void tickReading(Session s, long now) {
        if (s.tabIndex >= TAB_ORDER.length) {
            finishReading(s);
            return;
        }
        String tab = TAB_ORDER[s.tabIndex];
        emitProgress(s, "reading", "Lendo a aba " + tab + "…");

        if (!s.tabClicked) {
            runScript(s, "clickText", tab, result -> {
                if (s.finished) return;
                boolean clicked = result != null && result.optBoolean("clicked");
                JSONArray tabs = result == null ? null : result.optJSONArray("tabs");
                boolean present = false;
                if (tabs != null) {
                    for (int i = 0; i < tabs.length(); i++) {
                        if (tab.equals(tabs.optString(i))) present = true;
                    }
                }
                if (!clicked && !present) {
                    if (tab.equals("Produtos e Serviços")) s.produtosMissing = true;
                    advanceTab(s);
                } else {
                    // Mesmo se o clique "não pegou" (aba já ativa),
                    // extrai o painel visível do mesmo jeito.
                    s.tabClicked = true;
                    s.tabClickMs = System.currentTimeMillis();
                    s.lastSnapshotCandidate = null;
                    s.stablePolls = 0;
                }
                scheduleTick(s, 450);
            });
            return;
        }

        boolean wantAlt = tab.equals("Produtos e Serviços");
        runScript(s, "extract", wantAlt ? "alt" : "", result -> {
            if (s.finished) return;
            long after = System.currentTimeMillis();
            String text = result == null ? "" : result.optString("text", "");
            String alt = result == null ? "" : result.optString("altText", "");
            // Cartões de itens recolhidos podem não entrar no
            // innerText visível; nesse caso usa o texto completo
            // (sem script/style) só nesta aba.
            if (wantAlt && !normalize(text).contains("descricao")
                    && normalize(alt).contains("descricao")) {
                text = text + "\n" + alt;
            }
            if (snapshotFingerprint(text).equals(s.lastSnapshotCandidate)) {
                s.stablePolls++;
            } else {
                s.lastSnapshotCandidate = snapshotFingerprint(text);
                s.stablePolls = 0;
            }
            boolean settled = after - s.tabClickMs >= 1_200 && s.stablePolls >= 1;
            boolean tabTimeout = after - s.tabClickMs > 5_000;
            if (settled || tabTimeout) {
                addSnapshot(s, tab, text);
                advanceTab(s);
            }
            scheduleTick(s, 450);
        });
    }

    /** Impressão do snapshot sem o contador/relógio da casca ATF,
     *  que muda a cada segundo e impediria a leitura de estabilizar. */
    private static String snapshotFingerprint(String text) {
        if (text == null) return "";
        StringBuilder out = new StringBuilder();
        for (String line : text.split("\\n")) {
            String n = normalize(line);
            if (n.contains("sessao expira") || n.contains("expira em")
                    || n.matches(".*\\b\\d{1,2} min \\d{1,2}( seg)?\\b.*")
                    || n.matches(".*\\b\\d{2}/\\d{2}/\\d{4} \\d{2}:\\d{2}:\\d{2}\\b.*")) {
                continue;
            }
            out.append(n).append('\n');
        }
        return out.toString();
    }

    private void advanceTab(Session s) {
        s.tabIndex++;
        s.tabClicked = false;
        s.lastSnapshotCandidate = null;
        s.stablePolls = 0;
    }

    /**
     * Guarda o snapshot da aba sem duplicar. v2.4.5: a comparação é
     * pela IMPRESSÃO do snapshot (sem contador/relógio da sessão),
     * não pelo texto cru. Na nota real de R$ 16,42 cada aba devolveu
     * o texto inteiro da página e o contador da sessão mudava a cada
     * leitura, então a trava antiga (contenção do texto cru) nunca
     * casava: entraram 5 cópias do painel, 15 itens, R$ 82,10. Se a
     * impressão nova já está contida no acumulado (ou é igual à de
     * um snapshot guardado), ela é ignorada — itens nunca entram
     * duas vezes pela mesma página relida em outra aba.
     */
    private void addSnapshot(Session s, String tab, String text) {
        if (text == null || text.trim().isEmpty()) return;
        String fingerprintNew = snapshotFingerprint(text).trim();
        if (fingerprintNew.isEmpty()) return;
        StringBuilder accumulated = new StringBuilder();
        for (String snapshot : s.snapshots) {
            accumulated.append(snapshotFingerprint(snapshot)).append('\n');
        }
        if (accumulated.toString().contains(fingerprintNew)) return;
        s.snapshots.add(text.trim());
        s.snapshotLabels.add(tab);
    }

    /**
     * Junta texto visível + texto completo sem duplicar painel: se
     * um já contém o outro (pela impressão, sem contador), vale só
     * o maior. Usado na leitura manual e no estouro da espera das
     * abas, que antes concatenavam os dois e duplicavam os itens.
     */
    private static String joinWithoutDuplicate(String text, String alt) {
        String a = text == null ? "" : text.trim();
        String b = alt == null ? "" : alt.trim();
        if (a.isEmpty()) return b;
        if (b.isEmpty()) return a;
        String fa = snapshotFingerprint(a).trim();
        String fb = snapshotFingerprint(b).trim();
        if (!fa.isEmpty() && fb.contains(fa)) return b;
        if (!fb.isEmpty() && fa.contains(fb)) return a;
        return a + "\n" + b;
    }

    private void finishReading(Session s) {
        StringBuilder joined = new StringBuilder();
        for (int i = 0; i < s.snapshots.size(); i++) {
            if (i > 0) joined.append("\n\n");
            joined.append("--- ").append(s.snapshotLabels.get(i)).append(" ---\n");
            joined.append(s.snapshots.get(i));
        }
        String text = joined.toString();
        String normalized = normalize(text);
        boolean hasItems = normalized.contains("descricao")
            && (normalized.contains("qtd") || normalized.contains("quantidade"));
        if (hasItems) {
            finishWithText(s, text);
        } else if (!s.produtosMissing && text.trim().length() > 200) {
            // Abas lidas, mas sem itens reconhecíveis: devolve o
            // texto para o parser decidir/mostrar a mensagem dele.
            finishWithText(s, text);
        } else {
            // Não fecha sem trazer nada: fica aberto para ele deixar
            // a aba Produtos e Serviços visível e tocar no botão
            // verde. Limpa os snapshots para a próxima leitura não
            // misturar texto velho.
            s.snapshots.clear();
            s.snapshotLabels.clear();
            s.produtosMissing = false;
            enterManualWait(s, "ler os itens",
                "percorri as abas, mas não encontrei os itens da nota.");
            scheduleTick(s, POLL_MS);
        }
    }

    // ------------------------------------------------------------------
    // Ponte com o script de automação
    // ------------------------------------------------------------------

    private interface ScriptCallback {
        void onResult(JSONObject result);
    }

    private void runScript(Session s, String command, String argument, ScriptCallback callback) {
        if (s.finished || s.webView == null) {
            callback.onResult(null);
            return;
        }
        String script = AUTOMATION_SCRIPT
            .replace("__CMD__", JSONObject.quote(command))
            .replace("__ARG__", JSONObject.quote(argument == null ? "" : argument));
        try {
            s.webView.evaluateJavascript(script, new ValueCallback<String>() {
                @Override
                public void onReceiveValue(String value) {
                    JSONObject parsed = null;
                    try {
                        if (value != null && !"null".equals(value)) {
                            Object decoded = new JSONTokener(value).nextValue();
                            if (decoded instanceof String) {
                                parsed = new JSONObject((String) decoded);
                            }
                        }
                    } catch (Exception ignored) {
                        parsed = null;
                    }
                    callback.onResult(parsed);
                }
            });
        } catch (Exception e) {
            callback.onResult(null);
        }
    }

    // ------------------------------------------------------------------
    // Script de automação executado na página (frame principal,
    // atravessando iframes da mesma origem e relatando os de outra
    // origem para o plugin navegar direto ao conteúdo oficial).
    // Comandos: probe, fillConsult (arg = chave), clickText
    // (arg = rótulo do botão/aba), extract (arg = "alt" para
    // incluir o texto completo).
    // Nunca devolve o valor do campo da chave, só a quantidade de
    // dígitos; nada aqui é registrado em log.
    // ------------------------------------------------------------------

    private static final String AUTOMATION_SCRIPT = """
        (function (cmd, arg) {
          try {
            var TAB_LABELS = ['NFC-e', 'Emitente', 'Destinatário',
              'Produtos e Serviços', 'Totais', 'Transporte', 'Cobrança',
              'Informações Adicionais'];

            function norm(s) {
              return String(s == null ? '' : s).normalize('NFD')
                .replace(/[\\u0300-\\u036f]/g, '').toLowerCase()
                .replace(/\\s+/g, ' ').trim();
            }
            function normExact(s) {
              return norm(s).replace(/^[^a-z0-9]+/, '').replace(/[^a-z0-9]+$/, '');
            }
            function digits(s) { return String(s == null ? '' : s).replace(/\\D/g, ''); }

            // Coleta os documentos alcançáveis (mesma origem) e
            // RELATA os iframes de outra origem em vez de descartá-
            // los em silêncio: é esse relato que permite ao plugin
            // navegar o quadro principal direto para o conteúdo
            // oficial quando a casca ATF embute a consulta em outro
            // subdomínio. Só endereço https .gov.br vai inteiro (para
            // a navegação na própria janelinha); qualquer outro vai
            // só com host/caminho, sem consulta.
            function collect(win, depth, out, framesOut) {
              if (!win || depth > 5) return;
              var doc;
              try { doc = win.document; } catch (e) { return; }
              if (!doc || !doc.documentElement) return;
              // Mesmo documento alcançado por dois quadros (cópia
              // oculta/clone da casca) entra uma vez só: reler o
              // mesmo painel multiplicava os itens da nota.
              for (var oi = 0; oi < out.length; oi++) {
                if (out[oi].doc === doc) return;
              }
              out.push({ win: win, doc: doc });
              var frames = [];
              try { frames = doc.querySelectorAll('iframe,frame'); } catch (e) { }
              for (var i = 0; i < frames.length; i++) {
                var el = frames[i];
                var src = '';
                try { src = String(el.src || el.getAttribute('src') || ''); } catch (e) { }
                var rect = { width: 0, height: 0 };
                try { rect = el.getBoundingClientRect(); } catch (e) { }
                var info = {
                  cross: false, w: Math.round(rect.width || 0),
                  h: Math.round(rect.height || 0), src: '', host: '', path: ''
                };
                try {
                  var u = new URL(src, win.location.href);
                  info.host = u.hostname;
                  info.path = u.pathname;
                  if (u.protocol === 'https:'
                      && (u.hostname === 'gov.br'
                        || /\\.gov\\.br$/.test(u.hostname))) {
                    info.src = u.href;
                  }
                } catch (e) { }
                var childWin = null, reachable = false;
                try {
                  childWin = el.contentWindow;
                  reachable = !!(childWin && childWin.document
                    && childWin.document.documentElement);
                } catch (e) { reachable = false; }
                if (reachable) {
                  framesOut.push(info);
                  collect(childWin, depth + 1, out, framesOut);
                } else {
                  info.cross = true;
                  framesOut.push(info);
                }
              }
            }

            function visible(el) {
              try {
                if (!el || !el.getBoundingClientRect) return false;
                var r = el.getBoundingClientRect();
                if (r.width < 2 || r.height < 2) return false;
                var node = el;
                while (node && node.nodeType === 1) {
                  var view = node.ownerDocument && node.ownerDocument.defaultView;
                  if (!view) return false;
                  var st = view.getComputedStyle(node);
                  if (st.display === 'none' || st.visibility === 'hidden'
                      || parseFloat(st.opacity || '1') === 0) return false;
                  node = node.parentElement;
                }
                return true;
              } catch (e) { return false; }
            }

            function elText(el) {
              var tag = (el.tagName || '').toLowerCase();
              if (tag === 'input') return el.value || '';
              return el.innerText || el.textContent || '';
            }

            // Todos os textos pelos quais um botão/aba pode se
            // apresentar: texto visível, valor, alt (botão-imagem),
            // title e aria-label.
            function labelTexts(el) {
              var texts = [elText(el)];
              try {
                if (el.getAttribute) {
                  texts.push(el.getAttribute('alt') || '');
                  texts.push(el.getAttribute('title') || '');
                  texts.push(el.getAttribute('aria-label') || '');
                }
              } catch (e) { }
              return texts;
            }

            // Escondido de verdade (display/visibility na cadeia)?
            // Opacidade e tamanho zero viram penalidade de placar,
            // não rejeição: a casca antiga pode montar o botão com
            // medidas estranhas e ele continua clicável.
            function hardHidden(el) {
              try {
                var node = el;
                while (node && node.nodeType === 1) {
                  var view = node.ownerDocument && node.ownerDocument.defaultView;
                  if (!view) return true;
                  var st = view.getComputedStyle(node);
                  if (st.display === 'none' || st.visibility === 'hidden'
                      || st.visibility === 'collapse') return true;
                  node = node.parentElement;
                }
                return false;
              } catch (e) { return false; }
            }

            function isDisabled(el) {
              if (el.disabled === true) return true;
              if ((el.getAttribute && el.getAttribute('aria-disabled')) === 'true') return true;
              var cls = ' ' + String(el.className || '') + ' ';
              return cls.indexOf(' disabled ') >= 0;
            }

            // Busca tolerante de botão/aba pelo rótulo: texto
            // normalizado (sem acento/caixa/pontuação das pontas),
            // aceitando o rótulo exato, o rótulo no começo seguido
            // de enfeite ("Consultar »", "Exibir em abas (detalhes)")
            // e, em elemento clicável, o rótulo como frase inteira
            // dentro de um texto curto. "Consultar" continua sem
            // casar com "Nova Consulta" (o rótulo precisa começar o
            // texto ou ser frase separada, nunca pedaço de palavra).
            function labelMatch(text, target) {
              var t = normExact(text);
              if (!t || !target) return 0;
              if (t === target) return 100;
              if (t.indexOf(target) === 0) {
                var rest = t.slice(target.length);
                if (/^[^a-z0-9]/.test(rest) && rest.length <= 24) return 80;
                return 0;
              }
              var idx = t.indexOf(' ' + target + ' ');
              if (idx >= 0 && t.length <= target.length + 24) return 60;
              if (t.slice(-(target.length + 1)) === ' ' + target
                  && t.length <= target.length + 24) return 60;
              return 0;
            }

            function findLabel(docs, label) {
              var target = normExact(label);
              var best = null, bestScore = -1000;
              var selector = 'a,button,input,li,div,span,td,th,label,'
                + '[role=tab],[role=button],[onclick]';
              for (var d = 0; d < docs.length; d++) {
                var els = [];
                try { els = docs[d].doc.querySelectorAll(selector); } catch (e) { }
                for (var i = 0; i < els.length; i++) {
                  var el = els[i];
                  if (hardHidden(el)) continue;
                  var tag = (el.tagName || '').toLowerCase();
                  var role = el.getAttribute && el.getAttribute('role');
                  var clickable = tag === 'button' || tag === 'a'
                    || tag === 'input' || role === 'tab' || role === 'button'
                    || !!(el.getAttribute && el.getAttribute('onclick'));
                  var match = 0;
                  var texts = labelTexts(el);
                  for (var k = 0; k < texts.length; k++) {
                    var m = labelMatch(texts[k], target);
                    // Frase dentro do texto só vale em clicável:
                    // num div comum isso casaria o painel inteiro.
                    if (m === 60 && !clickable) m = 0;
                    if (m > match) match = m;
                  }
                  if (!match) continue;
                  var score = match;
                  if (tag === 'button' || tag === 'a' || tag === 'input') score += 30;
                  if (role === 'tab' || role === 'button') score += 25;
                  if (tag === 'li') score += 10;
                  try {
                    var anc = el.parentElement, hops = 0;
                    while (anc && hops < 5) {
                      var arole = anc.getAttribute && anc.getAttribute('role');
                      var acls = norm(anc.className || '');
                      var atag = (anc.tagName || '').toLowerCase();
                      if (arole === 'tablist' || atag === 'nav' || atag === 'ul'
                          || acls.indexOf('tab') >= 0 || acls.indexOf('aba') >= 0) {
                        score += 20;
                        break;
                      }
                      anc = anc.parentElement;
                      hops++;
                    }
                  } catch (e) { }
                  if (el.getAttribute && el.getAttribute('onclick')) score += 15;
                  try {
                    var view = el.ownerDocument.defaultView;
                    if (view.getComputedStyle(el).cursor === 'pointer') score += 10;
                  } catch (e) { }
                  try { score -= Math.min(20, el.querySelectorAll('*').length); } catch (e) { }
                  var r = { width: 0, height: 0 };
                  try { r = el.getBoundingClientRect(); } catch (e) { }
                  if (r.width < 2 || r.height < 2) {
                    // Sem medida: só continua candidato se for
                    // clicável de verdade e o rótulo for exato.
                    if (!clickable || match < 100) continue;
                    score -= 40;
                  } else {
                    score -= Math.min(10, (r.width * r.height) / 50000);
                  }
                  if (isDisabled(el)) score -= 100;
                  if (score > bestScore) {
                    bestScore = score;
                    best = { el: el, win: docs[d].win, doc: docs[d].doc };
                  }
                }
              }
              return best;
            }

            function fieldLabel(el) {
              var lab = '';
              try {
                if (el.labels && el.labels.length) lab = el.labels[0].innerText || '';
              } catch (e) { }
              if (!lab && el.closest) {
                var wrap = el.closest('label');
                if (wrap) lab = wrap.innerText || '';
              }
              if (!lab && el.parentElement) {
                lab = (el.parentElement.innerText || '').slice(0, 200);
              }
              return lab;
            }

            function findField(docs) {
              var skip = { hidden: 1, password: 1, checkbox: 1, radio: 1,
                submit: 1, button: 1, file: 1, image: 1, reset: 1 };
              var best = null, bestScore = -1000, candidates = 0, only = null;
              for (var d = 0; d < docs.length; d++) {
                var els = [];
                try { els = docs[d].doc.querySelectorAll('input'); } catch (e) { }
                for (var i = 0; i < els.length; i++) {
                  var el = els[i];
                  var type = String(el.getAttribute('type') || 'text').toLowerCase();
                  if (skip[type] || !visible(el)) continue;
                  candidates++;
                  only = { el: el, win: docs[d].win, doc: docs[d].doc };
                  var hay = norm([el.id, el.name,
                    el.getAttribute('placeholder'), el.getAttribute('title'),
                    el.getAttribute('aria-label'), fieldLabel(el)].join(' '));
                  var score = 0;
                  if (hay.indexOf('chave') >= 0) score += 60;
                  if (hay.indexOf('chnfe') >= 0) score += 60;
                  if (hay.indexOf('nfce') >= 0 || hay.indexOf('nfe') >= 0) score += 25;
                  var ml = parseInt(el.getAttribute('maxlength') || '0', 10);
                  if (ml >= 44 && ml <= 60) score += 25;
                  if (ml > 0 && ml < 20) score -= 60;
                  if (digits(el.value).length === 44) score += 40;
                  if (type === 'tel' || type === 'number') score += 5;
                  if (score > bestScore) {
                    bestScore = score;
                    best = only;
                  }
                }
              }
              if (best && bestScore >= 25) return best;
              if (candidates === 1) return only;
              return null;
            }

            function clickEntry(entry) {
              if (!entry || isDisabled(entry.el)) return false;
              try { entry.el.scrollIntoView({ block: 'center', inline: 'center' }); } catch (e) { }
              // Sequência de um toque de verdade (mousedown/mouseup
              // antes do click): aba antiga do ATF pode escutar só
              // mousedown — sem trocar de painel, cada aba relia o
              // mesmo texto e os itens multiplicavam.
              try {
                var Ev0 = entry.win.MouseEvent;
                entry.el.dispatchEvent(new Ev0('mousedown', { bubbles: true, cancelable: true }));
                entry.el.dispatchEvent(new Ev0('mouseup', { bubbles: true, cancelable: true }));
              } catch (e) { }
              try {
                if (entry.el.click) { entry.el.click(); return true; }
              } catch (e) { }
              try {
                var Ev = entry.win.MouseEvent;
                entry.el.dispatchEvent(new Ev('click', { bubbles: true, cancelable: true }));
                return true;
              } catch (e) { return false; }
            }

            function fillField(entry, key) {
              var el = entry.el, win = entry.win;
              try { el.focus(); } catch (e) { }
              function setValue(v) {
                try {
                  var desc = Object.getOwnPropertyDescriptor(
                    win.HTMLInputElement.prototype, 'value');
                  if (desc && desc.set) { desc.set.call(el, v); return; }
                } catch (e) { }
                el.value = v;
              }
              setValue(key);
              try { el.dispatchEvent(new win.Event('input', { bubbles: true })); } catch (e) { }
              try {
                el.dispatchEvent(new win.KeyboardEvent('keyup',
                  { bubbles: true, key: '0' }));
              } catch (e) { }
              try { el.dispatchEvent(new win.Event('change', { bubbles: true })); } catch (e) { }
              // Máscara que corta dígitos (maxlength curto com
              // espaços): repõe os 44 dígitos crus.
              if (digits(el.value).length !== 44) {
                setValue(key);
                try { el.dispatchEvent(new win.Event('change', { bubbles: true })); } catch (e) { }
              }
              return digits(el.value).length;
            }

            function inBadge(el) {
              try { return !!(el.closest && el.closest('.grecaptcha-badge')); }
              catch (e) { return false; }
            }
            function fixedCorner(el, win) {
              try {
                var r = el.getBoundingClientRect();
                var node = el;
                while (node && node.nodeType === 1) {
                  var st = win.getComputedStyle(node);
                  if (st.position === 'fixed'
                      && (win.innerHeight - r.bottom) < 40
                      && r.right > win.innerWidth - 90) return true;
                  node = node.parentElement;
                }
              } catch (e) { }
              return false;
            }

            // Captcha de verdade, sem confundir o selo invisível do
            // reCAPTCHA: desafio aberto (bframe grande), caixa
            // "não sou um robô" no fluxo da página ou captcha
            // clássico de imagem/código.
            function captchaVisible(docs) {
              for (var d = 0; d < docs.length; d++) {
                var doc = docs[d].doc, win = docs[d].win;
                var frames = [];
                try { frames = doc.querySelectorAll('iframe'); } catch (e) { }
                for (var i = 0; i < frames.length; i++) {
                  var el = frames[i];
                  if (!visible(el) || inBadge(el)) continue;
                  var src = String(el.getAttribute('src') || '').toLowerCase();
                  var title = norm(el.getAttribute('title') || '');
                  var isRecaptcha = src.indexOf('recaptcha') >= 0
                    || title.indexOf('recaptcha') >= 0;
                  if (!isRecaptcha) continue;
                  var r = el.getBoundingClientRect();
                  var isChallenge = src.indexOf('bframe') >= 0
                    || title.indexOf('desafio') >= 0
                    || title.indexOf('challenge') >= 0;
                  if (isChallenge && r.width >= 180 && r.height >= 140) return true;
                  var isAnchor = src.indexOf('anchor') >= 0;
                  if (isAnchor && r.width >= 240 && r.height >= 55
                      && !fixedCorner(el, win)) return true;
                }
                var texts = [];
                try { texts = doc.querySelectorAll('div,span,p,label,td'); } catch (e) { }
                for (var j = 0; j < texts.length; j++) {
                  var t = texts[j];
                  if (!visible(t)) continue;
                  var txt = norm(t.innerText || '');
                  if (txt.length > 120) continue;
                  if (txt.indexOf('nao sou um robo') >= 0
                      || txt.indexOf('selecione todas as imagens') >= 0
                      || txt.indexOf('verifique se voce e humano') >= 0
                      || txt.indexOf('complete o captcha') >= 0
                      || txt.indexOf('digite o codigo da imagem') >= 0) return true;
                }
                var inputs = [];
                try { inputs = doc.querySelectorAll('input'); } catch (e) { }
                for (var k = 0; k < inputs.length; k++) {
                  var inp = inputs[k];
                  if (!visible(inp)) continue;
                  var hay = norm([inp.id, inp.name,
                    inp.getAttribute('placeholder'), fieldLabel(inp)].join(' '));
                  if (hay.indexOf('captcha') >= 0) return true;
                }
              }
              return false;
            }

            function processing(docs) {
              for (var d = 0; d < docs.length; d++) {
                var doc = docs[d].doc;
                var spinners = [];
                try {
                  spinners = doc.querySelectorAll(
                    '[class*=loading],[class*=spinner],[class*=processando],'
                    + '[id*=loading],[id*=processando]');
                } catch (e) { }
                for (var i = 0; i < spinners.length; i++) {
                  if (visible(spinners[i])) return true;
                }
                var els = [];
                try { els = doc.querySelectorAll('div,span,p,td'); } catch (e) { }
                for (var j = 0; j < els.length; j++) {
                  if (!visible(els[j])) continue;
                  var txt = norm(els[j].innerText || '');
                  if (txt.length > 90) continue;
                  if (/^(aguarde|processando|carregando|consultando|enviando)/.test(txt)) {
                    return true;
                  }
                }
              }
              return false;
            }

            // Painel escondido de verdade não entra no texto visível:
            // display/visibility na cadeia (o innerText já cortava)
            // e também painel recortado (altura ~0 com overflow
            // hidden), que o innerText do WebView inclui — era assim
            // que todas as abas devolviam a página inteira e os
            // itens entravam uma vez por aba percorrida.
            function clippedOut(el, view) {
              try {
                var st = view.getComputedStyle(el);
                if (st.display === 'none' || st.visibility === 'hidden'
                    || st.visibility === 'collapse') return true;
                var r = el.getBoundingClientRect();
                if (r.height <= 1 && (st.overflow === 'hidden'
                    || st.overflowY === 'hidden' || st.overflow === 'clip'
                    || st.overflowY === 'clip')) return true;
              } catch (e) { }
              return false;
            }

            function visibleText(docs) {
              var parts = [], seenText = {};
              for (var d = 0; d < docs.length; d++) {
                var body = docs[d].doc.body;
                if (!body) continue;
                var view = docs[d].win;
                var out = [];
                (function walk(node) {
                  if (!node) return;
                  if (node.nodeType === 3) { out.push(node.nodeValue); return; }
                  if (node.nodeType !== 1) return;
                  var tag = (node.tagName || '').toLowerCase();
                  if (tag === 'script' || tag === 'style'
                      || tag === 'noscript' || tag === 'svg'
                      || tag === 'iframe') return;
                  if (tag === 'br') { out.push('\\n'); return; }
                  if (clippedOut(node, view)) return;
                  var block = /^(div|p|li|tr|table|section|article|header|footer|h1|h2|h3|h4|h5|td|th|label)$/.test(tag);
                  if (block) out.push('\\n');
                  for (var i = 0; i < node.childNodes.length; i++) {
                    walk(node.childNodes[i]);
                  }
                  if (block) out.push('\\n');
                })(body);
                var t = out.join('').replace(/[ \\t]+/g, ' ')
                  .replace(/\\n\\s*\\n+/g, '\\n').trim();
                if (!t) t = (body.innerText || '').trim();
                // Documento repetido (clone/cópia oculta) uma vez só.
                if (t && !seenText[t]) { seenText[t] = 1; parts.push(t); }
              }
              return parts.join('\\n').slice(0, 400000);
            }

            // Texto completo (inclui cartões recolhidos), sem
            // script/style/iframe, com quebras entre blocos.
            function fullText(docs) {
              var parts = [], seenFull = {};
              for (var d = 0; d < docs.length; d++) {
                var doc = docs[d].doc;
                if (!doc.body) continue;
                var clone = doc.body.cloneNode(true);
                var junk = clone.querySelectorAll('script,style,noscript,svg,iframe');
                for (var i = 0; i < junk.length; i++) {
                  if (junk[i].parentNode) junk[i].parentNode.removeChild(junk[i]);
                }
                var blocks = clone.querySelectorAll(
                  'div,p,li,tr,table,section,article,header,footer,'
                  + 'h1,h2,h3,h4,td,th,label,span');
                for (var j = 0; j < blocks.length; j++) {
                  blocks[j].appendChild(doc.createTextNode('\\n'));
                }
                var t = (clone.textContent || '')
                  .replace(/[ \\t]+/g, ' ')
                  .replace(/\\n\\s*\\n+/g, '\\n')
                  .trim();
                if (t && !seenFull[t]) { seenFull[t] = 1; parts.push(t); }
              }
              return parts.join('\\n').slice(0, 400000);
            }

            var docs = [], framesInfo = [];
            collect(window, 0, docs, framesInfo);

            var tabs = [];
            for (var ti = 0; ti < TAB_LABELS.length; ti++) {
              if (findLabel(docs, TAB_LABELS[ti])) tabs.push(TAB_LABELS[ti]);
            }

            var result = {
              tabs: tabs,
              frames: framesInfo,
              docs: docs.length,
              viewportW: window.innerWidth || 0,
              viewportH: window.innerHeight || 0
            };

            if (cmd === 'fillConsult') {
              var field = findField(docs);
              result.filled = false;
              result.fieldDigits = 0;
              if (field) {
                result.fieldDigits = fillField(field, arg);
                result.filled = result.fieldDigits === 44;
              }
              result.clicked = clickEntry(findLabel(docs, 'Consultar'));
              return JSON.stringify(result);
            }

            if (cmd === 'clickText') {
              result.clicked = clickEntry(findLabel(docs, arg));
              return JSON.stringify(result);
            }

            if (cmd === 'extract') {
              result.text = visibleText(docs);
              if (arg === 'alt') result.altText = fullText(docs);
              return JSON.stringify(result);
            }

            // probe
            var fieldEntry = findField(docs);
            var consultar = findLabel(docs, 'Consultar');
            var text = norm(visibleText(docs));
            result.hasField = !!fieldEntry;
            result.fieldDigits = fieldEntry ? digits(fieldEntry.el.value).length : 0;
            result.hasConsultar = !!consultar;
            result.consultarDisabled = consultar ? isDisabled(consultar.el) : false;
            result.hasExibir = !!findLabel(docs, 'Exibir em abas');
            result.hasNovaConsulta = !!findLabel(docs, 'Nova Consulta');
            result.captcha = captchaVisible(docs);
            result.processing = processing(docs);
            result.sessionExpired = text.indexOf('sessao expirada') >= 0
              || text.indexOf('sessao expirou') >= 0
              || text.indexOf('session expired') >= 0
              || text.indexOf('sessao invalida') >= 0;
            result.notFound = text.indexOf('nao encontrada') >= 0
              || text.indexOf('nao encontrado') >= 0
              || text.indexOf('nao localizada') >= 0
              || text.indexOf('nenhum registro') >= 0
              || text.indexOf('nao consta') >= 0;
            // "chave" e "inválida" precisam estar perto uma da
            // outra: texto de ajuda da casca não é resultado.
            function near(a, b, dist) {
              var ia = text.indexOf(a), ib = text.indexOf(b);
              return ia >= 0 && ib >= 0 && Math.abs(ia - ib) <= dist;
            }
            result.invalidKeyMsg = near('chave', 'invalid', 60)
              || near('digito verificador', 'invalid', 60)
              || near('digito verificador', 'incorret', 60);
            result.blockedMsg = text.indexOf('acesso negado') >= 0
              || text.indexOf('muitas consultas') >= 0
              || text.indexOf('limite de consultas') >= 0
              || text.indexOf('acesso bloqueado') >= 0;
            // Só com contexto de situação da nota: menu da casca
            // com "notas canceladas" não pode encerrar a consulta.
            result.cancelledMsg = /(situacao|nota|nfce|nfc-e|documento|foi|esta) cancelad/.test(text)
              || text.indexOf('cancelamento homologado') >= 0;
            return JSON.stringify(result);
          } catch (e) {
            return JSON.stringify({ error: String(e && e.message || e) });
          }
        })(__CMD__, __ARG__);
        """;
}
