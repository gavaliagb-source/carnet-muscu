#!/bin/bash
# Compile et joue native/cmdstest.kt (compilateur Kotlin livré dans Gradle, aucun téléchargement). Avec un dossier en argument : y laisse le programme pour montre-chaos-browser.js.
set -e
cd "$(dirname "$0")/.."
T="${1:-$(mktemp -d)}"; mkdir -p "$T"; F="native/wear/src/main/java/app/runelift/wear/Cmds.kt native/testjson/json.kt native/cmdstest.kt"
if command -v kotlinc >/dev/null; then kotlinc $F -include-runtime -d "$T/c.jar"; java -jar "$T/c.jar"; exit; fi
G="${GRADLE_HOME:-/opt/gradle}/lib"; CP=$(ls "$G"/kotlin-*.jar "$G"/kotlinx-coroutines-core-jvm-*.jar "$G"/annotations-*.jar "$G"/trove4j-*.jar 2>/dev/null | tr '\n' ':')
java -cp "$CP" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler -no-stdlib -no-reflect -cp "$(ls "$G"/kotlin-stdlib-2*.jar)" -d "$T" $F
java -cp "$T:$(ls "$G"/kotlin-stdlib-2*.jar)" CmdstestKt
