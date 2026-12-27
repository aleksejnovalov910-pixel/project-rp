<script>
    import { applyLifeHudEnterHint } from '@/lifehud/enterHints'

    // Только CEF #notifyHelpBlock. Вторая надпись hudevo здесь больше не рисуется.
    window.hudEnter = (text) => {
        applyLifeHudEnterHint(text);
    }
</script>
