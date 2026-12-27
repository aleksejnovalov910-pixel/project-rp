<script>
    import { translateText } from 'lang';
    import './style.css';
    import './fonts/auth/auth.css';
    import './main.sass';

    import { addListernEvent } from "api/functions";

    let queueText = false;
    addListernEvent ("queueText", (text) => {
        queueText = text;
    })
</script>
{#if queueText}
    <div class="newauthentication__popup">
        <div class="newauthentication__popup_title">{translateText('player2', 'Вы находитесь в очереди')}</div>
        <div class="newauthentication__popup_subtitle">{queueText}</div>
        <div class="auth-login-error newauthentication__popup_iconmail"></div>
    </div>
{/if}
