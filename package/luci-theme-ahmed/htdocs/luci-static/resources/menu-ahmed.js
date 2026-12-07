'use strict';
'require baseclass';
'require ui';
'require rpc';
'require fs';
'require poll';

/*
 * AHMED-VPS theme — navigation, command palette (Ctrl+K), live stats, dark/light toggle
 * Licensed under the Apache License 2.0.
 */

const ICONS = {
	status:   '<path d="M3 12h4l3 8 4-16 3 8h4"/>',
	system:   '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
	services: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
	network:  '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
	vpn:      '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
	modem:    '<path d="M12 10v11M8 21h8M5 7a9.9 9.9 0 0 1 14 0M8 10a5 5 0 0 1 8 0"/><circle cx="12" cy="10" r="1.5"/>',
	nas:      '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
	statistics: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
	logout:   '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
	_default: '<circle cx="12" cy="12" r="4"/>'
};

const svg = (body, size) =>
	'<svg viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';

const html = (tag, attrs, markup) => { const n = E(tag, attrs || {}); n.innerHTML = markup; return n; };

const callSystemInfo = rpc.declare({ object: 'system', method: 'info' });

function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }

function fmtUptime(s) {
	const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
	return (d ? _('%dd').format(d) + ' ' : '') + (h ? _('%dh').format(h) + ' ' : '') + _('%dm').format(m);
}

