'use strict';
'require view';
'require form';
'require fs';
'require dom';
'require uci';
'require ui';
'require poll';
'require tools.widgets as widgets';

/*
 * AHMED-VPS — استوديو أضواء Arcadyan AW1000
 * لوحة أمامية حيّة + تحكم كامل في كل ضوء
 */

const COLORS = {
	red: '#ff3b3b', green: '#22e06b', blue: '#3b82ff', yellow: '#ffd23b',
	cyan: '#22e0e0', magenta: '#e03be0', white: '#ffffff'
};
const COLOR_NAMES = [
	['red', _('Red')], ['green', _('Green')], ['blue', _('Blue')], ['yellow', _('Yellow')],
	['cyan', _('Cyan')], ['magenta', _('Magenta')], ['white', _('White')], ['off', _('Off')]
];

const SVG = {
	power:    '<path d="M12 3v8M6.3 6.3a8 8 0 1 0 11.4 0"/>',
	g5:       '<text x="12" y="16" text-anchor="middle" font-size="10" font-weight="800" stroke="none" fill="currentColor">5G</text>',
	signal:   '<path d="M4 20v-3M9 20v-7M14 20v-11M19 20V4"/>',
	internet: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
	wifi:     '<path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/>',
	phone:    '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
	wanport:  '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M7 7V4h10v3M8 13h8"/>'
};

const PANEL = [
	{ id: 'power',    label: _('Power'),  leds: ['green:power'] },
	{ id: 'g5',       label: '5G',      rgb: '5g' },
	{ id: 'signal',   label: _('Signal'), rgb: 'signal' },
	{ id: 'internet', label: _('Internet'), leds: ['green:internet'] },
	{ id: 'wifi',     label: _('Wi-Fi'), leds: ['green:wifi'] },
	{ id: 'phone',    label: _('Phone'),  leds: ['green:phone'] },
	{ id: 'wanport',  label: _('WAN port'), leds: ['90000.mdio-1:1c:green:wan'] }
];

const RAT_NAMES = { '5g': '5G', '4g': '4G LTE', '3g': '3G', '2g': '2G', 'none': _('No service') };

function getStatus() {
	return L.resolveDefault(fs.exec_direct('/usr/sbin/aw1000-ledd', ['status'], 'json'), null);
}

function icon(id) {
	const span = E('span', { 'class': 'aw-ico' });
	span.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + SVG[id] + '</svg>';
	return span;
}

function ledState(st, name) {
	const l = (st && st.leds || []).find(x => x.name == name);
	if (!l) return { exists: false };
	const blinking = ['timer', 'heartbeat', 'activity', 'netdev', 'pattern'].indexOf(l.trigger) >= 0;
	return { exists: true, on: l.brightness > 0 || (blinking && l.trigger != 'netdev'), blink: blinking && l.trigger != 'netdev', act: l.trigger == 'netdev', trigger: l.trigger };
}

function lampOf(st, p) {
	if (p.rgb) {
		const r = ledState(st, 'red:' + p.rgb), g = ledState(st, 'green:' + p.rgb), b = ledState(st, 'blue:' + p.rgb);
		const on = [r.on, g.on, b.on];
		let col = null;
		if (on[0] && on[1] && on[2]) col = COLORS.white;
		else if (on[0] && on[1]) col = COLORS.yellow;
		else if (on[1] && on[2]) col = COLORS.cyan;
		else if (on[0] && on[2]) col = COLORS.magenta;
		else if (on[0]) col = COLORS.red;
		else if (on[1]) col = COLORS.green;
		else if (on[2]) col = COLORS.blue;
		return { color: col, blink: r.blink || g.blink || b.blink, exists: r.exists || g.exists || b.exists };
	}
	const s = ledState(st, p.leds[0]);
	return { color: s.on ? COLORS.green : null, blink: s.blink, act: s.act, exists: s.exists };
}

