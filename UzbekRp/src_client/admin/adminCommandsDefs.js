// Команды с UI-меню (остальные — через консоль / чат).
global.ADMIN_COMMAND_DEFS = [
    { id: 'help', label: 'help', type: 'instant', action: 'help' },
    { id: 'players_find_jobs', label: 'players_find_jobs', type: 'instant', action: 'players_find_jobs' },
    { id: 'ainvite', label: 'ainvite', type: 'faction_self', action: 'ainvite' },
    { id: 'ainvite_rank', label: 'ainvite_rank', type: 'rank_then_faction', action: 'ainvite_rank' },
    { id: 'amakeleader', label: 'amakeleader', type: 'faction_self', action: 'amakeleader' },
    { id: 'makeleader', label: 'makeleader', type: 'player_then_faction', action: 'makeleader' },
    { id: 'faction_veh_list', label: 'faction_veh_list', type: 'faction_vehicles', action: 'faction_veh_list' },
];
