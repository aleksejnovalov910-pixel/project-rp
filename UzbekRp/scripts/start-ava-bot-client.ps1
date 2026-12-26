# Enable avatar render-bot on THIS RageMP client (GTA V required).
# Packages are shared from server; activation is local storage flag only.
Write-Host @"
1) Start RageMP, connect bot account to 45.136.205.24:22005
2) Open F8 console and run:

   mp.storage.data.life5AvaBot = true; mp.storage.flush();

3) Reconnect. Chat should show: life5-ava-studio: render bot online
4) Disable later:

   mp.storage.data.life5AvaBot = false; mp.storage.flush();
"@