function renderPanel(st) {
	const m = (st && st.modem) || {};
	const sig = +m.signal || 0;
	const net = st ? st.internet : 'unknown';

	const lamps = PANEL.map(p => {
		const s = lampOf(st, p);
		return E('div', {
			'class': 'aw-lamp' + (s.color ? ' lit' : '') + (s.blink ? ' blink' : '') + (s.act ? ' act' : '') + (s.exists ? '' : ' missing'),
			'style': s.color ? '--lamp:' + s.color : '',
			'title': p.label
		}, [ icon(p.id), E('small', {}, p.label) ]);
	});

	const pill = (k, v, cls) => E('div', { 'class': 'aw-pill ' + (cls || '') }, [ E('span', {}, k), E('b', {}, v) ]);

	return E('div', { 'class': 'aw-stage' }, [
		E('div', { 'class': 'aw-device' }, [
			E('div', { 'class': 'aw-brand' }, 'AHMED-VPS · AW1000'),
			E('div', { 'class': 'aw-lamps' }, lamps)
		]),
		E('div', { 'class': 'aw-pills' }, [
			pill(_('Network'), RAT_NAMES[m.rat] || '—', m.rat == '5g' ? 'blue' : (m.rat && m.rat != 'none' ? 'green' : 'red')),
			pill(_('Signal'), sig + '%', sig >= 60 ? 'green' : sig >= 35 ? 'yellow' : 'red'),
			pill('RSRP', m.rsrp ? m.rsrp + ' dBm' : '—'),
			pill(_('Internet'), net == 'ok' ? _('Connected') : net == 'fail' ? _('Offline') : net == 'none' ? _('No route') : '—', net == 'ok' ? 'green' : 'red'),
			pill(_('AT port'), m.port || '—'),
			pill(_('Engine'), st && st.running ? (st.dark ? _('Dark mode') : _('Running')) : _('Stopped'), st && st.running ? 'green' : 'red')
		]),
		E('div', { 'class': 'aw-meter' }, [ E('div', { 'style': 'width:' + sig + '%' }) ])
	]);
}

const CSS = `
.aw-stage{display:grid;gap:1rem;margin-bottom:1.25rem}
.aw-device{position:relative;padding:1.4rem 1.2rem 1rem;border-radius:22px;
 background:linear-gradient(160deg,#fbfbfd 0%,#e9ebf1 100%);box-shadow:0 18px 40px -18px rgba(0,0,0,.45),inset 0 1px 0 #fff;color:#4b5563}
:root[data-darkmode="true"] .aw-device{background:linear-gradient(160deg,#2a2f3a 0%,#161a22 100%);color:#9aa3b2;box-shadow:0 18px 40px -18px #000,inset 0 1px 0 rgba(255,255,255,.06)}
.aw-brand{font-size:.72rem;letter-spacing:.35em;text-transform:uppercase;opacity:.6;text-align:center;margin-bottom:1rem}
.aw-lamps{display:flex;justify-content:space-around;flex-wrap:wrap;gap:.8rem}
.aw-lamp{display:flex;flex-direction:column;align-items:center;gap:.45rem;min-width:62px;transition:all .3s}
.aw-lamp small{font-size:.72rem;opacity:.8}
.aw-ico{display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:rgba(127,127,127,.12);color:rgba(127,127,127,.55);transition:all .35s}
.aw-lamp.lit .aw-ico{color:var(--lamp);background:color-mix(in srgb,var(--lamp) 16%,transparent);
 box-shadow:0 0 14px color-mix(in srgb,var(--lamp) 70%,transparent),0 0 34px color-mix(in srgb,var(--lamp) 35%,transparent)}
.aw-lamp.blink .aw-ico{animation:awBlink 1s steps(2,start) infinite}
.aw-lamp.act .aw-ico{animation:awAct 1.6s ease-in-out infinite}
.aw-lamp.missing{opacity:.35}
@keyframes awBlink{to{opacity:.15}}
@keyframes awAct{50%{opacity:.55;transform:scale(.94)}}
.aw-pills{display:flex;flex-wrap:wrap;gap:.6rem}
.aw-pill{display:flex;flex-direction:column;padding:.55rem .9rem;border-radius:14px;min-width:110px;background:var(--background-color-medium);border:1px solid var(--border-color-medium)}
.aw-pill span{font-size:.72rem;opacity:.7}.aw-pill b{font-size:1rem;unicode-bidi:plaintext;text-align:start}
.aw-pill.green b{color:#16a34a}.aw-pill.red b{color:#dc2626}.aw-pill.yellow b{color:#ca8a04}.aw-pill.blue b{color:#2563eb}
.aw-meter{height:8px;border-radius:99px;background:rgba(127,127,127,.18);overflow:hidden}
.aw-meter div{height:100%;border-radius:99px;background:linear-gradient(90deg,#ef4444,#f59e0b 40%,#22c55e 75%);transition:width .6s}
[dir=rtl] .aw-meter div{background:linear-gradient(270deg,#ef4444,#f59e0b 40%,#22c55e 75%)}
.aw-sw{display:inline-block;width:.9em;height:.9em;border-radius:50%;margin-inline-end:.4em;vertical-align:-1px}
`;

