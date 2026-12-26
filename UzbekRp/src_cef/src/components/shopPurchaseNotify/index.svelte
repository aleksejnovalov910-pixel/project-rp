<script>
    import { fly, fade } from 'svelte/transition';

    let items = [];

    const typeClass = {
        success: 'shop-notify-success',
        error: 'shop-notify-error',
        information: 'shop-notify-info',
        info: 'shop-notify-info',
    };

    window.shopPurchaseNotify = (payload) => {
        try {
            const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
            if (!data || !data.msg) return;

            const type = mapShopNotifyType(data.type);
            const msg = String(data.msg);

            if (typeof window.UI_notify_send === 'function') {
                window.UI_notify_send(type, msg);
            }
        } catch (e) {}
    };
</script>
