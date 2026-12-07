'use strict';
'require view';
'require rpc';
'require fs';
'require uci';
'require ui';
'require poll';
'require dom';

/*
 * AHMED Pro theme — home dashboard (live, no external resources).
 * Licensed under the Apache License 2.0.
 */

const callBoard   = rpc.declare({ object: 'system', method: 'board' });
const callInfo    = rpc.declare({ object: 'system', method: 'info' });
const callDevices = rpc.declare({ object: 'luci-rpc', method: 'getNetworkDevices', expect: { '': {} } });
const callDump    = rpc.declare({ object: 'network.interface', method: 'dump', expect: { 'interface': [] } });
const callLeases  = rpc.declare({ object: 'luci-rpc', method: 'getDHCPLeases', expect: { '': {} } });
const callWifi    = rpc.declare({ object: 'luci-rpc', method: 'getWirelessDevices', expect: { '': {} } });

const STEP = 2;            /* seconds between samples */
const KEEP = 15 * 60;      /* seconds of history kept in the browser */
const HKEY = 'ap-traffic';

/* changeable banner picture: uploaded next to the theme media, settings in hero.json */
const HERO_DIR  = '/www' + L.env.media;
const HERO_IMG  = HERO_DIR + '/hero-custom.jpg';
const HERO_CONF = HERO_DIR + '/hero.json';

const S = (body, cls) =>
	'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"' + (cls ? ' class="' + cls + '"' : '') + '>' + body + '</svg>';

const IC = {
	image:  '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="9.5" r="1.8"/><path d="m21 16-5-5-9 9"/>',
	users:  '<circle cx="9" cy="7.5" r="3.6" fill="currentColor" stroke="none"/><path fill="currentColor" stroke="none" d="M2 19.5c0-3.6 3.1-6 7-6s7 2.4 7 6v.5H2z"/><circle cx="17.2" cy="8.4" r="2.8" fill="currentColor" stroke="none" opacity=".75"/><path fill="currentColor" stroke="none" opacity=".75" d="M17.3 13.2c2.9.1 4.7 2.2 4.7 5V20h-4.4v-.5c0-2.5-1-4.6-2.7-5.9.7-.3 1.5-.4 2.4-.4z"/>',
	down:   '<path d="M12 3v15M5.5 11.5 12 18l6.5-6.5" stroke-width="2.8"/><path d="M5 21h14" stroke-width="2.8"/>',
	up:     '<path d="M12 21V6M5.5 12.5 12 6l6.5 6.5" stroke-width="2.8"/>',
	clock:  '<circle cx="12" cy="12" r="9.2"/><path d="M12 6.8V12l3.6 2.2"/>',
	chev:   '<path d="m9 6 6 6-6 6"/>',
	bars:   '<rect x="3" y="12" width="4" height="9" rx="1" fill="currentColor" stroke="none"/><rect x="10" y="7" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="17" y="3" width="4" height="18" rx="1" fill="currentColor" stroke="none"/>',
	signal: '<rect x="2" y="15" width="4" height="6" rx="1" fill="currentColor" stroke="none"/><rect x="8" y="11" width="4" height="10" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="7" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="20" y="3" width="3" height="18" rx="1" fill="currentColor" stroke="none"/>',
	check:  '<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="m7.5 12.2 3 3 6-6" stroke="#fff" stroke-width="2.6"/>',
	cross:  '<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="m8.5 8.5 7 7m0-7-7 7" stroke="#fff" stroke-width="2.6"/>',
	wifi:   '<path d="M2.5 9a14 14 0 0 1 19 0M5.8 12.6a9.2 9.2 0 0 1 12.4 0M9.1 16.1a4.5 4.5 0 0 1 5.8 0"/><circle cx="12" cy="19.4" r="1.6" fill="currentColor" stroke="none"/>',
	router: '<path d="M3 20h18"/><rect x="4" y="13" width="16" height="7" rx="2"/><path d="M8.5 16.5h.01M12 16.5h.01"/><path d="M8 9.5a5.6 5.6 0 0 1 8 0M5.6 7a9 9 0 0 1 12.8 0"/>',
	ap:     '<path d="M12 21v-7"/><path d="M5 21h14"/><path d="M9 11a4.2 4.2 0 0 1 6 0M6.5 8.5a7.8 7.8 0 0 1 11 0M4 6a11.3 11.3 0 0 1 16 0"/><circle cx="12" cy="13.2" r="1.6" fill="currentColor" stroke="none"/>',
	bolt:   '<path fill="currentColor" stroke="none" d="M13.5 2 4 13.5h6.5L9.5 22 20 9.5h-6.6z"/>',
	reboot: '<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5V8H16"/>',
	update: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17"/>',
	backup: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
	gear:   '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M10.3 2h3.4l.5 2.6c.6.2 1.2.5 1.8.9l2.4-1.1 2.4 2.4-1.1 2.4c.4.6.7 1.2.9 1.8l2.6.5v3.4l-2.6.5c-.2.6-.5 1.2-.9 1.8l1.1 2.4-2.4 2.4-2.4-1.1c-.6.4-1.2.7-1.8.9l-.5 2.6h-3.4l-.5-2.6c-.6-.2-1.2-.5-1.8-.9l-2.4 1.1-2.4-2.4 1.1-2.4c-.4-.6-.7-1.2-.9-1.8L2 13.7v-3.4l2.6-.5c.2-.6.5-1.2.9-1.8L4.4 5.6l2.4-2.4 2.4 1.1c.6-.4 1.2-.7 1.8-.9zM12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2z"/>'
};

