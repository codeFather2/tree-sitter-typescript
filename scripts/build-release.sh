#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
version=${1:?Usage: bash scripts/build-release.sh VERSION}
[[ $version =~ ^[a-zA-Z0-9][a-zA-Z0-9._+-]*$ ]] || { echo "Invalid version: $version" >&2; exit 1; }
base="tree-sitter-typescript-$version"
out="$PWD/dist/$version"
mkdir -p build dist
mkdir "$out" # Never mix assets from different builds.
work=$(mktemp -d "$PWD/build/release.XXXXXXXX")
cli="$PWD/node_modules/.bin/tree-sitter"

git archive --format=tar.gz --prefix="$base/" -o "$out/$base-source.tar.gz" HEAD
for lang in typescript tsx; do
  grep -qx '#define LANGUAGE_VERSION 15' "$lang/src/parser.c"
  "$cli" build --wasm -o "$out/tree-sitter-$lang.wasm" "$lang"
done

echo 'import defer * as ns from "lib"; export type * from "types";' > "$work/typescript.ts"
echo 'const view = <App module={import.source("./plugin.wasm")} />;' > "$work/tsx.tsx"

build_target() {
  local os=$1 arch=$2 cpu=$3 target=$4
  local name="$base-$os-$arch" dir="$work/$os-$arch"
  local lang lib src sample
  local -a flags libraries=()
  echo "Building $name"
  mkdir -p "$dir/include/tree_sitter"
  cp LICENSE "$dir/"
  cp bindings/c/tree-sitter-{typescript,tsx}.h "$dir/include/tree_sitter/"
  for lang in typescript tsx; do
    src="$lang/src"
    case "$os" in
      linux)   lib="libtree-sitter-$lang.so"; flags=(-fPIC "-Wl,-soname,$lib") ;;
      macos)   lib="libtree-sitter-$lang.dylib"; flags=(-fPIC "-Wl,-install_name,@rpath/$lib") ;;
      windows) lib="tree-sitter-$lang.dll"; flags=(-s) ;;
    esac
    libraries+=("$lib")
    zig cc -target "$cpu-$target" -shared -std=c11 -O2 -g0 -fvisibility=hidden \
      "${flags[@]}" -I"$src" "$src/parser.c" "$src/scanner.c" -o "$dir/$lib"
    llvm-readobj --file-headers "$dir/$lib" | grep -Fx "Arch: $cpu"
    case "$os" in
      linux)   llvm-nm -D --defined-only "$dir/$lib" | grep -E " T tree_sitter_${lang}$" ;;
      macos)   llvm-nm -g --defined-only "$dir/$lib" | grep -E " T _tree_sitter_${lang}$" ;;
      windows) llvm-readobj --coff-exports "$dir/$lib" | grep -E "Name: tree_sitter_${lang}$" ;;
    esac
    case "$(uname -s)-$(uname -m):$os-$arch" in
      Linux-x86_64:linux-x64|Linux-aarch64:linux-arm64|Darwin-arm64:macos-arm64|Darwin-x86_64:macos-x64)
        sample="$work/typescript.ts"
        if [[ $lang == tsx ]]; then sample="$work/tsx.tsx"; fi
        "$cli" parse --quiet --lib-path "$dir/$lib" --lang-name "$lang" "$sample"
        ;;
    esac
  done
  if [[ $os == windows ]]; then
    (cd "$dir" && zip -q -r "$out/$name.zip" LICENSE include "${libraries[@]}")
  else
    tar -czf "$out/$name.tar.gz" -C "$dir" LICENSE include "${libraries[@]}"
  fi
}

for cpu in x86_64 aarch64; do
  if [[ $cpu == x86_64 ]]; then arch=x64; else arch=arm64; fi
  build_target linux "$arch" "$cpu" linux-gnu.2.17
  build_target windows "$arch" "$cpu" windows-gnu
  build_target macos "$arch" "$cpu" macos
done

cd "$out"
sha256sum *.tar.gz *.zip *.wasm > SHA256SUMS
sha256sum -c SHA256SUMS
