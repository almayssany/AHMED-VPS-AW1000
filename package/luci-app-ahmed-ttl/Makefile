# AHMED-VPS — per-interface TTL / Hop-Limit editor
include $(TOPDIR)/rules.mk

LUCI_TITLE:=AHMED-VPS per-interface TTL / HopLimit
LUCI_DESCRIPTION:=Set a fixed IPv4 TTL and IPv6 Hop-Limit separately for every network interface (nftables).
LUCI_DEPENDS:=+luci-base +nftables +kmod-nft-core
LUCI_PKGARCH:=all
PKG_VERSION:=1.0.0
PKG_RELEASE:=3
PKG_LICENSE:=GPL-3.0-or-later
PKG_MAINTAINER:=AHMED-VPS

define Package/luci-app-ahmed-ttl/conffiles
/etc/config/ahmed_ttl
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
