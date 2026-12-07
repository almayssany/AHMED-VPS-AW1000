#!/bin/bash
# ------------------------------------------------------------------
#  AHMED-VPS — prepare an OpenWrt 24.10 source tree for the AW1000
#  usage:  scripts/prepare.sh <openwrt-source-dir>
#  (called by build.sh and by the GitHub Actions workflow)
# ------------------------------------------------------------------
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${1:?usage: prepare.sh <openwrt-source-dir>}"
cd "$SRC"

log() { printf '\033[1;36m[AHMED-VPS]\033[0m %s\n' "$*"; }

# ---------- 1. extra feeds ----------
log "adding extra feeds"
# official feeds through their GitHub mirrors (faster / more reliable in CI)
sed -i -e 's|https://git.openwrt.org/feed/packages.git|https://github.com/openwrt/packages.git|' \
       -e 's|https://git.openwrt.org/project/luci.git|https://github.com/openwrt/luci.git|' \
       -e 's|https://git.openwrt.org/feed/routing.git|https://github.com/openwrt/routing.git|' \
       -e 's|https://git.openwrt.org/feed/telephony.git|https://github.com/openwrt/telephony.git|' \
       feeds.conf.default
sed -i '/qmodem\|passwall\|modemband\|3ginfo/d' feeds.conf.default
cat >> feeds.conf.default <<'EOF'
src-git qmodem https://github.com/FUjr/QModem.git;main
src-git passwall2 https://github.com/Openwrt-Passwall/openwrt-passwall2.git;main
src-git passwall_packages https://github.com/Openwrt-Passwall/openwrt-passwall-packages.git;main
EOF

./scripts/feeds update -a

# ---------- 2. newer Go toolchain (xray / sing-box / v2rayA need it) ----------
log "replacing golang with a newer toolchain"
rm -rf feeds/packages/lang/golang
git clone --depth 1 -b 26.x https://github.com/sbwml/packages_lang_golang feeds/packages/lang/golang

# ---------- 3. drop official copies that PassWall ships newer ----------
log "removing duplicated proxy packages from the official feed"
for p in xray-core v2ray-geodata sing-box chinadns-ng dns2socks hysteria ipt2socks \
         microsocks naiveproxy shadowsocks-libev shadowsocks-rust shadowsocksr-libev \
         simple-obfs tcping trojan-plus tuic-client v2ray-plugin xray-plugin geoview \
         shadow-tls; do
	rm -rf "feeds/packages/net/$p"
done
# re-index feeds without fetching so removed packages vanish from the index
./scripts/feeds update -i

# ---------- 4. 4IceG / obsy modem tools (3ginfo-lite, modemband) ----------
log "fetching 3ginfo-lite + modemband"
rm -rf package/modem-extra && mkdir -p package/modem-extra
git clone --depth 1 https://github.com/4IceG/luci-app-3ginfo-lite.git /tmp/ahmed-3ginfo
git clone --depth 1 https://github.com/4IceG/luci-app-modemband.git  /tmp/ahmed-mband
git clone --depth 1 https://github.com/obsy/modemband.git            /tmp/ahmed-mband-be
cp -r /tmp/ahmed-3ginfo/luci-app-3ginfo-lite   package/modem-extra/
cp -r /tmp/ahmed-mband/luci-app-modemband      package/modem-extra/
cp -r /tmp/ahmed-mband-be/modemband            package/modem-extra/
rm -rf /tmp/ahmed-3ginfo /tmp/ahmed-mband /tmp/ahmed-mband-be

# luci.mk path fix for packages living outside feeds/luci
for mk in package/modem-extra/luci-app-*/Makefile; do
	sed -i 's|include ../../luci.mk|include $(TOPDIR)/feeds/luci/luci.mk|' "$mk"
done

# ---------- 5. AHMED-VPS own packages ----------
log "installing AHMED-VPS packages"
rm -rf package/ahmed
cp -r "$ROOT/package" package/ahmed

# ---------- 6. install feeds ----------
./scripts/feeds install -a -f -p passwall_packages
./scripts/feeds install -a -f -p passwall2
./scripts/feeds install -a -p qmodem
./scripts/feeds install -a

# ---------- 7. rootfs overlay + config ----------
log "copying rootfs overlay"
rm -rf files && cp -r "$ROOT/files" files
chmod +x files/etc/uci-defaults/* 2>/dev/null || true

log "writing .config"
cp "$ROOT/config/aw1000.config" .config
make defconfig

# sanity: make sure the important bits survived defconfig
for sym in TARGET_qualcommax_ipq807x_DEVICE_arcadyan_aw1000 PACKAGE_opkg \
           PACKAGE_luci-app-passwall2 PACKAGE_luci-app-v2raya PACKAGE_luci-app-qmodem-next \
           PACKAGE_luci-app-3ginfo-lite PACKAGE_luci-app-modemband PACKAGE_luci-theme-ahmed \
           PACKAGE_luci-app-aw1000-led PACKAGE_luci-app-ahmed-ttl PACKAGE_ahmed-tether \
           PACKAGE_kmod-usb-net-ipheth PACKAGE_kmod-usb-net-rndis; do
	if grep -q "^CONFIG_${sym}=y" .config; then
		log "  ok  $sym"
	else
		log "  !!  $sym was dropped by defconfig"; MISSING=1
	fi
done
[ -z "${MISSING:-}" ] || { log "some packages are missing — check dependencies"; exit 1; }
log "source tree ready"
