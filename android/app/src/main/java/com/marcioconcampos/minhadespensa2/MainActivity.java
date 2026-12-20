package com.marcioconcampos.minhadespensa2;

import android.content.Intent;
import android.os.Bundle;
import android.util.Log;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginHandle;
import ee.forgr.capacitor.social.login.GoogleProvider;
import ee.forgr.capacitor.social.login.ModifiedMainActivityForSocialLoginPlugin;
import ee.forgr.capacitor.social.login.SocialLoginPlugin;

/* MainActivity modificada para o login com Google (v1.0.5):
   o plugin @capgo/capacitor-social-login usa o escopo drive.file, que
   é um escopo personalizado do Google — no Android ele só funciona se
   a Activity implementar ModifiedMainActivityForSocialLoginPlugin e
   repassar o resultado da tela de autorização do Google ao plugin
   (onActivityResult). Sem isso o login com escopos trava ou falha.
   Código conforme o MainActivity de exemplo do plugin. */
public class MainActivity extends BridgeActivity implements ModifiedMainActivityForSocialLoginPlugin {

    @Override
    public void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);

        if (requestCode >= GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MIN && requestCode < GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MAX) {
            PluginHandle pluginHandle = getBridge().getPlugin("SocialLogin");
            if (pluginHandle == null) {
                Log.i("Google Activity Result", "SocialLogin login handle is null");
                return;
            }
            Plugin plugin = pluginHandle.getInstance();
            if (!(plugin instanceof SocialLoginPlugin)) {
                Log.i("Google Activity Result", "SocialLogin plugin instance is not SocialLoginPlugin");
                return;
            }
            ((SocialLoginPlugin) plugin).handleGoogleLoginIntent(requestCode, data);
        }
    }

    // Esta função nunca é chamada; deixe vazia (exigência do plugin).
    @Override
    public void IHaveModifiedTheMainActivityForTheUseWithSocialLoginPlugin() {}

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Plugin local da consulta NFC-e (WebView da SEFAZ-PB): é
        // manual, não vem de pacote npm e por isso não entra no
        // capacitor.plugins.json que o "cap sync" regenera. Precisa
        // ser registrado ANTES do super.onCreate, que é quando a
        // ponte do Capacitor monta a lista de plugins.
        registerPlugin(NfceWebViewPlugin.class);
        // Plugin local de ditado por voz (v2.4.6): a WebView do
        // Android não implementa a Web Speech API, então o botão
        // "🎤 Falar" usa o reconhecedor nativo por este plugin.
        registerPlugin(VoiceInputPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        registerBackHandler();
    }

    /* v2.3.9 (Fase 8): botão voltar do Android. Sem plugin novo (o
       app continua com os 6 plugins): pergunta ao JS da página
       (window.__mdHandleBack). Janela aberta fecha primeiro; sem
       janela, detalhe dentro da aba (receita aberta, produto do
       histórico de Preços) volta para a lista; sem detalhe, o JS
       responde false e vale o comportamento padrão de sempre
       (sair do app), repetindo o voltar sem este callback. */
    private void registerBackHandler() {
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                try {
                    if (getBridge() == null || getBridge().getWebView() == null) {
                        setEnabled(false);
                        getOnBackPressedDispatcher().onBackPressed();
                        return;
                    }
                    getBridge().getWebView().evaluateJavascript(
                        "(function(){try{return !!(window.__mdHandleBack&&window.__mdHandleBack());}catch(e){return false;}})()",
                        value -> {
                            if (!"true".equals(value)) {
                                setEnabled(false);
                                getOnBackPressedDispatcher().onBackPressed();
                            }
                        });
                } catch (Exception e) {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                }
            }
        });
    }
}
