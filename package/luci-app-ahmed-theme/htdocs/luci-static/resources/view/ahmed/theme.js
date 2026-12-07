'use strict';
'require view';
'require form';
'require uci';
'require ui';

/*
 * AHMED-VPS — استوديو الثيم
 * كل تعديل يظهر فوراً (معاينة حيّة) ويُحفظ عند الضغط على "حفظ وتطبيق".
 */

const FONTS = {
	system:  'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans Arabic", Tahoma, sans-serif',
	rounded: 'ui-rounded, "SF Pro Rounded", "Nunito", "Varela Round", system-ui, Tahoma, sans-serif',
	serif:   'ui-serif, Georgia, "Noto Naskh Arabic", "Times New Roman", serif',
	mono:    'ui-monospace, "JetBrains Mono", "Cascadia Code", Menlo, Consolas, monospace'
};

const PRESETS = [
	{ name: _('Violet Night'), a: '#7c3aed', b: '#06b6d4' },
	{ name: _('Ocean'),       a: '#2563eb', b: '#22d3ee' },
	{ name: _('Emerald'),         a: '#059669', b: '#84cc16' },
	{ name: _('Sunset'),         a: '#f97316', b: '#e11d48' },
	{ name: _('Rose'),         a: '#db2777', b: '#a855f7' },
	{ name: _('Gold'),         a: '#ca8a04', b: '#f97316' },
	{ name: _('Fire Red'),    a: '#dc2626', b: '#f59e0b' },
	{ name: _('Slate'),   a: '#475569', b: '#94a3b8' }
];

const DEFAULTS = {
	mode: 'auto', accent: '#7c3aed', accent2: '#06b6d4', background: 'aurora', bg_image: '',
	glass: '1', blur: '16', radius: '16', font_size: '14', font: 'system', density: 'comfortable',
	sidebar: 'left', sidebar_width: '260', direction: 'auto', animations: '1',
	brand: 'AHMED-VPS', subtitle: 'AW1000 · 5G Router', show_stats: '1', stats_interval: '5', custom_css: ''
};

