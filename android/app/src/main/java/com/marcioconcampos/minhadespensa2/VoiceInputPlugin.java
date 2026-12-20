package com.marcioconcampos.minhadespensa2;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;
import org.json.JSONArray;

/**
 * Plugin local (manual, fora do capacitor.plugins.json) de ditado por
 * voz usando o reconhecedor de fala do próprio Android
 * (android.speech.SpeechRecognizer), em pt-BR.
 *
 * Por que ele existe (v2.4.6): o botão "🎤 Falar" usava a Web Speech
 * API (window.SpeechRecognition / webkitSpeechRecognition). A WebView
 * do Android não implementa essa API de forma utilizável: o botão
 * existia, o microfone nunca abria e o erro virava "não consegui
 * ouvir", como se ele tivesse falado e o app não tivesse escutado.
 * Este plugin abre o microfone de verdade, com a permissão
 * RECORD_AUDIO pedida na hora do uso.
 *
 * Contrato JS:
 *   VoiceInput.start({language:'pt-BR'})
 *     -> {text, alternatives:[...]}   (texto final reconhecido)
 *     -> rejeita com code: PERMISSION_DENIED, UNAVAILABLE, NO_MATCH,
 *        SPEECH_TIMEOUT, NETWORK, SERVER, AUDIO, BUSY, CLIENT,
 *        LANGUAGE_NOT_SUPPORTED, LANGUAGE_UNAVAILABLE, CANCELED
 *   VoiceInput.cancel({}) -> {}  (a chamada start pendente rejeita
 *        com CANCELED)
 *   VoiceInput.available({}) -> {available:boolean}
 *   evento "voiceState" {state, text?}
 *     states: listening (microfone aberto, pode falar),
 *             partial (texto parcial, ainda ouvindo)
 *
 * Nunca rejeita com "não entendeu" quando o microfone nem abriu:
 * permissão negada, aparelho sem reconhecedor e falha de rede têm
 * códigos próprios para a tela explicar o que aconteceu.
 */
@CapacitorPlugin(
    name = "VoiceInput",
    permissions = { @Permission(strings = { Manifest.permission.RECORD_AUDIO }, alias = VoiceInputPlugin.MICROPHONE) }
)
public class VoiceInputPlugin extends Plugin {

    public static final String MICROPHONE = "microphone";

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private SpeechRecognizer recognizer;
    private PluginCall pendingCall;
    private boolean listening;

    @PluginMethod
    public void available(PluginCall call) {
        JSObject ret = new JSObject();
        boolean ok = false;
        try {
            ok = SpeechRecognizer.isRecognitionAvailable(getContext());
        } catch (Exception e) {
            ok = false;
        }
        ret.put("available", ok);
        call.resolve(ret);
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (listening || pendingCall != null) {
            call.reject("Já estou ouvindo.", "BUSY");
            return;
        }
        PermissionState state = getPermissionState(MICROPHONE);
        if (state != PermissionState.GRANTED) {
            // Permissão pedida na hora do uso; o callback retoma esta
            // mesma chamada (granted -> ouve; denied -> código próprio).
            requestPermissionForAlias(MICROPHONE, call, "microphonePermissionsCallback");
            return;
        }
        startListening(call);
    }

    @PermissionCallback
    private void microphonePermissionsCallback(PluginCall call) {
        if (getPermissionState(MICROPHONE) == PermissionState.GRANTED) {
            startListening(call);
        } else {
            call.reject("Permissão do microfone negada.", "PERMISSION_DENIED");
        }
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        mainHandler.post(() -> {
            stopRecognizer(true);
            PluginCall pending = pendingCall;
            pendingCall = null;
            listening = false;
            if (pending != null) {
                pending.reject("Ditado cancelado.", "CANCELED");
            }
            call.resolve();
        });
    }

