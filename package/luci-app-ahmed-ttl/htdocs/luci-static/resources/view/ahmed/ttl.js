'use strict';
'require view';
'require form';
'require fs';
'require dom';
'require uci';
'require poll';
'require tools.widgets as widgets';

/* AHMED-VPS — TTL / Hop-Limit لكل واجهة شبكة على حدة */

const PRESETS = [
	['64',  _('64 — Android / iPhone / Linux')],
	['65',  _('65 — hide tethering (phone 64 + 1)')],
	['117', '117'],
	['128', _('128 — Windows')],
	['129', '129'],
	['255', _('255 — maximum')]
];

function getStatus() {
	return L.resolveDefault(fs.exec_direct('/usr/sbin/ahmed-ttl', ['json'], 'json'), {});
}

function renderStatus(data) {
	const rules = (data && Array.isArray(data.rules)) ? data.rules : [];
	const active = !!(data && data.active);

	return E('div', { 'class': 'ahmed-ttl-status' }, [
		E('div', { 'class': 'ahmed-ttl-badge ' + (active ? 'on' : 'off') }, [
			E('span', { 'class': 'dot' }),
			active ? _('TTL engine running') : _('TTL engine stopped')
		]),
		rules.length
			? E('div', { 'class': 'ahmed-ttl-chips' }, rules.map(r => {
				const m = r.match(/^([io])ifname "([^"]+)" (ip6?) \w+ set (\d+)/);
				if (!m) return E('code', {}, r);
				return E('span', { 'class': 'ahmed-ttl-chip' }, [
					E('b', {}, m[2]),
					E('span', {}, (m[1] == 'o' ? '⬆ ' : '⬇ ') + (m[3] == 'ip6' ? 'HL ' : 'TTL ') + m[4])
				]);
			}))
			: E('em', {}, _('No active rules'))
	]);
}

return view.extend({
	load() {
		return Promise.all([ uci.load('ahmed_ttl'), getStatus() ]);
	},

	render([, status]) {
		const m = new form.Map('ahmed_ttl', _('TTL per interface'),
			_('Set the IPv4 TTL and IPv6 Hop-Limit separately for every network interface. Typical use: TTL = 65 on the 5G modem or phone link so the operator cannot detect tethering.'));

		let s = m.section(form.NamedSection, 'global', 'global');
		let o = s.option(form.Flag, 'enabled', _('Enable TTL engine'));
		o.rmempty = false;

		s = m.section(form.GridSection, 'rule', _('Rules'));
		s.anonymous = true;
		s.addremove = true;
		s.sortable = true;
		s.nodescriptions = true;
		s.addbtntitle = _('Add rule');

		o = s.option(form.Flag, 'enabled', _('On'));
		o.default = '1';
		o.editable = true;
		o.rmempty = false;

		o = s.option(form.Value, 'name', _('Name'));
		o.placeholder = _('Example: 5G modem');

		o = s.option(widgets.NetworkSelect, 'interface', _('Interface'),
			_('Logical interface (wan, tether, modem…) — its real device is detected automatically every time it connects.'));
		o.nocreate = true;
		o.optional = true;

		o = s.option(widgets.DeviceSelect, 'device', _('Device'),
			_('Or pick a network device directly (wwan0, usb0, eth1 …).'));
		o.noaliases = true;
		o.optional = true;

		o = s.option(form.ListValue, 'direction', _('Direction'));
		o.value('out', _('⬆ Outgoing'));
		o.value('in', _('⬇ Incoming'));
		o.value('both', _('⬍ Both'));
		o.default = 'out';

		o = s.option(form.Value, 'ttl', 'TTL');
		PRESETS.forEach(p => o.value(p[0], p[1]));
		o.datatype = 'range(1,255)';
		o.default = '64';
		o.rmempty = false;

		o = s.option(form.Flag, 'hoplimit', 'IPv6 Hop-Limit', _('Apply the same value to IPv6'));
		o.default = '1';
		o.rmempty = false;

		poll.add(() => getStatus().then(st => {
			const box = document.getElementById('ahmed-ttl-live');
			if (box) dom.content(box, renderStatus(st));
		}), 5);

		return m.render().then(node => E([
			E('style', {}, `
				.ahmed-ttl-status{display:flex;flex-wrap:wrap;align-items:center;gap:.75rem}
				.ahmed-ttl-badge{display:inline-flex;align-items:center;gap:.5rem;padding:.35rem .9rem;border-radius:999px;font-weight:600;font-size:.9em}
				.ahmed-ttl-badge.on{background:rgba(34,197,94,.15);color:#16a34a}
				.ahmed-ttl-badge.off{background:rgba(239,68,68,.15);color:#dc2626}
				.ahmed-ttl-badge .dot{width:.6rem;height:.6rem;border-radius:50%;background:currentColor;box-shadow:0 0 8px currentColor}
				.ahmed-ttl-chips{display:flex;flex-wrap:wrap;gap:.5rem}
				.ahmed-ttl-chip{unicode-bidi:isolate;direction:ltr;display:inline-flex;gap:.4rem;padding:.3rem .7rem;border-radius:.6rem;background:var(--ahmed-accent-soft,rgba(99,102,241,.12));font-size:.85em}
				#ahmed-ttl-live{margin:0 0 1rem;padding:1rem;border-radius:var(--ahmed-radius,14px);background:var(--background-color-medium)}
			`),
			E('div', { 'id': 'ahmed-ttl-live' }, renderStatus(status)),
			node
		]));
	}
});
