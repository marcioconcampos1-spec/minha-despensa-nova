# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# Plugin local NfceWebView (consulta NFC-e na WebView da SEFAZ-PB):
# o Capacitor encontra o plugin e os métodos pelas anotações
# @CapacitorPlugin/@PluginMethod via reflexão, então a classe e os
# métodos anotados não podem ser removidos nem renomeados pelo R8.
-keepattributes RuntimeVisibleAnnotations,AnnotationDefault
-keep class com.marcioconcampos.minhadespensa2.NfceWebViewPlugin {
    <init>();
    @com.getcapacitor.PluginMethod public *;
}
-keep class com.marcioconcampos.minhadespensa2.NfceWebViewPlugin$* { *; }