function html(tag, attrs, markup) { const n = E(tag, attrs || {}); n.innerHTML = markup; return n; }

function fmtRate(b) {
	const u = [ 'B/s', 'KB/s', 'MB/s', 'GB/s' ];
	let i = 0;
	b = Math.max(0, b || 0);
	while (b >= 1000 && i < u.length - 1) { b /= 1024; i++; }
	return (i ? b.toFixed(1) : Math.round(b)) + ' ' + u[i];
}

function unitOf(max) {
	const u = [ [ 'B/s', 1 ], [ 'KB/s', 1024 ], [ 'MB/s', 1048576 ], [ 'GB/s', 1073741824 ] ];
	let r = u[0];
	u.forEach(x => { if (max >= x[1] * 0.9) r = x; });
	return r;
}

function fmtUptime(s) {
	s = +s || 0;
	const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
	if (d) return _('%dd').format(d) + ' ' + _('%dh').format(h);
	if (h) return _('%dh').format(h) + ' ' + _('%dm').format(m);
	return _('%dm').format(m);
}

function niceMax(v) {
	if (v <= 0) return 1;
	const p = Math.pow(10, Math.floor(Math.log10(v)));
	for (const m of [ 1, 2, 2.5, 5, 10 ])
		if (v <= m * p) return m * p;
	return 10 * p;
}

function loadHist() {
	try {
		const h = JSON.parse(sessionStorage.getItem(HKEY) || '[]');
		const cut = Date.now() / 1000 - KEEP;
		return Array.isArray(h) ? h.filter(x => x[0] >= cut) : [];
	} catch (e) { return []; }
}

function saveHist(h) { try { sessionStorage.setItem(HKEY, JSON.stringify(h)); } catch (e) {} }

/* smooth path through points (monotone-ish Catmull-Rom) */
function smooth(pts) {
	if (pts.length < 2) return pts.length ? 'M' + pts[0][0] + ',' + pts[0][1] : '';
	let d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
	for (let i = 0; i < pts.length - 1; i++) {
		const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
		const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
		const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
		d += 'C' + c1x.toFixed(1) + ',' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ',' + c2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
	}
	return d;
}

function sparkSVG(vals, color, id) {
	const W = 140, H = 52;
	if (vals.length < 2) vals = [ 0, 0 ];
	const max = Math.max.apply(null, vals) || 1;
	const pts = vals.map((v, i) => [ i * W / (vals.length - 1), H - 6 - (v / max) * (H - 14) ]);
	const line = smooth(pts);
	return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" class="ap-spark">' +
		'<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + color + '" stop-opacity=".45"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>' +
		'<path d="' + line + 'L' + W + ',' + H + 'L0,' + H + 'Z" fill="url(#' + id + ')"/>' +
		'<path d="' + line + '" fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
}

