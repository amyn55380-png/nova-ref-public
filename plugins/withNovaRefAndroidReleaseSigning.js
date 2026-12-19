const { withAppBuildGradle } = require("@expo/config-plugins");

module.exports = function withNovaRefAndroidReleaseSigning(config) {
  return withAppBuildGradle(config, (config) => {
    if (config.modResults.language !== "groovy") {
      throw new Error("NOVA REF release signing currently requires the Groovy Android Gradle build file.");
    }
    let contents = config.modResults.contents;
    if (!contents.includes("signingConfigs {")) {
      throw new Error("Android signingConfigs block was not found; refusing to guess a Gradle patch.");
    }
    if (!contents.includes("novaRefUploadSigning")) {
      contents = contents.replace(
        /signingConfigs\s*\{/,
        `signingConfigs {
        novaRefUploadSigning {
            def uploadStoreFile = System.getenv("NOVA_UPLOAD_STORE_FILE") ?: project.findProperty("NOVA_UPLOAD_STORE_FILE")
            def uploadStorePassword = System.getenv("ANDROID_UPLOAD_STORE_PASSWORD") ?: project.findProperty("NOVA_UPLOAD_STORE_PASSWORD")
            def uploadKeyAlias = System.getenv("ANDROID_UPLOAD_KEY_ALIAS") ?: project.findProperty("NOVA_UPLOAD_KEY_ALIAS")
            def uploadKeyPassword = System.getenv("ANDROID_UPLOAD_KEY_PASSWORD") ?: project.findProperty("NOVA_UPLOAD_KEY_PASSWORD")
            if (uploadStoreFile && uploadStorePassword && uploadKeyAlias && uploadKeyPassword) {
                storeFile file(uploadStoreFile)
                storePassword uploadStorePassword
                keyAlias uploadKeyAlias
                keyPassword uploadKeyPassword
            }
        }`
      );
    }
    contents = contents.replace(
      /release\s*\{([\s\S]*?)signingConfig\s+signingConfigs\.debug/,
      (match, body) => `release { ${body}signingConfig signingConfigs.novaRefUploadSigning`
    );
    if (!contents.includes("signingConfig signingConfigs.novaRefUploadSigning")) {
      throw new Error("Could not safely switch Android release build to the NOVA REF upload key.");
    }
    config.modResults.contents = contents;
    return config;
  });
};