function colorList(o) {
	COLOR_NAMES.forEach(c => o.value(c[0], c[1]));
	return o;
}

return view.extend({
	load() {
		return Promise.all([ uci.load('aw1000led'), getStatus() ]);
	},

	render([, status]) {
		const m = new form.Map('aw1000led', _('AW1000 LED Studio'),
			_('Full control of every LED on the router: RGB colours for the 5G and signal LEDs, signal strength and network type, real internet status, Wi-Fi, connected phone, night mode and stealth mode.'));

		/* ---------- general ---------- */
		let s = m.section(form.NamedSection, 'global', 'global', _('General settings'));
		s.tab('main', _('General'));
		s.tab('night', _('Night mode'));
		s.tab('modem', _('Modem'));

		let o = s.taboption('main', form.Flag, 'enabled', _('Enable LED engine'));
		o.rmempty = false;
		o = s.taboption('main', form.Flag, 'stealth', _('Stealth mode'), _('Turn every LED off.'));
		o.rmempty = false;

		o = s.taboption('night', form.Flag, 'night', _('Enable night mode'), _('Turn the LEDs off automatically during the selected hours.'));
		o.rmempty = false;
		const hours = (opt) => { for (let h = 0; h < 24; h++) opt.value(String(h), ('0' + h).slice(-2) + ':00'); return opt; };
		o = hours(s.taboption('night', form.ListValue, 'night_start', _('From')));
		o.depends('night', '1'); o.default = '23';
		o = hours(s.taboption('night', form.ListValue, 'night_end', _('To')));
		o.depends('night', '1'); o.default = '7';
		o = s.taboption('night', form.Flag, 'night_keep_power', _('Keep the power LED on'));
		o.depends('night', '1'); o.default = '1';

		o = s.taboption('modem', form.Value, 'at_port', _('AT port'), _('"auto" = ask QModem automatically.'));
		o.value('auto', _('Automatic'));
		['/dev/ttyUSB1', '/dev/ttyUSB2', '/dev/ttyUSB3', '/dev/ttyACM0'].forEach(p => o.value(p));
		o.default = 'auto';
		o = s.taboption('modem', form.Value, 'interval', _('Modem poll interval (seconds)'));
		o.datatype = 'range(3,300)'; o.default = '10';
		o = s.taboption('modem', form.Value, 'ping_host', _('Internet check host'));
		o.datatype = 'host'; o.default = '1.1.1.1';
		o = s.taboption('modem', form.Value, 'ping_host2', _('Fallback check host'));
		o.datatype = 'host'; o.default = '8.8.8.8';

		/* ---------- RGB LEDs ---------- */
		s = m.section(form.TypedSection, 'rgb', _('RGB LEDs (5G and signal)'));
		s.anonymous = false;
		s.addremove = false;
		s.sectiontitle = (sid) => '◉ ' + _(uci.get('aw1000led', sid, 'label') || sid);

		o = s.option(form.ListValue, 'mode', _('Mode'));
		o.value('network', _('Network type (5G / 4G / 3G)'));
		o.value('signal', _('Signal strength'));
		o.value('internet', _('Internet status'));
		o.value('static', _('Solid colour'));
		o.value('blink', _('Blinking colour'));
		o.value('cpu', _('CPU load'));
		o.value('rainbow', _('Rainbow'));
		o.value('off', _('Off'));

		o = colorList(s.option(form.ListValue, 'color', _('Colour')));
		o.depends('mode', 'static'); o.depends('mode', 'blink');

		o = s.option(form.Value, 'delay_on', _('On time (ms)'));
		o.datatype = 'range(50,10000)'; o.default = '500'; o.depends('mode', 'blink');
		o = s.option(form.Value, 'delay_off', _('Off time (ms)'));
		o.datatype = 'range(50,10000)'; o.default = '500'; o.depends('mode', 'blink');

		o = colorList(s.option(form.ListValue, 'color_5g', _('5G colour'))); o.default = 'blue'; o.depends('mode', 'network');
		o = colorList(s.option(form.ListValue, 'color_4g', _('4G colour'))); o.default = 'green'; o.depends('mode', 'network');
		o = colorList(s.option(form.ListValue, 'color_3g', _('3G colour'))); o.default = 'yellow'; o.depends('mode', 'network');

		o = s.option(form.Value, 'sig_good', _('Excellent signal threshold (%)'));
		o.datatype = 'range(1,100)'; o.default = '60'; o.depends('mode', 'signal');
		o = s.option(form.Value, 'sig_fair', _('Fair signal threshold (%)'));
		o.datatype = 'range(1,100)'; o.default = '35'; o.depends('mode', 'signal');
		o = colorList(s.option(form.ListValue, 'color_good', _('Excellent signal colour'))); o.default = 'green'; o.depends('mode', 'signal');
		o = colorList(s.option(form.ListValue, 'color_fair', _('Fair signal colour'))); o.default = 'yellow'; o.depends('mode', 'signal');
		o = colorList(s.option(form.ListValue, 'color_poor', _('Poor signal colour'))); o.default = 'red'; o.depends('mode', 'signal');

		o = colorList(s.option(form.ListValue, 'color_none', _('"No service" colour (blinking)')));
		o.default = 'red'; o.depends('mode', 'signal'); o.depends('mode', 'network');

		/* ---------- single-colour LEDs ---------- */
		s = m.section(form.TypedSection, 'led', _('Single-colour LEDs'));
		s.anonymous = false;
		s.addremove = false;
		s.sectiontitle = (sid) => '● ' + _(uci.get('aw1000led', sid, 'label') || sid);

		o = s.option(form.ListValue, 'mode', _('Mode'));
		o.value('default', _('System default'));
		o.value('on', _('Always on'));
		o.value('off', _('Off'));
		o.value('internet', _('Real internet status'));
		o.value('wifi', _('Wi-Fi activity'));
		o.value('tether', _('Phone connected over USB'));
		o.value('modem', _('Modem registered'));
		o.value('netdev', _('Network interface activity'));
		o.value('timer', _('Blink'));
		o.value('heartbeat', _('Heartbeat'));
		o.value('activity', _('CPU activity'));

		o = s.option(widgets.DeviceSelect, 'netdev_dev', _('Interface'));
		o.noaliases = true; o.depends('mode', 'netdev');
		o = s.option(form.MultiValue, 'netdev_mode', _('Reacts to'));
		o.value('link', _('Link')); o.value('tx', _('Transmit')); o.value('rx', _('Receive'));
		o.default = 'link tx rx'; o.depends('mode', 'netdev');

		o = s.option(form.Value, 'delay_on', _('On time (ms)'));
		o.datatype = 'range(50,10000)'; o.default = '500'; o.depends('mode', 'timer');
		o = s.option(form.Value, 'delay_off', _('Off time (ms)'));
		o.datatype = 'range(50,10000)'; o.default = '500'; o.depends('mode', 'timer');

		o = s.option(form.Button, '_test', _('Test'));
		o.inputtitle = _('Blink 3 times');
		o.inputstyle = 'action';
		o.onclick = function(ev, sid) {
			const sysfs = uci.get('aw1000led', sid, 'sysfs');
			ui.addNotification(null, E('p', _('Testing LED %s …').format(sysfs)), 'info');
			return fs.exec('/usr/sbin/aw1000-ledd', ['test', sysfs]);
		};

		poll.add(() => getStatus().then(st => {
			const box = document.getElementById('aw-live');
			if (box && st) dom.content(box, renderPanel(st));
		}), 2);

		return m.render().then(node => E([
			E('style', {}, CSS),
			E('div', { 'id': 'aw-live' }, renderPanel(status)),
			node
		]));
	}
});
