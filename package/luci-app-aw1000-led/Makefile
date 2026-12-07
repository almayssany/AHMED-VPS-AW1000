# AHMED-VPS — Arcadyan AW1000 LED controller
include $(TOPDIR)/rules.mk

LUCI_TITLE:=AHMED-VPS LED studio for Arcadyan AW1000
LUCI_DESCRIPTION:=Full control of every AW1000 LED: RGB 5G/Signal colours, signal-strength and network-type modes, internet check, Wi-Fi, phone tethering, night mode and stealth.
LUCI_DEPENDS:=+luci-base +kmod-ledtrig-activity
LUCI_PKGARCH:=all
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=GPL-3.0-or-later
PKG_MAINTAINER:=AHMED-VPS

define Package/luci-app-aw1000-led/conffiles
/etc/config/aw1000led
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
