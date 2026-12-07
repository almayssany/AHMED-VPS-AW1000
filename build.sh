#!/bin/bash
# ------------------------------------------------------------------
#  AHMED-VPS — local build on Ubuntu 22.04 / 24.04 (x86_64)
#  needs ~40 GB free disk, 4+ cores, internet. First build: 2-4 h.
#  usage:  ./build.sh [openwrt-tag]        e.g.  ./build.sh v24.10.4
# ------------------------------------------------------------------
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
WORK="$ROOT/openwrt"

TAG="${1:-}"
if [ -z "$TAG" ]; then
	TAG=$(git ls-remote --tags https://github.com/openwrt/openwrt.git \
	      | grep -o 'refs/tags/v24\.10\.[0-9]*$' | sed 's|refs/tags/||' | sort -V | tail -1)
fi
echo "==> OpenWrt $TAG (opkg)"

if [ "${SKIP_DEPS:-0}" != 1 ] && command -v apt-get >/dev/null; then
	sudo apt-get update
	sudo apt-get install -y build-essential clang flex bison g++ gawk gcc-multilib g++-multilib \
		gettext git libncurses-dev libssl-dev python3-setuptools rsync swig unzip zlib1g-dev \
		file wget python3-dev python3-pyelftools libelf-dev ccache xsltproc zstd
fi

if [ ! -d "$WORK/.git" ]; then
	git clone --depth 1 -b "$TAG" https://github.com/openwrt/openwrt.git "$WORK"
fi

bash "$ROOT/scripts/prepare.sh" "$WORK"

cd "$WORK"
make download -j8 || make download -j1 V=s
make -j"$(($(nproc)+1))" || make -j1 V=s

echo
echo "==> Done. Images:"
ls -lh bin/targets/qualcommax/ipq807x/*arcadyan_aw1000*
