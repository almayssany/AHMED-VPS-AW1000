# AHMED-VPS — luci-theme-ahmedpro
# Base widget styles derived from luci-theme-bootstrap (Apache-2.0, The LuCI Team).
include $(TOPDIR)/rules.mk

LUCI_TITLE:=AHMED Pro dashboard theme (EN/AR, RTL)
LUCI_DESCRIPTION:=Navy dashboard theme: sidebar, live home page (clients, speeds, usage chart, network status, Wi-Fi toggles, quick actions), connected clients page, dark/light switch and a full right-to-left layout for Arabic.
LUCI_DEPENDS:=+luci-base
LUCI_PKGARCH:=all
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0

define Package/luci-theme-ahmedpro/postrm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] || {
	uci -q delete luci.themes.AHMEDPro
	[ "$$(uci -q get luci.main.mediaurlbase)" = "/luci-static/ahmedpro" ] && \
		uci set luci.main.mediaurlbase=/luci-static/bootstrap
	uci commit luci
}
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
