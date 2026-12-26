(function() {
    'use strict';
    
    const menu = document.getElementById('proverka-menu');
    const discordName = document.getElementById('discord-name');
    
    // Показ меню
    window.showProverka = function(discord) {
        if (discord) {
            discordName.textContent = discord;
        }
        menu.style.display = 'flex';
    };
    
    // Скрытие меню
    window.hideProverka = function() {
        menu.style.display = 'none';
    };
    
    // Инициализация при загрузке
    window.addEventListener('load', function() {
        menu.style.display = 'none';
    });
})();

