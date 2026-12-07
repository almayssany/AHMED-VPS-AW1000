'use strict';
'require baseclass';
'require ui';
'require rpc';

/*
 * AHMED Pro theme — sidebar, tab menu and live top bar
 * (internet status, router clock / date, dark-light switch, mobile drawer).
 * Licensed under the Apache License 2.0.
 */

const I = {
	home:    '<path fill="currentColor" stroke="none" d="M12 2.6 1.9 11.1a1 1 0 0 0 1.3 1.6l.8-.7V20a2 2 0 0 0 2 2h4v-6h4v6h4a2 2 0 0 0 2-2v-8l.8.7a1 1 0 0 0 1.3-1.6z"/>',
	globe:   '<circle cx="12" cy="12" r="9.2"/><path d="M2.8 12h18.4M12 2.8c2.6 2.6 3.8 5.8 3.8 9.2s-1.2 6.6-3.8 9.2M12 2.8C9.4 5.4 8.2 8.6 8.2 12s1.2 6.6 3.8 9.2M4.6 7h14.8M4.6 17h14.8"/>',
	lan:     '<circle cx="12" cy="5.5" r="2.8" fill="currentColor"/><circle cx="5" cy="18" r="2.8" fill="currentColor"/><circle cx="19" cy="18" r="2.8" fill="currentColor"/><path d="M12 8.3v4.2M12 12.5 6.4 15.8M12 12.5l5.6 3.3"/>',
	wifi:    '<path d="M2.5 9a14 14 0 0 1 19 0M5.8 12.6a9.2 9.2 0 0 1 12.4 0M9.1 16.1a4.5 4.5 0 0 1 5.8 0"/><circle cx="12" cy="19.4" r="1.6" fill="currentColor" stroke="none"/>',
	users:   '<circle cx="9" cy="7.5" r="3.6" fill="currentColor" stroke="none"/><path fill="currentColor" stroke="none" d="M2 19.5c0-3.6 3.1-6 7-6s7 2.4 7 6v.5H2z"/><circle cx="17.2" cy="8.4" r="2.8" fill="currentColor" stroke="none" opacity=".75"/><path fill="currentColor" stroke="none" opacity=".75" d="M17.3 13.2c2.9.1 4.7 2.2 4.7 5V20h-4.4v-.5c0-2.5-1-4.6-2.7-5.9.7-.3 1.5-.4 2.4-.4z"/>',
	scale:   '<path d="M12 3v18M7 21h10M4 7h16M12 4.5l-1.2 2.3"/><path d="M6.5 7 3.4 14h6.2zM17.5 7l-3.1 7h6.2z"/><path d="M3.4 14a3.1 3.1 0 0 0 6.2 0M14.4 14a3.1 3.1 0 0 0 6.2 0"/>',
	shield:  '<path fill="currentColor" stroke="none" d="M12 2 4 5v6.2c0 5 3.4 9.4 8 10.8 4.6-1.4 8-5.8 8-10.8V5z"/><path d="m8.6 12 2.4 2.4 4.6-4.6" stroke="var(--ap-bg2, #0b1638)" stroke-width="2.2"/>',
	lock:    '<rect x="4.5" y="10.5" width="15" height="11" rx="2.5" fill="currentColor" stroke="none"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" stroke-width="2.4"/><circle cx="12" cy="16" r="1.6" fill="var(--ap-bg2, #0b1638)" stroke="none"/>',
	grid:    '<rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" stroke="none"/><rect x="13" y="3" width="8" height="8" rx="2" fill="currentColor" stroke="none"/><rect x="3" y="13" width="8" height="8" rx="2" fill="currentColor" stroke="none"/><rect x="13" y="13" width="8" height="8" rx="2" fill="currentColor" stroke="none"/>',
	gear:    '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M10.3 2h3.4l.5 2.6c.6.2 1.2.5 1.8.9l2.4-1.1 2.4 2.4-1.1 2.4c.4.6.7 1.2.9 1.8l2.6.5v3.4l-2.6.5c-.2.6-.5 1.2-.9 1.8l1.1 2.4-2.4 2.4-2.4-1.1c-.6.4-1.2.7-1.8.9l-.5 2.6h-3.4l-.5-2.6c-.6-.2-1.2-.5-1.8-.9l-2.4 1.1-2.4-2.4 1.1-2.4c-.4-.6-.7-1.2-.9-1.8L2 13.7v-3.4l2.6-.5c.2-.6.5-1.2.9-1.8L4.4 5.6l2.4-2.4 2.4 1.1c.6-.4 1.2-.7 1.8-.9zM12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2z"/>',
	wrench:  '<path fill="currentColor" stroke="none" d="M20.8 6.2a5.6 5.6 0 0 1-7.4 6.6l-7.6 7.6a2.2 2.2 0 0 1-3.1-3.1l7.6-7.6a5.6 5.6 0 0 1 6.6-7.4l-3.3 3.3.5 3 3 .5z"/>',
	info:    '<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="M12 11v6" stroke="var(--ap-bg2, #0b1638)" stroke-width="2.4"/><circle cx="12" cy="7.5" r="1.4" fill="var(--ap-bg2, #0b1638)" stroke="none"/>',
	modem:   '<rect x="5" y="9" width="14" height="12" rx="2.5"/><path d="M9 9V3M15 9V5M8.5 15h.01M12 15h.01M15.5 15h.01"/>',
	chev:    '<path d="m9 6 6 6-6 6"/>'
};

