(function (global) {

    'use strict';



    var REFERENCE_ITEMS = [

        'bikerClub',

        'barracksObamas',

        'lguard',

        'fire',

        'cayoPerico',

        'casino',

        'farm',

        'burrito3'

    ];



    var COMMANDS = [

        { id: 'hp', label: 'hp', type: 'instant', action: 'hp' },

        { id: 'fly', label: 'fly', type: 'instant', action: 'fly' },

        { id: 'players_find_jobs', label: 'players_find_jobs', type: 'instant', action: 'players_find_jobs' },



        { id: 'ainvite', label: 'ainvite', type: 'faction', action: 'ainvite' },

        { id: 'ainvite_rank', label: 'ainvite_rank', type: 'rank_then_faction', action: 'ainvite_rank' },

        { id: 'amakeleader', label: 'amakeleader', type: 'faction', action: 'amakeleader' },

        { id: 'makeleader', label: 'makeleader', type: 'player_then_faction', action: 'makeleader' },

        { id: 'faction_veh_list', label: 'faction_veh_list', type: 'faction', action: 'faction_veh_list' },



        { id: 'goto', label: 'goto', type: 'player', action: 'goto' },

        { id: 'gotoup', label: 'gotoup', type: 'player', action: 'gotoup' },

        { id: 'gethere', label: 'gethere', type: 'player', action: 'gethere' },

        { id: 're', label: 're', type: 'player', action: 're' },

        { id: 'slap', label: 'slap', type: 'player', action: 'slap' },

        { id: 'kill', label: 'kill', type: 'player', action: 'kill' },

        { id: 'healup', label: 'healup', type: 'player', action: 'healup' },

        { id: 'heal', label: 'heal', type: 'player', action: 'heal' },

        { id: 'history', label: 'history', type: 'player', action: 'history' },

        { id: 'dimension_sync', label: 'dimension_sync', type: 'player', action: 'dimension_sync' },

        { id: 'pm_unblock', label: 'pm_unblock', type: 'player', action: 'pm_unblock' },

        { id: 'unmute', label: 'unmute', type: 'player', action: 'unmute' },

        { id: 'unwarn', label: 'unwarn', type: 'player', action: 'unwarn' },

        { id: 'unjail', label: 'unjail', type: 'player', action: 'unjail' },



        { id: 'veh_find', label: 'veh_find', type: 'veh_list', vehicleAction: 'tpcar' },

        { id: 'tpcar', label: 'tpcar', type: 'veh_list', vehicleAction: 'tpcar' },

        { id: 'gotocar', label: 'gotocar', type: 'veh_list', vehicleAction: 'gotocar' },



        { id: 'goto_house', label: 'goto_house', type: 'number', action: 'goto_house' },

        { id: 'carnumber', label: 'carnumber', type: 'text', action: 'carnumber' }

    ];



    var ALL_FRACTIONS = [

        [1, 'Families'], [2, 'Ballas'], [3, 'Vagos'], [7, 'LSPD'], [8, 'EMS'],

        [14, 'army'], [16, 'Sheriff'], [18, 'bikerClub']

    ];



    var MOCK_VEHICLES = {

        7: ['LSPD01', 'lguard', 'firetruck'],

        14: ['barracksObamas', 'burrito3'],

        18: REFERENCE_ITEMS.slice()

    };



    var ALL_VEHICLES = [];

    Object.keys(MOCK_VEHICLES).forEach(function (key) {

        MOCK_VEHICLES[key].forEach(function (name) {

            ALL_VEHICLES.push(name);

        });

    });



    var state = {

        mode: 'reference',

        selectedCommand: null,

        playerId: null,

        rank: null,

        vehicleAction: 'tpcar',

        _items: REFERENCE_ITEMS.slice(),

        onExecute: null

    };



    function getBlockEl() {

        return document.getElementById('listMenuBlock');

    }



    function getCloseBtn() {

        return document.getElementById('listMenuCloseBtn');

    }



    function bindItem(label, onClick) {

        var el = document.createElement('div');

        el.className = 'listMenu-item-block yk-text s-17';

        el.textContent = label;

        el.addEventListener('mouseenter', function () {

            el.classList.add('listMenu-item-block-hover');

        });

        el.addEventListener('mouseleave', function () {

            el.classList.remove('listMenu-item-block-hover');

        });

        el.addEventListener('click', onClick);

        return el;

    }



    function renderItems(labels, onPick) {

        var block = getBlockEl();

        if (!block) return;

        block.innerHTML = '';



        labels.forEach(function (label) {

            block.appendChild(bindItem(label, function () {

                onPick(label);

            }));

        });

    }



    function triggerExecute(command, args) {

        if (typeof state.onExecute === 'function') {

            state.onExecute(command, args || []);

            return;

        }

        console.log(command, args || []);

    }



    function getFractionsForCommand(cmd) {

        if (!cmd || cmd.action !== 'faction_veh_list') return ALL_FRACTIONS.slice();

        return ALL_FRACTIONS.filter(function (entry) {

            return MOCK_VEHICLES[entry[0]] && MOCK_VEHICLES[entry[0]].length;

        });

    }



    function renderReference() {

        state.mode = 'reference';

        state._items = REFERENCE_ITEMS.slice();

        renderItems(state._items, function (label) {

            triggerExecute('select', [label]);

        });

    }



    function renderCommands() {

        state.mode = 'commands';

        renderItems(COMMANDS.map(function (cmd) { return cmd.label; }), function (label) {

            var cmd = COMMANDS.find(function (entry) { return entry.label === label; });

            if (cmd) selectCommand(cmd);

        });

    }



    function renderFractions() {

        state.mode = 'fractions';

        var entries = getFractionsForCommand(state.selectedCommand);

        renderItems(entries.map(function (entry) { return entry[1]; }), function (name) {

            var entry = entries.find(function (row) { return row[1] === name; });

            if (!entry) return;

            onFractionSelected(entry[0], entry[1]);

        });

    }



    function renderVehicles(vehicles) {

        state.mode = 'vehicles';

        state._items = vehicles.slice();

        if (!vehicles.length) {

            var block = getBlockEl();

            if (block) {

                block.innerHTML = '';

                var empty = bindItem('Пусто', function () {});

                empty.style.cursor = 'default';

                block.appendChild(empty);

            }

            return;

        }



        renderItems(vehicles, function (label) {

            if (state.vehicleAction === 'gotocar') {

                triggerExecute('gotocar', [label]);

                return;

            }

            triggerExecute('tpcar', [label]);

        });

    }



    function renderInput() {

        state.mode = 'input';

        var block = getBlockEl();

        if (!block) return;

        block.innerHTML = '';



        var input = document.createElement('input');

        input.type = 'text';

        input.placeholder = '...';

        input.style.cssText = 'width:100%;padding:12px 16px;border:none;border-radius:8px;background:rgba(255,255,255,0.1);color:#fff;text-align:center;font-family:inherit;font-size:15px;outline:none;margin-bottom:6px;';



        var submit = bindItem('OK', function () {

            submitInput(input.value);

        });



        block.appendChild(input);

        block.appendChild(submit);

        setTimeout(function () { input.focus(); }, 50);

    }



    function submitInput(value) {

        var cmd = state.selectedCommand;

        if (!cmd) return;



        var trimmed = String(value || '').trim();

        if (!trimmed) return;



        if (cmd.type === 'rank_then_faction') {

            state.rank = parseInt(trimmed, 10);

            if (Number.isNaN(state.rank) || state.rank < 1) return;

            renderFractions();

            return;

        }



        if (cmd.type === 'player' || cmd.type === 'number') {

            triggerExecute(cmd.action || cmd.id, [trimmed]);

            renderCommands();

            return;

        }



        if (cmd.type === 'text') {

            triggerExecute(cmd.action || cmd.id, [trimmed]);

            renderCommands();

            return;

        }



        if (cmd.type === 'player_then_faction') {

            state.playerId = parseInt(trimmed, 10);

            if (Number.isNaN(state.playerId)) return;

            renderFractions();

            return;

        }



        triggerExecute(cmd.action || cmd.id, [trimmed]);

        renderCommands();

    }



    function onFractionSelected(fractionId, fractionName) {

        var cmd = state.selectedCommand;

        if (!cmd) return;



        if (cmd.type === 'faction' || cmd.type === 'rank_then_faction') {

            if (cmd.action === 'faction_veh_list') {

                state.vehicleAction = 'list';

                renderVehicles(MOCK_VEHICLES[fractionId] || []);

                return;

            }



            if (cmd.type === 'rank_then_faction' && state.rank != null) {

                triggerExecute(cmd.action || cmd.id, [state.rank, fractionId]);

            } else {

                triggerExecute(cmd.action || cmd.id, [fractionId]);

            }



            renderCommands();

            return;

        }



        if (cmd.type === 'player_then_faction' && state.playerId != null) {

            triggerExecute(cmd.action || cmd.id, [state.playerId, fractionId]);

            renderCommands();

        }

    }



    function selectCommand(cmd) {

        state.selectedCommand = cmd;

        state.playerId = null;

        state.rank = null;

        state.vehicleAction = cmd.vehicleAction || 'tpcar';



        if (cmd.type === 'instant') {

            triggerExecute(cmd.action || cmd.id, []);

            renderCommands();

            return;

        }



        if (cmd.type === 'faction' || cmd.type === 'rank_then_faction') {

            if (cmd.type === 'rank_then_faction') {

                renderInput();

                return;

            }

            renderFractions();

            return;

        }



        if (cmd.type === 'veh_list') {

            renderVehicles(ALL_VEHICLES.slice());

            return;

        }



        if (cmd.type === 'player' || cmd.type === 'player_then_faction' || cmd.type === 'number' || cmd.type === 'text') {

            renderInput();

            return;

        }



        triggerExecute(cmd.id, []);

        renderCommands();

    }



    function openWithCommand(commandId) {

        if (!commandId) return false;

        var cmd = COMMANDS.find(function (entry) {

            return entry.id === commandId || entry.action === commandId;

        });

        if (!cmd) return false;

        selectCommand(cmd);

        return true;

    }



    function refresh() {

        var closeBtn = getCloseBtn();

        if (!closeBtn) return;



        closeBtn.textContent = 'Закрыть';

        closeBtn.onclick = function () {

            if (state.mode === 'commands' || state.mode === 'reference') {

                if (state.selectedCommand) renderCommands();

                else renderReference();

                return;

            }

            if (state.mode === 'vehicles' && state.selectedCommand && state.selectedCommand.action === 'faction_veh_list') {

                renderFractions();

                return;

            }

            if (state.mode === 'fractions' && state.selectedCommand) {

                renderCommands();

                return;

            }

            if (state.mode === 'input' && state.selectedCommand) {

                if (state.selectedCommand.type === 'rank_then_faction') {

                    renderCommands();

                    return;

                }

                renderCommands();

                return;

            }

            renderReference();

        };

    }



    function openMenu(options) {

        options = options || {};

        state.onExecute = options.onExecute || null;

        state.selectedCommand = null;

        state.playerId = null;

        state.rank = null;



        if (!openWithCommand(options.command)) {

            renderCommands();

        }



        refresh();

    }



    global.AdminCommandsMenu = {

        open: openMenu,

        openWithCommand: openWithCommand

    };

})(typeof window !== 'undefined' ? window : this);