const CHIP = '<svg viewBox="0 0 120 120" class="ap-chip" aria-hidden="true">' +
	'<defs><linearGradient id="apchip" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f7bff"/><stop offset="1" stop-color="#1e3a8a"/></linearGradient>' +
	'<filter id="apglow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter></defs>' +
	'<g stroke="#3d7bff" stroke-width="3" stroke-linecap="round" opacity=".9">' +
	[ 30, 42, 54, 66, 78, 90 ].map(p => '<path d="M' + p + ' 8v10M' + p + ' 102v10M8 ' + p + 'h10M102 ' + p + 'h10"/>').join('') + '</g>' +
	'<rect x="20" y="20" width="80" height="80" rx="14" fill="url(#apchip)" filter="url(#apglow)" opacity=".6"/>' +
	'<rect x="20" y="20" width="80" height="80" rx="14" fill="#0b1a46" stroke="#3d8bff" stroke-width="3"/>' +
	'<rect x="30" y="30" width="60" height="60" rx="9" fill="none" stroke="#2f6bff" stroke-width="2" opacity=".7"/>' +
	'<text x="60" y="64.5" text-anchor="middle" font-size="12.5" font-weight="700" fill="#e8efff" font-family="system-ui, sans-serif">OpenWrt</text></svg>';

const MTN = '<svg class="ap-hero-mtn" viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden="true">' +
	'<defs><linearGradient id="apmt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b4fa8"/><stop offset="1" stop-color="#0a1a4a"/></linearGradient>' +
	'<linearGradient id="apmt2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16306e"/><stop offset="1" stop-color="#071235"/></linearGradient></defs>' +
	'<path d="M0 120V70l60-28 45 22 70-44 60 38 40-16 75 34 60-24 90 40 100-10v38z" fill="url(#apmt)" opacity=".75"/>' +
	'<path d="M0 120V92l80-24 60 18 90-30 70 28 60-14 100 22 140-6v34z" fill="url(#apmt2)"/></svg>';