const svg = (k, s) =>
	'<svg viewBox="0 0 24 24" width="' + (s || 24) + '" height="' + (s || 24) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + '</svg>';

const html = (tag, attrs, markup) => { const n = E(tag, attrs || {}); n.innerHTML = markup; return n; };

/*
 * The sidebar of the design. Each entry opens the first page that exists in
 * `paths`; `subs` lists LuCI menu categories (or single pages) shown in its
 * expandable sub-menu, so every installed LuCI page stays reachable.
 */
const ITEMS = [
	{ id: 'home',     title: 'Home',               icon: 'home',   paths: [ 'admin/status/dashboard', 'admin/status/overview' ] },
	{ id: 'internet', title: 'Internet',           icon: 'globe',  paths: [ 'admin/network/network' ],
	  subs: [ { cat: 'admin/network', skip: [ 'dhcp', 'wireless', 'firewall', 'diagnostics', 'mwan3', 'mwan' ] }, { cat: 'admin/modem' } ] },
	{ id: 'lan',      title: 'Local Network',      icon: 'lan',    paths: [ 'admin/network/dhcp' ] },
	{ id: 'wifi',     title: 'Wireless',           icon: 'wifi',   paths: [ 'admin/network/wireless' ] },
	{ id: 'clients',  title: 'Connected Clients',  icon: 'users',  paths: [ 'admin/status/clients' ] },
	{ id: 'balance',  title: 'Load Balancing',     icon: 'scale',  paths: [ 'admin/network/mwan3', 'admin/network/mwan', 'admin/services/mwan3' ], optional: true },
	{ id: 'filters',  title: 'Filters & Lists',    icon: 'shield', paths: [ 'admin/network/firewall' ] },
	{ id: 'vpn',      title: 'VPN',                icon: 'lock',   paths: [ 'admin/services/passwall2', 'admin/services/v2raya', 'admin/vpn' ],
	  subs: [ { page: 'admin/services/passwall2' }, { page: 'admin/services/v2raya' }, { cat: 'admin/vpn' } ] },
	{ id: 'apps',     title: 'Applications',       icon: 'grid',   paths: [ 'admin/services' ],
	  subs: [ { cat: 'admin/services', skip: [ 'passwall2', 'v2raya', 'mwan3' ] }, { rest: true } ] },
	{ id: 'system',   title: 'System',             icon: 'gear',   paths: [ 'admin/system/system', 'admin/system' ],
	  subs: [ { cat: 'admin/system' } ] },
	{ id: 'tools',    title: 'Tools',              icon: 'wrench', paths: [ 'admin/network/diagnostics' ] },
	{ sep: true },
	{ id: 'info',     title: 'System Information', icon: 'info',   paths: [ 'admin/status/overview' ],
	  subs: [ { cat: 'admin/status', skip: [ 'dashboard', 'clients' ] } ] }
];

/* top-level categories that have their own sidebar entry */
const OWNED = [ 'status', 'system', 'network', 'services', 'vpn', 'modem', 'logout' ];

const callInfo = rpc.declare({ object: 'system', method: 'info' });
const callDump = rpc.declare({ object: 'network.interface', method: 'dump', expect: { 'interface': [] } });

