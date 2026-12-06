# Keep React Native native modules and the generated build config.
-keep class com.castmatrix.promptify.BuildConfig { *; }
-keep class com.facebook.react.bridge.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }
-keepattributes SourceFile,LineNumberTable
-keepattributes *Annotation*

# react-native-config exposes env values through BuildConfig.
-keepclassmembers class com.castmatrix.promptify.BuildConfig {
    public static <fields>;
}
