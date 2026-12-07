#!/bin/sh
# AHMED-VPS phone tethering helper
#   ahmed-tether hotplug   (uses $ACTION / $INTERFACE from hotplug)
#   ahmed-tether status    (JSON for LuCI / scripts)

. /lib/functions.sh

is_phone() {
	local dev="$1" sys="/sys/class/net/$1" drv vid usbdev
	[ -e "$sys/device/driver" ] || return 1
	drv=$(basename "$(readlink -f "$sys/device/driver")")
	usbdev=$(readlink -f "$sys/device/..")
	vid=$(cat "$usbdev/idVendor" 2>/dev/null)
	case "$drv" in
		ipheth)    echo "iphone"; return 0 ;;
		rndis_host|cdc_eem) echo "android"; return 0 ;;
		cdc_ether|cdc_ncm|huawei_cdc_ncm|cdc_subset)
			config_load ahmed_tether
			local skip=0
			_chk() { [ "$1" = "$vid" ] && skip=1; }
			config_list_foreach main modem_vid _chk
			[ "$skip" = 1 ] && return 1
			echo "android"; return 0 ;;
	esac
	return 1
}

do_hotplug() {
	[ "$(uci -q get ahmed_tether.main.enabled)" = 0 ] && exit 0
	local dev="$INTERFACE"
	case "$dev" in lo|br-*|wlan*|phy*|lan*|wan|wwan*|rmnet*|mhi*|tun*|tap*|wg*|ifb*) exit 0 ;; esac

	if [ "$ACTION" = add ]; then
		local kind
		kind=$(is_phone "$dev") || exit 0
		logger -t ahmed-tether "$kind phone detected on $dev"
		[ "$(uci -q get network.tether.device)" = "$dev" ] || {
			uci set network.tether.device="$dev"
			uci commit network
			/etc/init.d/network reload
		}
		sleep 1
		ifup tether
		echo "$kind" > /var/run/ahmed-tether.kind
	elif [ "$ACTION" = remove ] && [ "$(uci -q get network.tether.device)" = "$dev" ]; then
		logger -t ahmed-tether "phone on $dev removed"
		ifdown tether 2>/dev/null
		rm -f /var/run/ahmed-tether.kind
	fi
}

do_status() {
	local dev kind up=false ip=""
	dev=$(uci -q get network.tether.device)
	kind=$(cat /var/run/ahmed-tether.kind 2>/dev/null)
	ubus call network.interface.tether status 2>/dev/null | grep -q '"up": true' && up=true
	ip=$(ubus call network.interface.tether status 2>/dev/null | jsonfilter -e '@["ipv4-address"][0].address' 2>/dev/null)
	printf '{"device":"%s","kind":"%s","up":%s,"ip":"%s"}\n' "$dev" "$kind" "$up" "$ip"
}

case "$1" in
	hotplug) do_hotplug ;;
	status)  do_status ;;
	*) echo "usage: $0 hotplug|status"; exit 1 ;;
esac
