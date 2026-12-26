<script>
    import { fly } from 'svelte/transition';

    import { addListernEvent } from "api/functions";

    import { composition, weaponsCategory } from '@/popups/war/data'

    let visible = false;

    let isAttack = false;
    let mapName = "";
    let selectTypeBattle = 0;
    let time = "";
    let selectComposition = 0;
    let selectWeaponsCategory = 0;
    let optionsText = "";
    addListernEvent ("hud.war.info", (_visible, _isAttack, _mapName, _selectTypeBattle, _time, _selectComposition, _selectWeaponsCategory, _optionsText = "") => {
        if (_visible) {
            isAttack = _isAttack;
            mapName = _mapName;
            selectTypeBattle = _selectTypeBattle;
            time = _time;
            selectComposition = _selectComposition;
            selectWeaponsCategory = _selectWeaponsCategory;
            optionsText = _optionsText || "";
        }
        visible = _visible;
    });

    const getCompositionText = () => {
        if (selectComposition <= 0)
            return composition[0];

        return composition[selectComposition] || `${selectComposition}x${selectComposition}`;
    };
</script>

{#if visible}
<div class="hudevo__familywar_notice" in:fly={{ x: 50, duration: 500 }} out:fly={{ x: 50, duration: 250 }}>
    <div class="hudevo__familywar_notice_bar"></div>
    <div class="hudevo__familywar_notice_subtitle">ВОЙНА СЕМЕЙ</div>
    <div class="hudevo__familywar_notice_text">
        {isAttack ? 'Ваша организация забила' : 'Вашей организации забили'}
        {mapName} войну на {time}; {getCompositionText()}{optionsText ? `, ${optionsText}` : `, ${weaponsCategory[selectWeaponsCategory]}`}.
    </div>
</div>
{/if}