    private void startListening(PluginCall call) {
        mainHandler.post(() -> {
            boolean available = false;
            try {
                available = SpeechRecognizer.isRecognitionAvailable(getContext());
            } catch (Exception e) {
                available = false;
            }
            if (!available) {
                call.reject("Este aparelho não tem reconhecedor de voz.", "UNAVAILABLE");
                return;
            }
            String language = call.getString("language", "pt-BR");
            if (language == null || language.trim().isEmpty()) language = "pt-BR";
            try {
                destroyRecognizer();
                recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
                recognizer.setRecognitionListener(new VoiceListener());
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, language);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, language);
                intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
                intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
                pendingCall = call;
                listening = true;
                recognizer.startListening(intent);
            } catch (Exception e) {
                pendingCall = null;
                listening = false;
                destroyRecognizer();
                call.reject("Não consegui abrir o microfone.", "AUDIO");
            }
        });
    }

    private void stopRecognizer(boolean cancel) {
        try {
            if (recognizer != null) {
                if (cancel) recognizer.cancel();
                else recognizer.stopListening();
            }
        } catch (Exception ignored) {}
    }

    private void destroyRecognizer() {
        try {
            if (recognizer != null) recognizer.destroy();
        } catch (Exception ignored) {}
        recognizer = null;
    }

    private void finishWithText(ArrayList<String> results) {
        PluginCall call = pendingCall;
        pendingCall = null;
        listening = false;
        destroyRecognizer();
        if (call == null) return;
        String text = "";
        JSONArray alternatives = new JSONArray();
        if (results != null) {
            for (String r : results) {
                if (r == null) continue;
                String t = r.trim();
                if (!t.isEmpty()) alternatives.put(t);
            }
            if (alternatives.length() > 0) text = alternatives.optString(0, "");
        }
        if (text.isEmpty()) {
            call.reject("Não entendi o que foi falado.", "NO_MATCH");
            return;
        }
        JSObject ret = new JSObject();
        ret.put("text", text);
        ret.put("alternatives", alternatives);
        call.resolve(ret);
    }

    private void finishWithError(int error) {
        PluginCall call = pendingCall;
        pendingCall = null;
        listening = false;
        destroyRecognizer();
        if (call == null) return;
        String code;
        String message;
        switch (error) {
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                code = "PERMISSION_DENIED";
                message = "Permissão do microfone negada.";
                break;
            case SpeechRecognizer.ERROR_NO_MATCH:
                code = "NO_MATCH";
                message = "Não entendi o que foi falado.";
                break;
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                code = "SPEECH_TIMEOUT";
                message = "Não ouvi nenhuma fala.";
                break;
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                code = "NETWORK";
                message = "Sem conexão para reconhecer a voz.";
                break;
            case SpeechRecognizer.ERROR_SERVER:
            case SpeechRecognizer.ERROR_SERVER_DISCONNECTED:
            case SpeechRecognizer.ERROR_TOO_MANY_REQUESTS:
                code = "SERVER";
                message = "O serviço de voz do aparelho não respondeu.";
                break;
            case SpeechRecognizer.ERROR_AUDIO:
                code = "AUDIO";
                message = "Não consegui abrir o microfone.";
                break;
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                code = "BUSY";
                message = "O reconhecedor de voz está ocupado.";
                break;
            case SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED:
                code = "LANGUAGE_NOT_SUPPORTED";
                message = "O reconhecedor não aceita português (Brasil).";
                break;
            case SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE:
                code = "LANGUAGE_UNAVAILABLE";
                message = "O português (Brasil) não está disponível no reconhecedor.";
                break;
            case SpeechRecognizer.ERROR_CLIENT:
            default:
                code = "CLIENT";
                message = "O reconhecedor de voz parou.";
                break;
        }
        call.reject(message, code);
    }

    private void emitState(String state, String text) {
        JSObject data = new JSObject();
        data.put("state", state);
        if (text != null) data.put("text", text);
        notifyListeners("voiceState", data);
    }

    private class VoiceListener implements RecognitionListener {

        @Override
        public void onReadyForSpeech(Bundle params) {
            // Microfone aberto de verdade: só agora a tela pode dizer
            // "ouvindo".
            emitState("listening", null);
        }

        @Override
        public void onBeginningOfSpeech() {
            emitState("listening", null);
        }

        @Override
        public void onRmsChanged(float rmsdB) {}

        @Override
        public void onBufferReceived(byte[] buffer) {}

        @Override
        public void onEndOfSpeech() {}

        @Override
        public void onError(int error) {
            finishWithError(error);
        }

        @Override
        public void onResults(Bundle results) {
            ArrayList<String> matches = results == null
                ? null
                : results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            finishWithText(matches);
        }

        @Override
        public void onPartialResults(Bundle partialResults) {
            if (partialResults == null) return;
            ArrayList<String> matches = partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (matches != null && !matches.isEmpty() && matches.get(0) != null) {
                String text = matches.get(0).trim();
                if (!text.isEmpty()) emitState("partial", text);
            }
        }

        @Override
        public void onEvent(int eventType, Bundle params) {}
    }

    @Override
    protected void handleOnDestroy() {
        mainHandler.post(() -> {
            stopRecognizer(true);
            destroyRecognizer();
            PluginCall pending = pendingCall;
            pendingCall = null;
            listening = false;
            if (pending != null) pending.reject("Ditado cancelado.", "CANCELED");
        });
        super.handleOnDestroy();
    }
}
