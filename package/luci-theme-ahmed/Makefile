# AHMED-VPS — luci-theme-ahmed
# Base widget styles derived from luci-theme-bootstrap (Apache-2.0, The LuCI Team).
include $(TOPDIR)/rules.mk

LUCI_TITLE:=AHMED-VPS glass theme (fully configurable)
LUCI_DESCRIPTION:=Sidebar glass theme with live stats, command palette (Ctrl+K), dark/light/auto, accent colours, RTL and a live Theme Studio.
LUCI_DEPENDS:=+luci-base
LUCI_PKGARCH:=all
PKG_VERSION:=1.0.0
PKG_RELEASE:=2
PKG_LICENSE:=Apache-2.0

define Package/luci-theme-ahmed/conffiles
/etc/config/ahmedtheme
endef

define Package/luci-theme-ahmed/postrm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] || {
	uci -q delete luci.themes.AHMED
	[ "$$(uci -q get luci.main.mediaurlbase)" = "/luci-static/ahmed" ] && \
		uci set luci.main.mediaurlbase=/luci-static/bootstrap
	uci commit luci
}
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
