const DEFAULT_LABEL_HEIGHT = 0.45;
const labelsById = new Map();
const labelEntriesById = new Map();
let lastLabelSnapMs = 0;

const buildLabelText = (title, status) => {
	const line1 = String(title || '').trim();
	const line2 = String(status || '').trim();
	if (!line1) return line2;
	if (!line2) return line1;
	if (line2 === 'Свободно') return `${line1}\n~g~${line2}`;
	if (line2 === 'Занято') return `${line1}\n~r~${line2}`;
	return `${line1}\n${line2}`;
};

const createLabelStyle = (dimension = 0) => ({
	los: false,
	font: 0,
	drawDistance: 28,
	color: [255, 255, 255, 255],
	dimension: Number(dimension) || 0,
});

const getLabelHeight = (entry) => {
	if (entry && entry.heightOffset != null && !isNaN(entry.heightOffset)) {
		return Math.min(0.45, Number(entry.heightOffset));
	}
	return DEFAULT_LABEL_HEIGHT;
};

const streetLabelZ = (x, y, z) => z;

const upsertLabel = (entry) => {
	if (!entry || !entry.id)
		return;

	const text = buildLabelText(entry.title, entry.status);
	let x = Number(entry.x) || 0;
	let y = Number(entry.y) || 0;
	let z = Number(entry.z) || 0;
	const dimension = Number(entry.dimension) || 0;
	const height = getLabelHeight(entry);
	z = streetLabelZ(x, y, z);
	const position = new mp.Vector3(x, y, z + height);
	const status = String(entry.status || '');

	const sig = `${text}|${position.x.toFixed(2)}|${position.y.toFixed(2)}|${position.z.toFixed(2)}|${dimension}`;
	const existing = labelsById.get(entry.id);
	labelEntriesById.set(entry.id, entry);
	if (existing && existing.sig === sig && existing.handle && mp.labels.exists(existing.handle))
		return;

	if (existing && existing.handle && mp.labels.exists(existing.handle))
		existing.handle.destroy();

	try {
		labelsById.set(entry.id, { sig, handle: mp.labels.new(text, position, createLabelStyle(dimension)) });
	} catch (e) {
		labelsById.delete(entry.id);
	}
};

const syncLabels = (items) => {
	if (!Array.isArray(items))
		return;

	const nextIds = new Set();

	items.forEach((entry) => {
		if (!entry?.id)
			return;

		nextIds.add(entry.id);
		try {
			upsertLabel(entry);
		} catch (e) {}
	});

	labelsById.forEach((label, id) => {
		if (nextIds.has(id))
			return;

		if (label && label.handle && mp.labels.exists(label.handle))
			label.handle.destroy();

		labelsById.delete(id);
		labelEntriesById.delete(id);
	});
};

gm.events.add('render', () => {
	const now = Date.now();
	if (now - lastLabelSnapMs < 250) return;
	lastLabelSnapMs = now;
	if (!global.loggedin) return;
	labelEntriesById.forEach((entry) => {
		try { upsertLabel(entry); } catch (e) {}
	});
});

const parsePayload = (payload) => {
	if (Array.isArray(payload))
		return payload;

	if (typeof payload === 'string') {
		try {
			return JSON.parse(payload);
		} catch (e) {
			return null;
		}
	}

	return null;
};

gm.events.add('client.worldLabels.sync', (payload) => {
	const items = parsePayload(payload);
	if (items)
		syncLabels(items);
});

gm.events.add('ready', () => {
	mp.events.callRemote('server.worldLabels.requestSync');
});

gm.events.add('client.spawnMenu.afterReady', () => {
	mp.events.callRemote('server.worldLabels.requestSync');
});
