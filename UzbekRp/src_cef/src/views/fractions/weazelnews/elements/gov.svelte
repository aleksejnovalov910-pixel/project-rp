<script>
    import { translateText } from 'lang'
    import { executeClient } from 'api/rage'

    let text = '';
    let sending = false;

    const publish = () => {
        const value = String(text || '').trim();
        if (!value || sending) return;
        sending = true;
        const parts = value.split(/\n+/).map((s) => s.trim()).filter(Boolean);
        let line1 = parts[0] || value;
        let line2 = parts[1] || '';
        let line3 = parts[2] || '';
        if (!line2 && value.length > 60) {
            line1 = value.slice(0, 60);
            line2 = value.slice(60, 120);
            line3 = value.slice(120, 180);
        }
        executeClient('client.lifehud.govNews.send', line1, line2, line3);
        text = '';
        setTimeout(() => { sending = false; }, 1500);
    };
</script>
<div class="weazelnews__title">{translateText('fractions', 'Государственная волна')}</div>
<textarea
    class="weazelnews__textarea w-100 mt-32"
    placeholder="Введите текст.."
    bind:value={text}
></textarea>
<div class="box-between">
    <div class="weazelnews__input_descr">
        {translateText('fractions', 'В гос. волне запрещены нецензурные выражения и оскорбления! Соблюдайте правила 5 минут между публикациями!')}
    </div>
    <div class="weazelnews__button" on:click={publish} role="button" tabindex="0">
        {translateText('fractions', 'Опубликовать')}
    </div>
</div>
<div class="box-flex mt-auto">
    <div class="bortovoiicon-info"></div>
    <div class="weazelnews__bold">{translateText('fractions', 'Помощь по работе с планшетом')}</div>
</div>
<div class="weazelnews__block_info">
    {translateText('fractions', 'Для написания объявлений в государственную волну воспользуйтесь пунктом “Государственная волна”, а для публикаций и редактирования объявлений воспользуйтесь пунктом “Объявления”.')}
</div>