function store(k, v) {
	try {
		if (v === undefined) return localStorage.getItem(k);
		localStorage.setItem(k, v);
	} catch (e) {}
	return null;
}

function pad(n) { return (n < 10 ? '0' : '') + n; }

return baseclass.extend({
	__init__() {
		this.bindChrome();
		ui.menu.load().then(L.bind(this.render, this));

		if (L.env.sessionid) {
			this.startClock();
			this.startNet();
		}
	},

	/* ------------------------------------------------ menu tree helpers ---- */
	node(path) {
		let n = this.tree;
		for (const p of path.split('/')) {
			n = n && n.children ? n.children[p] : null;
			if (!n || !n.satisfied) return null;
		}
		return n;
	},

	kids(path) {
		const n = this.node(path);
		return n ? ui.menu.getChildren(n) : [];
	},

	render(tree) {
		this.tree = tree;
		this.renderNav();
		this.renderTabs();
	},

	renderNav() {
		const nav = document.querySelector('#ap-nav');
		const here = L.env.dispatchpath.join('/');
		const opened = (store('ap-open') || '').split(',');
		const built = [];

		ITEMS.forEach(it => {
			if (it.sep) { built.push({ sep: true }); return; }

			const main = it.paths.find(p => this.node(p));
			if (!main) return;

			const subs = [];
			(it.subs || []).forEach(s => {
				if (s.page) {
					const n = this.node(s.page);
					if (n) subs.push({ t: _(n.title), p: s.page });
				}
				else if (s.cat) {
					this.kids(s.cat).forEach(c => {
						if ((s.skip || []).indexOf(c.name) < 0)
							subs.push({ t: _(c.title), p: s.cat + '/' + c.name });
					});
				}
				else if (s.rest) {
					this.kids('admin').forEach(cat => {
						if (OWNED.indexOf(cat.name) >= 0) return;
						const ch = ui.menu.getChildren(cat);
						if (!ch.length) subs.push({ t: _(cat.title), p: 'admin/' + cat.name });
						ch.forEach(c => subs.push({ t: _(cat.title) + ' › ' + _(c.title), p: 'admin/' + cat.name + '/' + c.name }));
					});
				}
			});

			/* the longest matching path wins, so e.g. network/dhcp is "Local Network" */
			let score = -1;
			[ main ].concat(it.paths, subs.map(s => s.p)).forEach(p => {
				if (this.node(p) && (here == p || here.indexOf(p + '/') == 0) && p.length > score)
					score = p.length;
			});

			built.push({ it, main, subs, score });
		});

		let best = null;
		built.forEach(b => { if (!b.sep && b.score >= 0 && (!best || b.score > best.score)) best = b; });
		if (!best && (here == 'admin' || here == 'admin/status'))
			best = built.find(b => b.it && b.it.id == 'home');

		built.forEach(b => {
			if (b.sep) { nav.appendChild(E('div', { 'class': 'ap-nav-sep' })); return; }

			const active = (b === best);
			const open = b.subs.length && (active || opened.indexOf(b.it.id) >= 0);
			const item = E('div', { 'class': 'ap-item' + (active ? ' active' : '') + (open ? ' open' : ''), 'data-id': b.it.id });
			const link = E('a', { 'class': 'ap-link', 'href': L.url(b.main) }, [
				html('span', { 'style': 'display:contents' }, svg(b.it.icon)),
				E('span', { 'class': 'ap-link-t' }, _(b.it.title, 'ahmedpro'))
			]);
			const row = E('div', { 'class': 'ap-row' }, [ link ]);
			item.appendChild(row);

			if (b.subs.length) {
				const exp = html('button', { 'type': 'button', 'class': 'ap-exp', 'aria-label': _('Expand') }, svg('chev', 16));
				exp.addEventListener('click', ev => {
					ev.preventDefault();
					item.classList.toggle('open');
					store('ap-open', Array.prototype.map.call(nav.querySelectorAll('.ap-item.open'), x => x.dataset.id).join(','));
				});
				row.appendChild(exp);

				const ul = E('ul', { 'class': 'ap-sub' });
				b.subs.forEach(s => {
					const on = (here == s.p || here.indexOf(s.p + '/') == 0);
					ul.appendChild(E('li', {}, E('a', { 'href': L.url(s.p), 'class': on ? 'active' : '' }, s.t)));
				});
				item.appendChild(ul);
			}

			nav.appendChild(item);
		});
	},

	/* ------------------------------------------------ page tabs ---- */
	renderTabs() {
		const dp = L.env.dispatchpath;
		if (dp.length < 3) return;

		let node = this.tree, url = '';
		for (let i = 0; i < 3 && node; i++) {
			node = node.children ? node.children[dp[i]] : null;
			url += (url ? '/' : '') + dp[i];
		}
		if (node) this.renderTabLevel(node, url, 0);
	},

	renderTabLevel(tree, url, level) {
		const container = document.querySelector('#tabmenu');
		const children = ui.menu.getChildren(tree);
		if (!children.length || !container) return;

		const ul = E('ul', { 'class': 'tabs' });
		let activeNode = null;

		children.forEach(child => {
			const on = (L.env.dispatchpath[3 + level] == child.name);
			ul.appendChild(E('li', { 'class': 'tabmenu-item-%s %s'.format(child.name, on ? 'active' : '') }, [
				E('a', { 'href': L.url(url, child.name) }, [ _(child.title) ])
			]));
			if (on) activeNode = child;
		});

		container.appendChild(ul);
		container.style.display = '';

		if (activeNode)
			this.renderTabLevel(activeNode, url + '/' + activeNode.name, level + 1);
	},

	/* ------------------------------------------------ top bar ---- */
	bindChrome() {
		const root = document.documentElement;
		const body = document.body;

		const mode = document.querySelector('#ap-mode');
		if (mode) {
			const sync = () => mode.setAttribute('aria-checked', root.getAttribute('data-darkmode') == 'true' ? 'true' : 'false');
			sync();
			mode.addEventListener('click', () => {
				const dark = root.getAttribute('data-darkmode') != 'true';
				root.setAttribute('data-darkmode', dark ? 'true' : 'false');
				store('ap-mode', dark ? 'dark' : 'light');
				sync();
				document.dispatchEvent(new CustomEvent('ap-mode', { detail: { dark: dark } }));
			});
		}

		const burger = document.querySelector('#ap-burger');
		const scrim = document.querySelector('#ap-scrim');
		if (burger) burger.addEventListener('click', () => body.classList.toggle('ap-open'));
		if (scrim) scrim.addEventListener('click', () => body.classList.remove('ap-open'));
		document.addEventListener('keydown', ev => { if (ev.key == 'Escape') body.classList.remove('ap-open'); });
		document.addEventListener('click', ev => {
			if (ev.target.closest && ev.target.closest('#ap-nav a')) body.classList.remove('ap-open');
		});

		/* dismissible notices (e.g. "No password set") */
		document.querySelectorAll('.ap-dismiss[data-key]').forEach(box => {
			const key = 'ap-dismiss-' + box.dataset.key;
			if (store(key) == '1') { box.remove(); return; }
			const x = E('button', { 'type': 'button', 'class': 'ap-dismiss-x', 'aria-label': _('Dismiss', 'ahmedpro') }, '×');
			x.addEventListener('click', () => { store(key, '1'); box.remove(); });
			box.insertBefore(x, box.firstChild);
		});
	},

	startClock() {
		const clock = document.querySelector('#ap-clock span');
		const date = document.querySelector('#ap-date span');
		let offset = 0;

		const sync = () => L.resolveDefault(callInfo(), null).then(info => {
			if (info && info.localtime)
				offset = info.localtime * 1000 - Date.now();
		});

		const tick = () => {
			const d = new Date(Date.now() + offset);
			if (clock) clock.textContent = pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
			if (date) date.textContent = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
		};

		sync().then(tick);
		window.setInterval(tick, 1000);
		window.setInterval(sync, 300000);
	},

	startNet() {
		const box = document.querySelector('#ap-net');
		if (!box) return;

		const check = () => L.resolveDefault(callDump(), []).then(ifaces => {
			const up = ifaces.filter(i => i.up && i.interface != 'loopback' &&
				(i.route || []).some(r => (r.target == '0.0.0.0' || r.target == '::') && r.mask == 0));

			box.classList.toggle('up', up.length > 0);
			box.classList.toggle('down', up.length == 0);
			box.lastElementChild.textContent = up.length ? _('Connected to Internet') : _('No Internet connection');
			document.dispatchEvent(new CustomEvent('ap-net', { detail: { up: up } }));
		});

		check();
		window.setInterval(check, 10000);
	}
});