/* ---- colour picker widget: text field + native colour swatch ---- */
const ColorValue = form.Value.extend({
	datatype: 'string',
	validate(sid, v) {
		return /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(v || '') ? true : _('Invalid colour, example: #7c3aed');
	},
	renderWidget(sid, idx, cfg) {
		const node = form.Value.prototype.renderWidget.apply(this, arguments);
		const text = node.querySelector('input');
		const pick = E('input', { 'type': 'color', 'class': 'ah-color', 'value': (cfg || this.default || '#7c3aed').slice(0, 7) });
		pick.addEventListener('input', () => {
			text.value = pick.value;
			['keyup', 'blur', 'change', 'input'].forEach(t => text.dispatchEvent(new Event(t, { bubbles: true })));
		});
		text.addEventListener('input', () => { if (/^#[0-9a-fA-F]{6}$/.test(text.value)) pick.value = text.value; });
		return E('div', { 'class': 'ah-color-row' }, [ pick, node ]);
	}
});

return view.extend({
	load() {
		return uci.load('ahmedtheme');
	},

	/* read current form values (falls back to saved / default) */
	val(name) {
		const o = this.opts[name];
		let v = o ? o.formvalue('main') : null;
		if (v == null || v === '') v = uci.get('ahmedtheme', 'main', name);
		return (v == null || v === '') ? DEFAULTS[name] : v;
	},

	preview() {
		const r = document.documentElement, b = document.body;
		const v = n => this.val(n);
		const glass = v('glass') == '1';

		r.style.setProperty('--ah-accent', v('accent'));
		r.style.setProperty('--ah-accent2', v('accent2'));
		r.style.setProperty('--ah-radius', (+v('radius')) + 'px');
		r.style.setProperty('--ah-blur', (glass ? +v('blur') : 0) + 'px');
		r.style.setProperty('--ah-font-size', (+v('font_size')) + 'px');
		r.style.setProperty('--ah-font', FONTS[v('font')] || FONTS.system);
		r.style.setProperty('--ah-sidebar-w', (+v('sidebar_width')) + 'px');
		r.style.setProperty('--ah-pad', v('density') == 'compact' ? '.6rem' : '1.1rem');
		if (v('background') == 'image' && v('bg_image'))
			r.style.setProperty('--ah-bg-image', 'url("' + v('bg_image').replace(/["()\\]/g, '') + '")');

		b.className = b.className.replace(/\bah-(bg|sidebar|density)-\S+|\bah-(glass|flat|anim|noanim)\b/g, '').trim() + ' ' + [
			'ah-bg-' + v('background'), 'ah-sidebar-' + v('sidebar'), 'ah-density-' + v('density'),
			glass ? 'ah-glass' : 'ah-flat', v('animations') == '1' ? 'ah-anim' : 'ah-noanim'
		].join(' ');

		const dir = v('direction');
		r.setAttribute('dir', dir == 'auto' ? (/^(ar|fa|he|ur)/.test(r.lang) ? 'rtl' : 'ltr') : dir);

		r.setAttribute('data-ah-mode', v('mode'));
		if (window.ahApplyMode) window.ahApplyMode(v('mode'));

		const brand = document.querySelector('.ah-brand-text b'), sub = document.querySelector('.ah-brand-text small');
		if (brand) brand.textContent = v('brand');
		if (sub) sub.textContent = v('subtitle');

		let style = document.getElementById('ah-custom-preview');
		if (!style) { style = E('style', { 'id': 'ah-custom-preview' }); document.head.appendChild(style); }
		style.textContent = v('custom_css') || '';

		const pv = document.getElementById('ah-pv');
		if (pv) pv.dataset.ok = '1';
	},

	setValue(name, value) {
		const o = this.opts[name];
		const w = o && o.getUIElement('main');
		if (w) { w.setValue(value); }
		const field = document.querySelector('[data-name="' + name + '"] input:not([type=color])');
		const pick = document.querySelector('[data-name="' + name + '"] input[type=color]');
		if (pick) pick.value = value;
		if (field) field.dispatchEvent(new Event('change', { bubbles: true }));
	},

	render() {
		this.opts = {};
		const add = (s, tab, cls, name, title, descr) => (this.opts[name] = s.taboption(tab, cls, name, title, descr));

		const m = new form.Map('ahmedtheme', _('Theme Studio'),
			_('Design your interface: colours, dark mode, glass, background, fonts, menu position, brand name and custom CSS. Every change is previewed instantly before saving.'));

		const s = m.section(form.NamedSection, 'main', 'theme');
		s.tab('colors', _('Colours & mode'));
		s.tab('surface', _('Background & glass'));
		s.tab('layout', _('Shape & layout'));
		s.tab('brand', _('Name & brand'));
		s.tab('advanced', _('Advanced'));

		/* colours */
		let o = add(s, 'colors', form.ListValue, 'mode', _('Display mode'));
		o.value('auto', _('Automatic (follow device)'));
		o.value('dark', _('Dark'));
		o.value('light', _('Light'));

		o = s.taboption('colors', form.DummyValue, '_presets', _('Colour presets'));
		o.render = () => E('div', { 'class': 'cbi-value' }, [
			E('label', { 'class': 'cbi-value-title' }, _('Colour presets')),
			E('div', { 'class': 'cbi-value-field ah-presets' }, PRESETS.map(p => E('button', {
				'type': 'button', 'class': 'ah-preset', 'title': p.name,
				'style': 'background:linear-gradient(135deg,' + p.a + ',' + p.b + ')',
				'click': ui.createHandlerFn(this, () => { this.setValue('accent', p.a); this.setValue('accent2', p.b); this.preview(); })
			}, E('span', {}, p.name))))
		]);

		o = add(s, 'colors', ColorValue, 'accent', _('Primary colour'));
		o.default = DEFAULTS.accent;
		o = add(s, 'colors', ColorValue, 'accent2', _('Secondary colour (gradient)'));
		o.default = DEFAULTS.accent2;

		/* surface */
		o = add(s, 'surface', form.ListValue, 'background', _('Background style'));
		o.value('aurora', _('Animated aurora'));
		o.value('mesh', _('Dot grid'));
		o.value('gradient', _('Soft gradient'));
		o.value('solid', _('Solid colour'));
		o.value('image', _('Image'));
		o = add(s, 'surface', form.Value, 'bg_image', _('Background image URL'), _('Example: /luci-static/ahmed/bg.jpg or an https link'));
		o.depends('background', 'image');
		o = add(s, 'surface', form.Flag, 'glass', _('Glass effect'));
		o.default = '1'; o.rmempty = false;
		o = add(s, 'surface', form.ListValue, 'blur', _('Blur strength'));
		[0, 4, 8, 12, 16, 20, 24, 32, 40].forEach(n => o.value(String(n), n + 'px'));
		o.depends('glass', '1');
		o = add(s, 'surface', form.Flag, 'animations', _('Animations & effects'), _('Turn off for maximum speed on slow devices.'));
		o.default = '1'; o.rmempty = false;

		/* layout */
		o = add(s, 'layout', form.ListValue, 'radius', _('Corner radius'));
		[0, 4, 8, 12, 16, 20, 24, 32].forEach(n => o.value(String(n), n + 'px'));
		o = add(s, 'layout', form.ListValue, 'font_size', _('Font size'));
		[12, 13, 14, 15, 16, 17, 18].forEach(n => o.value(String(n), n + 'px'));
		o = add(s, 'layout', form.ListValue, 'font', _('Font family'));
		o.value('system', _('System (default)'));
		o.value('rounded', _('Rounded'));
		o.value('serif', _('Classic (serif)'));
		o.value('mono', _('Monospace'));
		o = add(s, 'layout', form.ListValue, 'density', _('Density'));
		o.value('comfortable', _('Comfortable'));
		o.value('compact', _('Compact'));
		o = add(s, 'layout', form.ListValue, 'sidebar', _('Menu position'));
		o.value('left', _('Left'));
		o.value('right', _('Right'));
		o = add(s, 'layout', form.ListValue, 'sidebar_width', _('Menu width'));
		[200, 230, 260, 290, 320, 360].forEach(n => o.value(String(n), n + 'px'));
		o = add(s, 'layout', form.ListValue, 'direction', _('Page direction'));
		o.value('auto', _('Automatic (by language)'));
		o.value('rtl', _('Right to left (Arabic)'));
		o.value('ltr', _('Left to right'));

		/* brand */
		o = add(s, 'brand', form.Value, 'brand', _('Brand name'));
		o.default = DEFAULTS.brand;
		o = add(s, 'brand', form.Value, 'subtitle', _('Subtitle'));
		o.default = DEFAULTS.subtitle;
		o = add(s, 'brand', form.Flag, 'show_stats', _('Live stats in the top bar'), _('CPU, memory, uptime and 5G signal.'));
		o.default = '1'; o.rmempty = false;
		o = add(s, 'brand', form.ListValue, 'stats_interval', _('Refresh stats every'));
		[2, 3, 5, 10, 30, 60].forEach(n => o.value(String(n), _('%d seconds').format(n)));
		o.depends('show_stats', '1');

		/* advanced */
		o = add(s, 'advanced', form.TextValue, 'custom_css', _('Custom CSS'), _('Appended at the end of the theme. Example: .ah-sidebar { border-width: 2px }'));
		o.rows = 10;
		o.monospace = true;
		o = s.taboption('advanced', form.Button, '_reset', _('Restore defaults'));
		o.inputtitle = _('Reset theme');
		o.inputstyle = 'reset';
		o.onclick = ui.createHandlerFn(this, () => {
			Object.keys(DEFAULTS).forEach(k => uci.set('ahmedtheme', 'main', k, DEFAULTS[k]));
			try { localStorage.removeItem('ah-mode'); } catch (e) {}
			return uci.save().then(() => ui.changes.apply(true));
		});

		return m.render().then(node => {
			const live = () => window.requestAnimationFrame(() => this.preview());
			node.addEventListener('widget-change', live);
			node.addEventListener('input', live);
			node.addEventListener('change', live);

			return E([
				E('style', {}, `
					.ah-presets{display:flex;flex-wrap:wrap;gap:.6rem}
					.ah-preset{position:relative;width:92px;height:54px;border:0!important;border-radius:14px!important;cursor:pointer;color:#fff!important;
					  font-size:.75em!important;font-weight:700;display:flex;align-items:flex-end;padding:.4rem .5rem!important;box-shadow:0 10px 22px -12px rgba(0,0,0,.6)!important;transition:transform .15s}
					.ah-preset:hover{transform:translateY(-2px) scale(1.03)}
					.ah-preset span{text-shadow:0 1px 3px rgba(0,0,0,.45)}
					.ah-color-row{display:flex;align-items:center;gap:.6rem}
					.ah-color{width:46px;height:38px;padding:0!important;border:0!important;border-radius:12px!important;background:none;cursor:pointer}
					.ah-color::-webkit-color-swatch-wrapper{padding:0}.ah-color::-webkit-color-swatch{border:0;border-radius:12px}
					.ah-studio-hero{display:flex;align-items:center;gap:1rem;padding:1.2rem 1.4rem;margin-bottom:1.1rem;border-radius:calc(var(--ah-radius) + 4px);
					  color:#fff;background:linear-gradient(135deg,var(--ah-accent),var(--ah-accent2));box-shadow:0 20px 40px -22px var(--ah-accent)}
					.ah-studio-hero b{font-size:1.25em}.ah-studio-hero p{margin:.2rem 0 0;opacity:.9}
					.ah-studio-hero kbd{background:rgba(255,255,255,.2);color:#fff;border-color:rgba(255,255,255,.3)}
				`),
				E('div', { 'class': 'ah-studio-hero', 'id': 'ah-pv' }, [
					E('div', {}, [
						E('b', {}, _('🎨 Live preview')),
						E('p', {}, [ _('Change any setting and see the result instantly. Press'), ' ', E('kbd', {}, 'Ctrl K'), ' ', _('on any page for quick search.') ])
					])
				]),
				node
			]);
		});
	},

	handleSaveApply(ev, mode) {
		try { localStorage.removeItem('ah-mode'); } catch (e) {}
		return this.super('handleSaveApply', [ ev, mode ]);
	}
});
