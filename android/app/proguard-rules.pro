# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# react-native-image-crop-picker crops with uCrop, which is reached through
# intents and reflection (rules from the library's README).
-dontwarn com.yalantis.ucrop**
-keep class com.yalantis.ucrop** { *; }
-keep interface com.yalantis.ucrop** { *; }

# react-native-mmkv is a Nitro module: its Kotlin classes are created and
# called from C++ by name, which R8 cannot see.
-keep class com.margelo.nitro.** { *; }
