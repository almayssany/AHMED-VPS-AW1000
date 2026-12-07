'use strict';
'require view';
'require rpc';
'require fs';
'require poll';
'require dom';

/*
 * AHMED Pro theme — connected clients (DHCP leases + ARP + Wi-Fi associations).
 * Licensed under the Apache License 2.0.
 */

const callLeases = rpc.declare({ object: 'luci-rpc', method: 'getDHCPLeases', expect: { '': {} } });
const callHints  = rpc.declare({ object: 'luci-rpc', method: 'getHostHints', expect: { '': {} } });
const callWifi   = rpc.declare({ object: 'luci-rpc', method: 'getWirelessDevices', expect: { '': {} } });
const callAssoc  = rpc.declare({ object: 'iwinfo', method: 'assoclist', params: [ 'device' ], expect: { results: [] } });

const WIFI_IC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2.5 9a14 14 0 0 1 19 0M5.8 12.6a9.2 9.2 0 0 1 12.4 0M9.1 16.1a4.5 4.5 0 0 1 5.8 0"/><circle cx="12" cy="19.4" r="1.6" fill="currentColor" stroke="none"/></svg>';
const LAN_IC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>';

function html(tag, attrs, markup) { const n = E(tag, attrs || {}); n.innerHTML = markup; return n; }

function fmtExpire(s) {
	if (s === false || s == null) return '–';
	if (s <= 0) return _('expired');
	const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
	return h ? _('%dh').format(h) + ' ' + _('%dm').format(m) : _('%dm').format(m);
}

return view.extend({
	collect() {
		return Promise.all([
			L.resolveDefault(callLeases(), {}),
			L.resolveDefault(callHints(), {}),
			L.resolveDefault(callWifi(), {}),
			L.resolveDefault(fs.read('/proc/net/arp'), '')
		]).then(r => {
			const leases = (r[0] && r[0].dhcp_leases) || [];
			const hints = r[1] || {};
			const radios = r[2] || {};
			const hosts = {};

			const add = (mac, o) => {
				mac = String(mac || '').toUpperCase();
				if (!mac || mac == '00:00:00:00:00:00') return;
				hosts[mac] = Object.assign(hosts[mac] || { mac: mac }, o);
			};

			leases.forEach(l => add(l.macaddr, { name: l.hostname, ip: l.ipaddr, expires: l.expires }));

			String(r[3] || '').split('\n').slice(1).forEach(line => {
				const f = line.trim().split(/\s+/);
				if (f.length >= 6 && f[2] == '0x2' && /^br-|^phy|^wlan/.test(f[5]))
					add(f[3], { ip: (hosts[String(f[3]).toUpperCase()] || {}).ip || f[0], online: true });
			});

			const ifnames = [];
			Object.keys(radios).forEach(rn => {
				const rd = radios[rn] || {};
				const band = (rd.config && rd.config.band) || '';
				(rd.interfaces || []).forEach(i => {
					if (i.ifname && (!i.config || i.config.mode != 'sta'))
						ifnames.push([ i.ifname, band == '5g' ? '5 GHz' : band == '6g' ? '6 GHz' : '2.4 GHz', (i.config && i.config.ssid) || '' ]);
				});
			});

			return Promise.all(ifnames.map(x => L.resolveDefault(callAssoc(x[0]), []))).then(lists => {
				lists.forEach((list, k) => (list || []).forEach(a => {
					add(a.mac, { wifi: ifnames[k][1], ssid: ifnames[k][2], signal: a.signal, online: true });
				}));

				Object.keys(hosts).forEach(mac => {
					const h = hosts[mac], hint = hints[mac] || hints[mac.toLowerCase()];
					if (!h.name && hint) h.name = hint.name;
					if (!h.ip && hint && hint.ipaddrs && hint.ipaddrs.length) h.ip = hint.ipaddrs[0];
				});

				return Object.keys(hosts).map(k => hosts[k]).sort((a, b) =>
					(b.online ? 1 : 0) - (a.online ? 1 : 0) || String(a.name || '~').localeCompare(String(b.name || '~')));
			});
		});
	},

	load() { return this.collect(); },

	table(list) {
		const rows = list.map(h => E('tr', { 'class': 'tr' }, [
			E('td', { 'class': 'td', 'data-title': _('Device') }, E('span', { 'class': 'ap-cl-name' }, [
				html('i', {}, h.wifi ? WIFI_IC : LAN_IC),
				E('span', {}, h.name || _('Unknown device'))
			])),
			E('td', { 'class': 'td', 'data-title': _('IP address', 'ahmedpro') }, E('span', { 'class': 'ap-mono' }, h.ip || '–')),
			E('td', { 'class': 'td', 'data-title': _('MAC address') }, E('span', { 'class': 'ap-mono' }, h.mac)),
			E('td', { 'class': 'td', 'data-title': _('Connection') }, h.wifi
				? E('span', { 'class': 'ap-tag wifi' }, 'Wi-Fi ' + h.wifi + (h.signal ? ' · ' + h.signal + ' dBm' : ''))
				: E('span', { 'class': 'ap-tag' }, h.online ? _('Wired') : _('Offline'))),
			E('td', { 'class': 'td', 'data-title': _('Lease time remaining') }, fmtExpire(h.expires))
		]));

		return E('table', { 'class': 'table ap-clients' }, [
			E('tr', { 'class': 'tr table-titles' }, [
				E('th', { 'class': 'th' }, _('Device')),
				E('th', { 'class': 'th' }, _('IP address', 'ahmedpro')),
				E('th', { 'class': 'th' }, _('MAC address')),
				E('th', { 'class': 'th' }, _('Connection')),
				E('th', { 'class': 'th' }, _('Lease time remaining'))
			])
		].concat(rows.length ? rows : [ E('tr', { 'class': 'tr placeholder' }, E('td', { 'class': 'td', 'colspan': 5 }, E('em', {}, _('No connected clients')))) ]));
	},

	render(list) {
		const box = E('div', {}, this.table(list));

		poll.add(L.bind(function() {
			return this.collect().then(l => dom.content(box, this.table(l)));
		}, this), 10);

		return E([
			E('h2', {}, _('Connected Clients')),
			E('div', { 'class': 'cbi-map-descr' }, _('Devices on the local network: DHCP leases, active neighbours and Wi-Fi associations.')),
			E('div', { 'class': 'cbi-section' }, box)
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
