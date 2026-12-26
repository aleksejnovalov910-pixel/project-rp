gm.events.add('client.frac.supply.govOpen', (treasury, recipientsJson) => {
	try {
		let recipients = [];
		try {
			recipients = typeof recipientsJson === 'string'
				? JSON.parse(recipientsJson || '[]')
				: (Array.isArray(recipientsJson) ? recipientsJson : []);
		} catch (e) {
			recipients = [];
		}
		const cash = Math.max(0, Number(treasury) || 0);
		global.menuOpen();
		mp.gui.emmit(
			`window.router.setView("FractionsGovSupply", ${JSON.stringify({
				treasury: cash,
				recipients
			})})`
		);
	} catch (e) {
		mp.events.callRemote('client_trycatch', 'fractions/govSupply', 'govOpen', e.toString());
	}
});

gm.events.add('client.frac.supply.govClose', () => {
	try {
		mp.gui.emmit('window.router.setView("")');
		global.menuClose();
	} catch (e) {
		mp.events.callRemote('client_trycatch', 'fractions/govSupply', 'govClose', e.toString());
	}
});

gm.events.add('client.frac.supply.govOrder', (type, amount, recipientId, comment) => {
	mp.events.callRemote(
		'server.frac.supply.govOrder',
		type | 0,
		amount | 0,
		Number(recipientId) | 0,
		comment || ''
	);
	mp.events.call('client.frac.supply.govClose');
});
