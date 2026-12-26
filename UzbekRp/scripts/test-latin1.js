const samples = ['Êàïò', 'Òåëåïîðò', 'Ðûíîê', 'Àðåíäà ïàëàòêè', '�����������'];
for (const s of samples) {
    console.log(s, '->', Buffer.from(s, 'latin1').toString('utf8'));
}