return view.extend({
	load() {
		return Promise.all([
			L.resolveDefault(callBoard(), {}),
			L.resolveDefault(uci.load('wireless'), null)
		]);
	},

	render(data) {
		this.board = data[0] || {};
		this.hist = loadHist();
		this.range = +(localStorage.getItem('ap-range') || 300);
		this.prev = null;
		this.cpuPrev = null;

		const card = (cls, kids) => E('div', { 'class': 'ap-card ' + (cls || '') }, kids);
		const statCard = (key, color, icon, label, href) => card('ap-stat', [
			html('span', { 'class': 'ap-stat-ico ' + color }, S(IC[icon])),
			E('div', { 'class': 'ap-stat-body' }, [
				E('span', { 'class': 'ap-stat-val', 'id': 'ap-v-' + key }, '–'),
				E('span', { 'class': 'ap-stat-lbl' }, label)
			]),
			E('div', { 'id': 'ap-sp-' + key, 'style': 'display:contents' }),
			href ? html('a', { 'class': 'ap-stat-go', 'href': href, 'aria-label': label }, S(IC.chev)) : ''
		]);

		const rangeSel = E('select', { 'class': 'ap-select', 'aria-label': _('Time range') }, [
			E('option', { 'value': '60' }, _('Last minute')),
			E('option', { 'value': '300' }, _('Last 5 minutes')),
			E('option', { 'value': '900' }, _('Last 15 minutes'))
		]);
		rangeSel.value = String(this.range);
		rangeSel.addEventListener('change', () => {
			this.range = +rangeSel.value;
			try { localStorage.setItem('ap-range', rangeSel.value); } catch (e) {}
			this.drawChart();
		});

		const act = (icon, label, href) => E('a', { 'class': 'ap-act', 'href': href }, [
			html('span', {}, S(IC[icon])), E('span', {}, label)
		]);

		const node = E('div', { 'class': 'ap-dash' }, [
			E('div', { 'class': 'ap-hero', 'id': 'ap-hero', 'style': '--ap-hero:url(' + L.env.media + '/hero.webp)' }, [
				html('div', { 'style': 'display:contents' }, MTN),
				E('div', { 'class': 'ap-hero-art' }),
				html('button', { 'type': 'button', 'class': 'ap-hero-edit', 'title': _('Change banner image'), 'aria-label': _('Change banner image'),
					'click': ui.createHandlerFn(this, 'editHero') }, S(IC.image)),
				E('div', { 'class': 'ap-hero-text' }, [
					E('h1', {}, _('Welcome to OpenWrt')),
					E('p', {}, _('Smarter control .. stronger network'))
				])
			]),

			E('div', { 'class': 'ap-stats' }, [
				statCard('clients', 'blue', 'users', _('Connected Clients'), L.url('admin/status/clients')),
				statCard('down', 'green', 'down', _('Download Speed')),
				statCard('up', 'purple', 'up', _('Upload Speed')),
				statCard('uptime', 'sky', 'clock', _('Uptime', 'ahmedpro'), L.url('admin/status/overview'))
			]),

			E('div', { 'class': 'ap-row2' }, [
				card('ap-usage', [
					E('div', { 'class': 'ap-card-head' }, [
						html('h3', {}, S(IC.bars)), E('span', { 'class': 'ap-fill' }), rangeSel
					]),
					E('div', { 'class': 'ap-legend' }, [
						E('span', {}, [ E('i', { 'style': 'background:#3b8bff' }), _('Download', 'ahmedpro') ]),
						E('span', {}, [ E('i', { 'style': 'background:#a855f7' }), _('Upload', 'ahmedpro') ])
					]),
					E('div', { 'id': 'ap-chart' })
				]),
				card('', [
					E('div', { 'class': 'ap-card-head' }, [ html('h3', {}, S(IC.signal)) ]),
					E('div', { 'class': 'ap-net-card' }, [
						E('div', { 'class': 'ap-globe', 'style': '--ap-globe:url(' + L.env.media + '/globe.webp)' }),
						E('div', {}, [
							E('div', { 'class': 'ap-net-state', 'id': 'ap-netstate' }, _('Checking…')),
							E('div', { 'class': 'ap-ping', 'id': 'ap-ping' }, ' '),
							E('div', { 'id': 'ap-sources' })
						])
					])
				])
			]),

			E('div', { 'class': 'ap-row3' }, [
				card('', [
					E('div', { 'class': 'ap-card-head' }, [ E('h3', {}, _('System Information')) ]),
					E('div', { 'class': 'ap-sys' }, [
						html('div', {}, CHIP),
						E('div', {}, [
							E('div', { 'class': 'ap-sys-name' }, this.board.model || this.board.hostname || 'OpenWrt'),
							E('div', { 'class': 'ap-sys-line' }, (this.board.release && this.board.release.description) || ''),
							E('div', { 'class': 'ap-sys-line' }, this.board.kernel ? 'Linux ' + this.board.kernel : ''),
							E('div', { 'class': 'ap-meter' }, [
								E('b', { 'id': 'ap-cpu-t' }, '–'),
								E('div', { 'class': 'ap-bar' }, E('i', { 'id': 'ap-cpu', 'style': 'width:0;background:#22c55e' })),
								E('em', {}, _('CPU'))
							]),
							E('div', { 'class': 'ap-meter' }, [
								E('b', { 'id': 'ap-mem-t' }, '–'),
								E('div', { 'class': 'ap-bar' }, E('i', { 'id': 'ap-mem', 'style': 'width:0;background:#a855f7' })),
								E('em', {}, _('Memory', 'ahmedpro'))
							])
						])
					])
				]),
				card('', [
					E('div', { 'class': 'ap-card-head' }, [ html('h3', {}, S(IC.wifi)) ]),
					E('div', { 'class': 'ap-wifi', 'id': 'ap-wifi' })
				]),
				card('', [
					E('div', { 'class': 'ap-card-head' }, [ html('h3', {}, S(IC.bolt)) ]),
					E('div', { 'class': 'ap-actions' }, [
						act('gear', _('Quick Settings'), L.url('admin/system/system')),
						act('backup', _('Backup', 'ahmedpro'), L.url('admin/system/flash')),
						act('update', _('Update System'), L.url('admin/system/flash')),
						act('reboot', _('Reboot', 'ahmedpro'), L.url('admin/system/reboot'))
					])
				])
			])
		]);

		/* card titles that sit next to an icon */
		const heads = node.querySelectorAll('.ap-card-head h3');
		heads[0].appendChild(document.createTextNode(_('Internet Usage')));
		heads[1].appendChild(document.createTextNode(_('Network Status')));
		heads[3].appendChild(document.createTextNode(_('Wireless Networks')));
		heads[4].appendChild(document.createTextNode(_('Quick Actions')));

		this.node = node;
		this.renderWifi();

		poll.add(L.bind(this.refresh, this), STEP);
		poll.add(L.bind(this.refreshSlow, this), 10);
		window.setTimeout(L.bind(this.refresh, this), 50);
		window.setTimeout(L.bind(this.refreshSlow, this), 80);

		const redraw = () => this.drawChart();
		window.addEventListener('resize', redraw);

		this.loadHero();
		return node;
	},

	$(id) { return this.node.querySelector('#' + id); },

	/* ------------------------------------------------ fast poll: traffic, cpu, memory, clients */
	refresh() {
		return Promise.all([
			L.resolveDefault(callDevices(), {}),
			L.resolveDefault(callDump(), []),
			L.resolveDefault(callInfo(), {}),
			L.resolveDefault(fs.read('/proc/stat'), ''),
			L.resolveDefault(fs.read('/proc/net/arp'), ''),
			L.resolveDefault(callLeases(), {})
		]).then(L.bind(function(r) {
			const devs = r[0] || {}, ifaces = r[1] || [], info = r[2] || {};

			/* internet-facing devices: interfaces holding a default route */
			const up = ifaces.filter(i => i.up && i.interface != 'loopback' &&
				(i.route || []).some(x => (x.target == '0.0.0.0' || x.target == '::') && x.mask == 0));
			up.sort((a, b) => (a.metric || 0) - (b.metric || 0));
			this.wans = up;

			const wdev = {};
			up.forEach(i => { const d = i.l3_device || i.device; if (d) wdev[d] = i.interface; });
			if (!Object.keys(wdev).length && devs['br-lan']) wdev['br-lan'] = 'lan';

			const now = Date.now() / 1000;
			const cur = {};
			let rx = 0, tx = 0;
			Object.keys(wdev).forEach(d => {
				const st = devs[d] && devs[d].stats;
				if (!st) return;
				cur[d] = [ +st.rx_bytes || 0, +st.tx_bytes || 0 ];
			});

			const rates = {};
			if (this.prev && now > this.prev.t) {
				const dt = now - this.prev.t;
				Object.keys(cur).forEach(d => {
					const p = this.prev.c[d];
					if (!p) return;
					let dr = (cur[d][0] - p[0]) / dt, dtx = (cur[d][1] - p[1]) / dt;
					if (dr < 0 || dtx < 0) return;
					if (d == 'br-lan' && wdev[d] == 'lan') { const t = dr; dr = dtx; dtx = t; }
					rates[d] = dr + dtx;
					rx += dr; tx += dtx;
				});
				this.hist.push([ Math.round(now), Math.round(rx), Math.round(tx) ]);
				const cut = now - KEEP;
				while (this.hist.length && this.hist[0][0] < cut) this.hist.shift();
				saveHist(this.hist);
			}
			this.prev = { t: now, c: cur };
			this.rates = rates;

			const last = this.hist.length ? this.hist[this.hist.length - 1] : [ 0, 0, 0 ];
			this.$('ap-v-down').textContent = fmtRate(last[1]);
			this.$('ap-v-up').textContent = fmtRate(last[2]);
			const tail = this.hist.slice(-30);
			this.$('ap-sp-down').innerHTML = sparkSVG(tail.map(x => x[1]), '#22c55e', 'apsd');
			this.$('ap-sp-up').innerHTML = sparkSVG(tail.map(x => x[2]), '#a855f7', 'apsu');

			this.$('ap-v-uptime').textContent = fmtUptime(info.uptime);

			/* memory */
			const m = info.memory || {};
			if (m.total) {
				const avail = m.available || ((m.free || 0) + (m.buffered || 0) + (m.cached || 0));
				const pct = Math.max(0, Math.min(100, Math.round((m.total - avail) / m.total * 100)));
				this.$('ap-mem').style.width = pct + '%';
				this.$('ap-mem-t').textContent = pct + '%';
			}

			/* cpu from /proc/stat deltas */
			const cl = String(r[3] || '').split('\n')[0].trim().split(/\s+/).slice(1).map(Number);
			if (cl.length >= 4) {
				const idle = cl[3] + (cl[4] || 0), total = cl.reduce((a, b) => a + b, 0);
				if (this.cpuPrev) {
					const dt = total - this.cpuPrev[1];
					const pct = dt > 0 ? Math.round((1 - (idle - this.cpuPrev[0]) / dt) * 100) : 0;
					this.$('ap-cpu').style.width = Math.max(0, pct) + '%';
					this.$('ap-cpu-t').textContent = Math.max(0, pct) + '%';
				}
				this.cpuPrev = [ idle, total ];
			}

			/* connected clients: complete ARP entries outside the WAN devices */
			const seen = {};
			String(r[4] || '').split('\n').slice(1).forEach(l => {
				const f = l.trim().split(/\s+/);
				if (f.length >= 6 && f[2] == '0x2' && !wdev[f[5]] && f[3] != '00:00:00:00:00:00')
					seen[f[3].toLowerCase()] = true;
			});
			let n = Object.keys(seen).length;
			if (!n && r[5] && Array.isArray(r[5].dhcp_leases)) n = r[5].dhcp_leases.length;
			this.$('ap-v-clients').textContent = String(n);

			this.drawChart();
			this.drawSources();
		}, this));
	},

	/* ------------------------------------------------ slow poll: ping, wifi state */
	refreshSlow() {
		const t0 = Date.now();
		return L.resolveDefault(fs.exec('/bin/ping', [ '-c', '1', '-W', '2', '1.1.1.1' ]), null).then(L.bind(function(res) {
			const out = res ? String(res.stdout || '') : '';
			const m = out.match(/time[=<]\s*([\d.]+)\s*ms/);
			const ok = (this.wans && this.wans.length) || (res && res.code === 0);
			const st = this.$('ap-netstate');
			st.className = 'ap-net-state' + (ok ? '' : ' down');
			st.innerHTML = '';
			st.appendChild(html('span', { 'style': 'display:contents' }, S(ok ? IC.check : IC.cross)));
			st.appendChild(document.createTextNode(ok ? _('Connected to Internet') : _('No Internet connection')));
			this.$('ap-ping').textContent = m ? _('Ping: %s ms').format(Math.round(+m[1])) : (ok ? _('Ping: %s ms').format('–') : ' ');
			void t0;
			return this.renderWifi(true);
		}, this));
	},

	drawSources() {
		const box = this.$('ap-sources');
		const wans = this.wans || [];
		const rates = this.rates || {};
		const total = wans.reduce((a, i) => a + (rates[i.l3_device || i.device] || 0), 0);
		const colors = [ '#22c55e', '#38bdf8', '#a855f7', '#f59e0b' ];
		const names = [ _('Primary source'), _('Secondary source'), _('Third source'), _('Fourth source') ];

		dom.content(box, wans.length ? wans.slice(0, 4).map((i, k) => {
			const r = rates[i.l3_device || i.device] || 0;
			const pct = total > 0 ? Math.max(4, Math.round(r / total * 100)) : (k == 0 ? 100 : 40);
			return E('div', { 'class': 'ap-src' }, [
				E('div', { 'class': 'ap-src-top' }, [
					E('i', { 'class': 'ap-src-dot', 'style': 'background:' + colors[k] + ';box-shadow:0 0 8px ' + colors[k] }),
					E('span', {}, names[k]),
					E('span', { 'class': 'ap-fill' }),
					E('small', {}, i.interface)
				]),
				E('div', { 'class': 'ap-bar' }, E('i', { 'style': 'width:' + pct + '%;background:' + colors[k] }))
			]);
		}) : E('div', { 'class': 'ap-empty' }, _('No active Internet source')));
	},

	/* ------------------------------------------------ traffic chart */
	drawChart() {
		const box = this.$('ap-chart');
		if (!box) return;

		const W = Math.max(320, box.clientWidth || 640), H = box.clientHeight > 100 ? box.clientHeight : (window.innerWidth <= 854 ? 180 : 210);
		const L0 = 48, R0 = 10, T0 = 10, B0 = 26;
		const now = Date.now() / 1000;
		/* while less history than the chosen range exists, stretch what we have */
		const first = this.hist.length ? this.hist[0][0] : now;
		const span = Math.max(60, Math.min(this.range, now - first));
		const from = now - span;
		const pts = this.hist.filter(x => x[0] >= from);
		const peak = Math.max.apply(null, [ 1 ].concat(pts.map(x => Math.max(x[1], x[2]))));
		const unit = unitOf(peak);
		const ymax = niceMax(peak / unit[1]) * unit[1];
		const X = t => L0 + (t - from) / span * (W - L0 - R0);
		const Y = v => T0 + (1 - v / ymax) * (H - T0 - B0);

		let g = '';
		for (let k = 0; k <= 2; k++) {
			const v = ymax * k / 2, y = Y(v);
			g += '<line x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y + '" y2="' + y + '" stroke="rgba(120,150,255,.14)"/>';
			g += '<text x="' + (L0 - 10) + '" y="' + (y + 4) + '" text-anchor="end">' + +(v / unit[1]).toFixed(1) + '</text>';
		}
		g += '<text x="4" y="' + (H - 6) + '">' + unit[0] + '</text>';

		const ticks = W < 560 ? 2 : 4;
		for (let k = 0; k <= ticks; k++) {
			const t = from + span * k / ticks, d = new Date(t * 1000);
			const lbl = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + (span < 300 ? ':' + ('0' + d.getSeconds()).slice(-2) : '');
			g += '<text x="' + X(t) + '" y="' + (H - 6) + '" text-anchor="' + (k == 0 ? 'start' : k == ticks ? 'end' : 'middle') + '">' + lbl + '</text>';
		}

		const series = (idx, color, id) => {
			if (pts.length < 2) return '';
			const p = pts.map(x => [ X(x[0]), Y(x[idx]) ]);
			const line = smooth(p);
			const every = Math.max(1, Math.round(pts.length / 12));
			let dots = '';
			p.forEach((q, i) => { if (i % every == 0 || i == p.length - 1) dots += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3.6" fill="' + color + '" stroke="rgba(255,255,255,.65)" stroke-width="1.2"/>'; });
			return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + color + '" stop-opacity=".55"/><stop offset="1" stop-color="' + color + '" stop-opacity=".04"/></linearGradient></defs>' +
				'<path d="' + line + 'L' + p[p.length - 1][0].toFixed(1) + ',' + Y(0) + 'L' + p[0][0].toFixed(1) + ',' + Y(0) + 'Z" fill="url(#' + id + ')"/>' +
				'<path d="' + line + '" fill="none" stroke="' + color + '" stroke-width="2.6" stroke-linecap="round"/>' + dots;
		};

		box.innerHTML = '<svg class="ap-chart" viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '">' + g +
			series(1, '#3b8bff', 'apcd') + series(2, '#a855f7', 'apcu') +
			(pts.length < 2 ? '<text x="' + (W / 2) + '" y="' + (H / 2) + '" text-anchor="middle">' + _('Collecting data…') + '</text>' : '') + '</svg>';
	},

	/* ------------------------------------------------ wireless radios */
	loadHero() {
		return fetch(L.env.media + '/hero.json?t=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' })
			.then(r => r.ok ? r.json() : null).catch(() => null)
			.then(cfg => { this.hero = cfg && cfg.v ? cfg : null; this.applyHero(); });
	},

	applyHero() {
		const el = document.getElementById('ap-hero');
		if (!el) return;
		const c = this.hero;
		el.style.setProperty('--ap-hero', 'url(' + (c ? L.env.media + '/hero-custom.jpg?v=' + c.v : L.env.media + '/hero.webp') + ')');
		el.classList.toggle('ap-hero-custom', !!c);
		el.classList.toggle('ap-hero-full', !!(c && c.full));
	},

	saveHero(cfg) {
		return fs.write(HERO_CONF, JSON.stringify(cfg) + '\n').then(() => { this.hero = cfg; this.applyHero(); });
	},

	uploadHero(full) {
		let uploaded = false;
		return ui.uploadFile(HERO_IMG).then(res => new Promise((ok, fail) => {
			uploaded = true;
			/* make sure the browser can actually show it before keeping it */
			const img = new Image();
			img.onload = () => ok(res);
			img.onerror = () => fail(new Error(_('The selected file is not a supported image (JPG, PNG, WebP, GIF).')));
			img.src = L.env.media + '/hero-custom.jpg?probe=' + Date.now();
		})).then(() => this.saveHero({ v: Date.now(), full: !!full }))
		.catch(err => {
			if (uploaded) {
				/* a file that is not an image: drop it so the banner keeps working */
				L.resolveDefault(fs.remove(HERO_IMG)).then(() => L.resolveDefault(fs.remove(HERO_CONF)));
				this.hero = null;
				ui.addNotification(null, E('p', err.message), 'error');
			}
			this.applyHero();
		});
	},

	resetHero() {
		return Promise.all([ L.resolveDefault(fs.remove(HERO_IMG)), L.resolveDefault(fs.remove(HERO_CONF)) ])
			.then(() => { this.hero = null; this.applyHero(); ui.hideModal(); });
	},

	editHero() {
		const c = this.hero;
		const prev = E('div', { 'class': 'ap-hero-prev', 'style': 'background-image:url(' +
			(c ? L.env.media + '/hero-custom.jpg?v=' + c.v : L.env.media + '/hero.webp') + ')' });
		const layout = E('select', { 'class': 'cbi-input-select' }, [
			E('option', { 'value': '0' }, _('Side picture (fades into the banner)')),
			E('option', { 'value': '1' }, _('Fill the whole banner'))
		]);
		layout.value = c && c.full ? '1' : '0';
		layout.addEventListener('change', () => { if (this.hero) this.saveHero({ v: this.hero.v, full: layout.value == '1' }); });

		ui.showModal(_('Banner image'), [
			prev,
			E('p', {}, _('Upload any picture (JPG, PNG, WebP). It is stored on the router and replaces the default banner picture.')),
			E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, _('Layout')),
				E('div', { 'class': 'cbi-value-field' }, layout)
			]),
			E('div', { 'class': 'right' }, [
				E('button', { 'class': 'btn', 'click': ui.hideModal }, _('Dismiss', 'ahmedpro')), ' ',
				c ? E('button', { 'class': 'btn cbi-button-reset', 'click': ui.createHandlerFn(this, 'resetHero') }, _('Restore default')) : '', ' ',
				E('button', { 'class': 'btn cbi-button-action important', 'click': ui.createHandlerFn(this, () => this.uploadHero(layout.value == '1')) }, _('Upload image'))
			])
		]);
	},

	renderWifi(reload) {
		const box = this.$('ap-wifi');
		const load = reload ? L.resolveDefault(uci.load('wireless'), null) : Promise.resolve();

		return load.then(L.bind(function() {
			if (this.wifiBusy) return;
			const radios = uci.sections('wireless', 'wifi-device');
			if (!radios.length) {
				dom.content(box, E('div', { 'class': 'ap-empty' }, _('No wireless radios found')));
				return;
			}

			dom.content(box, radios.map((r, k) => {
				const band = r.band || ((r.hwmode || '').match(/a/) ? '5g' : '2g');
				const label = { '2g': '2.4 GHz', '5g': '5 GHz', '6g': '6 GHz', '60g': '60 GHz' }[band] || band;
				const ifc = uci.sections('wireless', 'wifi-iface').filter(i => i.device == r['.name'] && i.mode != 'sta');
				const on = r.disabled != '1' && ifc.some(i => i.disabled != '1');
				const blue = band != '2g';
				const tog = E('button', {
					'type': 'button', 'role': 'switch', 'aria-checked': on ? 'true' : 'false',
					'class': 'ap-toggle' + (on ? ' on' : '') + (blue ? ' b' : ''),
					'aria-label': label
				});
				tog.addEventListener('click', ui.createHandlerFn(this, 'toggleRadio', r['.name'], !on, ifc.map(i => i['.name'])));

				return E('div', { 'class': 'ap-wifi-row' }, [
					html('span', { 'class': 'ap-wifi-ico ' + (blue ? 'b' : 'g') }, S(blue ? IC.ap : IC.router)),
					E('div', { 'class': 'ap-wifi-info' }, [
						E('div', { 'class': 'ap-wifi-band' }, E('bdi', { 'dir': 'ltr' }, label)),
						E('div', { 'class': 'ap-wifi-ssid' }, ifc.length ? 'SSID: ' + (ifc[0].ssid || '?') : _('No network'))
					]),
					tog
				]);
			}));
		}, this));
	},

	toggleRadio(radio, enable, ifaces) {
		this.wifiBusy = true;
		uci.set('wireless', radio, 'disabled', enable ? '0' : '1');
		if (enable)
			ifaces.forEach(i => uci.unset('wireless', i, 'disabled'));
		return uci.save()
			.then(() => ui.changes.apply(true))
			.finally(() => { this.wifiBusy = false; });
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
