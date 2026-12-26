const fs = require('fs');
const path = require('path');

const SOURCE = 'c:/Users/sanak/Desktop/LIFE UI/offices';
const TARGET = path.join(__dirname, '../client_packages/OrgOffices/pages');

const BUILDING_INDEX = {
    'lom-bank': 0,
    'maze-bank-west': 1,
    'rockford-hills-bc': 2,
    'maze-bank-building': 3,
    'arcadius': 4,
    'total-bankers-bc': 5,
};

const BRIDGE = `
<script src="package://FamilyCreate/lib/js/rage-rpc.min.js"><\/script>
<script src="package://FamilyCreate/lib/js/serverAPI.js"><\/script>
<script>
(function () {
    var params = new URLSearchParams(location.search || '');
    var buildingIndex = parseInt(document.body.getAttribute('data-building-index') || '0', 10);
    var variantIndex = parseInt(params.get('variant') || document.body.getAttribute('data-variant-index') || '0', 10);

    function cancelAll() {
        serverAPI.triggerRemote('server.org.office.cancel');
    }

    var btnCancel = document.getElementById('btn-cancel');
    if (btnCancel) btnCancel.addEventListener('click', cancelAll);

    var btnContinue = document.getElementById('btn-continue');
    if (btnContinue) {
        btnContinue.addEventListener('click', function () {
            btnContinue.disabled = true;
            serverAPI.triggerRemote('server.org.office.continue', buildingIndex);
        });
    }

    document.querySelectorAll('.dialog-list-item[data-id]').forEach(function (el) {
        el.addEventListener('click', function () {
            document.querySelectorAll('.dialog-list-item').forEach(function (n) { n.classList.remove('selected'); });
            el.classList.add('selected');
            var id = parseInt(el.getAttribute('data-id'), 10);
            serverAPI.triggerRemote('server.org.office.selectVariant', buildingIndex, id);
        });
    });

    var btnBuy = document.getElementById('btn-buy');
    if (btnBuy) {
        btnBuy.addEventListener('click', function () {
            btnBuy.textContent = 'Покупка...';
            btnBuy.disabled = true;
            serverAPI.triggerRemote('server.org.office.confirmBuy', buildingIndex, variantIndex);
        });
        var btnCancelConfirm = document.getElementById('btn-cancel');
        if (btnCancelConfirm) {
            btnCancelConfirm.addEventListener('click', function () {
                mp.trigger('client_orgOffice_closeConfirm');
            });
        }
    }

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            if (btnBuy) {
                mp.trigger('client_orgOffice_closeConfirm');
            } else {
                cancelAll();
            }
        }
        if (btnBuy && (e.key === 'Enter' || e.key === 'y' || e.key === 'Y')) btnBuy.click();
    });
})();
<\/script>`;

function patchHtml(html, buildingKey) {
    let out = html;

    out = out.replace(/<div class="badge[^"]*">[\s\S]*?<\/div>\s*/gi, '');
    out = out.replace(/<div class="game-bg"><\/div>\s*/gi, '');
    out = out.replace(/<script[\s\S]*?<\/script>/gi, '');
    out = out.replace(
        /<button class="yk-btn green" onclick="hideDialog\(\)">Продолжить<\/button>/gi,
        '<button class="yk-btn green" id="btn-continue">Продолжить</button>'
    );

    const transparentCss = 'html,body{background:transparent!important;margin:0;overflow:hidden;width:100%;height:100%;}.game-bg,.badge{display:none!important;}';
    if (out.includes('<style>')) {
        out = out.replace(/<style>/i, `<style>${transparentCss}`);
    } else {
        out = out.replace(/<head>/i, `<head><style>${transparentCss}</style>`);
    }

    const idx = BUILDING_INDEX[buildingKey];
    out = out.replace(/<body([^>]*)>/i, `<body$1 data-building-index="${idx}">`);
    out = out.replace(/<\/body>/i, BRIDGE + '</body>');
    return out;
}

if (fs.existsSync(TARGET)) {
    fs.rmSync(TARGET, { recursive: true, force: true });
}

for (const dir of fs.readdirSync(SOURCE)) {
    const srcDir = path.join(SOURCE, dir);
    if (!fs.statSync(srcDir).isDirectory()) continue;
    if (BUILDING_INDEX[dir] === undefined) continue;

    const dstDir = path.join(TARGET, dir);
    fs.mkdirSync(dstDir, { recursive: true });

    for (const file of fs.readdirSync(srcDir).filter((f) => f.endsWith('.html'))) {
        const html = fs.readFileSync(path.join(srcDir, file), 'utf8');
        fs.writeFileSync(path.join(dstDir, file), patchHtml(html, dir), 'utf8');
        console.log('written', dir, file);
    }
}

console.log('done');
