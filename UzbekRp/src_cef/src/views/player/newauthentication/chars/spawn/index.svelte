<script>
    import { selectChar } from './../store.js';
    import { format } from 'api/formatter'
    import fraction from 'json/fraction.js'

    import Spawn from './spawn.svelte'


</script>

<div style="display:none;"><Spawn {...$selectChar.Data} isBan={$selectChar.ban} /></div>