return baseclass.extend({
	__init__() {
		this.entries = [];
		ui.menu.load().then(L.bind(this.render, this));
		this.bindChrome();
		if (L.env.sessionid && window.AHMED && window.AHMED.stats)
			this.startStats();
	},

	/* ------------------------------------------------ menu ---- */
	render(tree) {
		this.tree = tree;
		this.renderModeMenu(tree);

		let node = tree, url = '';
		if (L.env.dispatchpath.length >= 3) {
			for (let i = 0; i < 3 && node; i++) {
				node = node.children[L.env.dispatchpath[i]];
				url = url + (url ? '/' : '') + L.env.dispatchpath[i];
			}
			if (node)
				this.renderTabMenu(node, url);
		}

		this.renderCrumbs(tree);
	},

	renderModeMenu(tree) {
		const ul = document.querySelector('#modemenu');
		const children = ui.menu.getChildren(tree);

		children.forEach((child, index) => {
			const isActive = L.env.requestpath.length ? child.name === L.env.requestpath[0] : index === 0;

			ul.appendChild(E('li', { 'class': isActive ? 'active' : '' }, [
				E('a', { 'href': L.url(child.name) }, [ _(child.title) ])
			]));

			if (isActive)
				this.renderSidebar(child, child.name);
		});

		if (ul.children.length > 1)
			ul.style.display = '';
	},

	renderSidebar(root, base) {
		const nav = document.querySelector('#ah-nav');
		const cats = ui.menu.getChildren(root);
		const openSaved = (store('ah-open') || '').split(',');

		cats.forEach(cat => {
			const curl = base + '/' + cat.name;
			const subs = ui.menu.getChildren(cat);
			const active = L.env.dispatchpath[1] == cat.name;
			const ico = html('span', { 'class': 'ah-nav-ico' }, svg(ICONS[cat.name] || ICONS._default));

			if (!subs.length) {
				nav.appendChild(E('a', { 'class': 'ah-nav-link ah-top-link' + (active ? ' active' : ''), 'href': L.url(curl) }, [ ico, E('span', {}, _(cat.title)) ]));
				this.entries.push({ t: _(cat.title), p: '', u: L.url(curl) });
				return;
			}

			const group = E('div', { 'class': 'ah-group' + ((active || openSaved.indexOf(cat.name) >= 0) ? ' open' : '') + (active ? ' active' : ''), 'data-name': cat.name });
			const head = E('button', { 'type': 'button', 'class': 'ah-group-head' }, [
				ico, E('span', {}, _(cat.title)),
				html('i', { 'class': 'ah-chev' }, svg('<path d="m9 6 6 6-6 6"/>', 14))
			]);
			head.addEventListener('click', () => {
				group.classList.toggle('open');
				const open = [].slice.call(nav.querySelectorAll('.ah-group.open')).map(g => g.dataset.name);
				store('ah-open', open.join(','));
			});

			const list = E('ul', { 'class': 'ah-sub' });
			subs.forEach(sub => {
				const surl = curl + '/' + sub.name;
				const sactive = active && L.env.dispatchpath[2] == sub.name;
				list.appendChild(E('li', {}, E('a', { 'class': 'ah-nav-link' + (sactive ? ' active' : ''), 'href': L.url(surl) }, _(sub.title))));
				this.entries.push({ t: _(sub.title), p: _(cat.title), u: L.url(surl) });

				ui.menu.getChildren(sub).forEach(tab => {
					this.entries.push({ t: _(tab.title), p: _(cat.title) + ' › ' + _(sub.title), u: L.url(surl, tab.name) });
				});
			});

			group.appendChild(head);
			group.appendChild(list);
			nav.appendChild(group);
		});
	},

	renderTabMenu(tree, url, level) {
		const container = document.querySelector('#tabmenu');
		const ul = E('ul', { 'class': 'tabs' });
		const children = ui.menu.getChildren(tree);
		let activeNode = null;

		children.forEach(child => {
			const isActive = (L.env.dispatchpath[3 + (level || 0)] == child.name);
			ul.appendChild(E('li', { 'class': 'tabmenu-item-%s %s'.format(child.name, isActive ? 'active' : '') }, [
				E('a', { 'href': L.url(url, child.name) }, [ _(child.title) ])
			]));
			if (isActive)
				activeNode = child;
		});

		if (ul.children.length == 0)
			return E([]);

		container.appendChild(ul);
		container.style.display = '';

		if (activeNode)
			this.renderTabMenu(activeNode, url + '/' + activeNode.name, (level || 0) + 1);

		return ul;
	},

	renderCrumbs(tree) {
		const box = document.querySelector('#ah-crumbs');
		const parts = [];
		let node = tree;

		for (let i = 0; i < L.env.dispatchpath.length && node; i++) {
			node = node.children ? node.children[L.env.dispatchpath[i]] : null;
			if (node && node.title && i > 0)
				parts.push(_(node.title));
		}

		if (!box || !parts.length)
			return;

		box.innerHTML = '';
		parts.forEach((p, i) => {
			if (i) box.appendChild(E('span', { 'class': 'ah-sep' }, '›'));
			box.appendChild(E(i == parts.length - 1 ? 'b' : 'span', {}, p));
		});
	},

	/* ------------------------------------------------ chrome ---- */
	bindChrome() {
		const root = document.documentElement;

		const burger = document.querySelector('#ah-burger');
		if (burger)
			burger.addEventListener('click', () => {
				if (window.innerWidth <= 992) {
					document.body.classList.toggle('ah-open');
				} else {
					root.classList.toggle('ah-collapsed');
					store('ah-side', root.classList.contains('ah-collapsed') ? '0' : '1');
				}
			});

		const scrim = document.querySelector('#ah-scrim');
		if (scrim)
			scrim.addEventListener('click', () => document.body.classList.remove('ah-open'));

		const modeBtn = document.querySelector('#ah-mode-btn');
		if (modeBtn)
			modeBtn.addEventListener('click', () => {
				const next = root.getAttribute('data-darkmode') == 'true' ? 'light' : 'dark';
				store('ah-mode', next);
				window.ahApplyMode && window.ahApplyMode(next);
			});

		document.querySelectorAll('.ah-dismiss').forEach(box => {
			const key = box.dataset.key;
			if (store(key) == '1') { box.remove(); return; }
			const x = E('button', { 'type': 'button', 'class': 'ah-x', 'title': _('Dismiss') }, '×');
			x.addEventListener('click', () => { store(key, '1'); box.remove(); });
			box.insertBefore(x, box.firstChild);
		});

		/* command palette */
		const pal = document.querySelector('#ah-palette');
		const input = document.querySelector('#ah-palette-input');
		const list = document.querySelector('#ah-palette-list');
		const searchBtn = document.querySelector('#ah-search-btn');
		if (!pal || !input || !list)
			return;

		let sel = 0, shown = [];

		const draw = () => {
			const q = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
			shown = this.entries.filter(e => {
				const hay = (e.t + ' ' + e.p).toLowerCase();
				return q.every(w => hay.indexOf(w) >= 0);
			}).slice(0, 60);
			sel = Math.min(sel, Math.max(shown.length - 1, 0));
			list.innerHTML = '';
			shown.forEach((e, i) => {
				const li = E('li', { 'class': i == sel ? 'sel' : '' }, [ E('b', {}, e.t), e.p ? E('small', {}, e.p) : '' ]);
				li.addEventListener('mousedown', ev => { ev.preventDefault(); location.href = e.u; });
				list.appendChild(li);
			});
			if (!shown.length)
				list.appendChild(E('li', { 'class': 'ah-empty' }, '—'));
		};

		const open = () => { pal.hidden = false; input.value = ''; sel = 0; draw(); setTimeout(() => input.focus(), 10); };
		const close = () => { pal.hidden = true; };

		if (searchBtn) searchBtn.addEventListener('click', open);
		pal.addEventListener('mousedown', ev => { if (ev.target === pal) close(); });
		input.addEventListener('input', () => { sel = 0; draw(); });
		input.addEventListener('keydown', ev => {
			if (ev.key == 'ArrowDown') { sel = Math.min(sel + 1, shown.length - 1); draw(); ev.preventDefault(); }
			else if (ev.key == 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(); ev.preventDefault(); }
			else if (ev.key == 'Enter' && shown[sel]) { location.href = shown[sel].u; }
			else if (ev.key == 'Escape') close();
		});

		document.addEventListener('keydown', ev => {
			const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName);
			if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() == 'k') { ev.preventDefault(); pal.hidden ? open() : close(); }
			else if (ev.key == '/' && !typing && pal.hidden) { ev.preventDefault(); open(); }
		});
	},

	/* ------------------------------------------------ stats ---- */
	startStats() {
		const box = document.querySelector('#ah-stats');
		if (!box)
			return;

		const pill = (cls, label, value, pct) => {
			const p = E('div', { 'class': 'ah-stat ' + cls, 'title': label }, [
				E('span', {}, label), E('b', {}, value)
			]);
			if (pct != null)
				p.appendChild(E('i', { 'style': 'width:' + Math.max(0, Math.min(100, pct)) + '%' }));
			return p;
		};

		const tick = () => Promise.all([
			L.resolveDefault(callSystemInfo(), null),
			L.resolveDefault(fs.read('/var/run/aw1000led/modem.json'), null)
		]).then(([info, modem]) => {
			const out = [];
			if (info) {
				const mem = info.memory || {};
				const used = mem.total ? Math.round((mem.total - (mem.available || mem.free || 0)) / mem.total * 100) : 0;
				const load = info.load ? (info.load[0] / 65536) : 0;
				out.push(pill('cpu', 'CPU', load.toFixed(2), load * 25));
				out.push(pill('ram', 'RAM', used + '%', used));
				out.push(pill('up', '⏱', fmtUptime(info.uptime || 0)));
			}
			try {
				const m = modem ? JSON.parse(modem) : null;
				if (m && m.rat && m.rat != 'none')
					out.push(pill('sig', m.rat.toUpperCase(), (m.signal || 0) + '%', m.signal || 0));
			} catch (e) {}
			box.innerHTML = '';
			out.forEach(p => box.appendChild(p));
		});

		tick();
		poll.add(tick, (window.AHMED && window.AHMED.interval) || 5);
	}
});
