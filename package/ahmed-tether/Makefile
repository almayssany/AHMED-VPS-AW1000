# AHMED-VPS — USB tethering (Android RNDIS/NCM/ECM + iPhone ipheth) as WAN
include $(TOPDIR)/rules.mk

PKG_NAME:=ahmed-tether
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=GPL-3.0-or-later
PKG_MAINTAINER:=AHMED-VPS

include $(INCLUDE_DIR)/package.mk

define Package/ahmed-tether
  SECTION:=net
  CATEGORY:=Network
  TITLE:=Plug-and-play Android / iPhone USB tethering as WAN
  PKGARCH:=all
  DEPENDS:=+kmod-usb-net +kmod-usb-net-rndis +kmod-usb-net-cdc-ether +kmod-usb-net-cdc-ncm \
	+kmod-usb-net-cdc-eem +kmod-usb-net-ipheth +usbmuxd
endef

define Package/ahmed-tether/description
 Detects phones connected over USB (Android USB tethering and iPhone
 Personal Hotspot) and brings them up automatically as an internet (WAN)
 interface named "tether". iPhone pairing records are kept across reboots.
endef

define Package/ahmed-tether/conffiles
/etc/config/ahmed_tether
endef

define Build/Compile
endef

define Package/ahmed-tether/install
	$(INSTALL_DIR) $(1)/etc/config $(1)/etc/init.d $(1)/etc/uci-defaults \
		$(1)/etc/hotplug.d/net $(1)/usr/sbin
	$(INSTALL_CONF) ./files/ahmed_tether.config $(1)/etc/config/ahmed_tether
	$(INSTALL_BIN) ./files/ahmed-tether.init $(1)/etc/init.d/ahmed-tether
	$(INSTALL_BIN) ./files/ahmed-tether.defaults $(1)/etc/uci-defaults/80-ahmed-tether
	$(INSTALL_DATA) ./files/ahmed-tether.hotplug $(1)/etc/hotplug.d/net/30-ahmed-tether
	$(INSTALL_BIN) ./files/ahmed-tether.sh $(1)/usr/sbin/ahmed-tether
endef

$(eval $(call BuildPackage,ahmed-tether))
