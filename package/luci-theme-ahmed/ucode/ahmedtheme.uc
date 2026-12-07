// AHMED-VPS theme settings loader — installed as /usr/share/ucode/luci/ahmedtheme.uc
'use strict';

import { cursor } from 'uci';

function hex(v, d) { return match(v ?? '', /^#[0-9a-fA-F]{3,8}$/) ? v : d; }
function num(v, d, lo, hi) { const n = +(v ?? 'x'); return (n >= lo && n <= hi) ? n : d; }
function oneof(v, list, d) { return (index(list, v) >= 0) ? v : d; }
function flag(v, d) { return (v == null) ? d : (v != '0' && v != 'false' && v != 'off'); }

export function load() {
	const c = cursor();
	const t = c.get_all('ahmedtheme', 'main') ?? {};

	return {
		mode:           oneof(t.mode, [ 'auto', 'dark', 'light' ], 'auto'),
		accent:         hex(t.accent, '#7c3aed'),
		accent2:        hex(t.accent2, '#06b6d4'),
		background:     oneof(t.background, [ 'aurora', 'mesh', 'gradient', 'solid', 'image' ], 'aurora'),
		bg_image:       replace(t.bg_image ?? '', /[^A-Za-z0-9_.:\/?=&%#~+@-]/g, ''),
		glass:          flag(t.glass, true),
		blur:           num(t.blur, 16, 0, 40),
		radius:         num(t.radius, 16, 0, 32),
		font_size:      num(t.font_size, 14, 11, 20),
		font:           oneof(t.font, [ 'system', 'rounded', 'serif', 'mono' ], 'system'),
		density:        oneof(t.density, [ 'compact', 'comfortable' ], 'comfortable'),
		sidebar:        oneof(t.sidebar, [ 'left', 'right' ], 'left'),
		sidebar_width:  num(t.sidebar_width, 260, 200, 360),
		direction:      oneof(t.direction, [ 'auto', 'ltr', 'rtl' ], 'auto'),
		animations:     flag(t.animations, true),
		brand:          t.brand ?? 'AHMED-VPS',
		subtitle:       t.subtitle ?? '',
		show_stats:     flag(t.show_stats, true),
		stats_interval: num(t.stats_interval, 5, 2, 60),
		custom_css:     replace(t.custom_css ?? '', /<\/?style/gi, '')
	};
};

const FONTS = {
	system:  'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans Arabic", Tahoma, sans-serif',
	rounded: 'ui-rounded, "SF Pro Rounded", "Nunito", "Varela Round", system-ui, Tahoma, sans-serif',
	serif:   'ui-serif, Georgia, "Noto Naskh Arabic", "Times New Roman", serif',
	mono:    'ui-monospace, "JetBrains Mono", "Cascadia Code", Menlo, Consolas, monospace'
};

export function css(T) {
	let s = ':root{' +
		'--ah-accent:' + T.accent + ';' +
		'--ah-accent2:' + T.accent2 + ';' +
		'--ah-radius:' + T.radius + 'px;' +
		'--ah-blur:' + (T.glass ? T.blur : 0) + 'px;' +
		'--ah-font-size:' + T.font_size + 'px;' +
		'--ah-font:' + FONTS[T.font] + ';' +
		'--ah-sidebar-w:' + T.sidebar_width + 'px;' +
		'--ah-pad:' + (T.density == 'compact' ? '.6rem' : '1.1rem') + ';' +
		'--ah-glass:' + (T.glass ? '1' : '0') + ';' +
		(T.background == 'image' && T.bg_image ? '--ah-bg-image:url("' + T.bg_image + '");' : '') +
		'}';

	if (T.custom_css)
		s += '\n' + T.custom_css;

	return s;
};

export function body_classes(T) {
	return join(' ', [
		'ah-bg-' + T.background,
		'ah-sidebar-' + T.sidebar,
		'ah-density-' + T.density,
		T.glass ? 'ah-glass' : 'ah-flat',
		T.animations ? 'ah-anim' : 'ah-noanim'
	]);
};

export function dir(T, lang) {
	if (T.direction != 'auto')
		return T.direction;

	return (index([ 'ar', 'fa', 'he', 'ur' ], lang) >= 0) ? 'rtl' : 'ltr';
};
