# -*- coding: utf-8 -*-
import re
import pathlib

paths = [
    pathlib.Path(r"c:\Users\Admin\Desktop\Life5RP-repo\client_packages\cef\PlayerMenu\PlayerMenuMain\playermenu.html"),
    pathlib.Path(r"c:\Users\Admin\Desktop\Life5RP-repo\client_packages\cef\PlayerMenu\Menu\menu.html"),
    pathlib.Path(r"c:\Users\Admin\Desktop\Life5RP-repo\client_packages\cef\PlayerMenu\Menu\__menu.html"),
]

INSERT = r"""                        <div class="d-flex center-align" style="margin-top: 15px;" v-if="playerData.skills[4]">
                            <svg width="32" height="28" viewBox="0 0 32 28"><path d="M28 10c0-4-4-7-8-7S12 6 12 10c0 2 1 4 2 5l-1 11h14l-1-11c1-1 2-3 2-5zM4 12l4 4v10H2V16l2-4z" fill="#3A537A"/></svg>
                            <div class="flex-1 ml-15">
                                <div class="yk-text w-5 s-13">ОХОТА <span class="yk-text w-5 s-13" style="color: #9FB0DB;">( {{ playerData.skills[4][0] }} / {{ playerData.skills[4][3] }} )</span></div>
                                <div class="yk-progress-block mt-5" style="height: 20px;">
                                    <div class="yk-progress-fill orange" :style="{'width': (playerData.skills[4][0] >= playerData.skills[4][3] ? 100 : Math.min(( ( playerData.skills[4][1] / playerData.skills[4][2] ) * 100 ), 100)) + '%'}"></div>
                                    <div v-if="playerData.skills[4][0] < playerData.skills[4][3]" class="yk-progress-text yk-text w-5 s-12" style="left: 5px; transform: translate(0%, -50%); text-shadow: 0px 1px 3px rgba(105, 40, 3, 0.59);">{{ playerData.skills[4][1] }} из {{ playerData.skills[4][2] }}</div>
                                </div>
                            </div>
                        </div>
                        <div class="d-flex center-align" style="margin-top: 15px;" v-if="playerData.skills[5]">
                            <svg width="32" height="28" viewBox="0 0 32 28"><path d="M16 2l3 9h9l-7 5 3 9-8-6-8 6 3-9-7-5h9z" fill="#3A537A"/></svg>
                            <div class="flex-1 ml-15">
                                <div class="yk-text w-5 s-13">ПОИСК СОКРОВИЩ <span class="yk-text w-5 s-13" style="color: #9FB0DB;">( {{ playerData.skills[5][0] }} / {{ playerData.skills[5][3] }} )</span></div>
                                <div class="yk-progress-block mt-5" style="height: 20px;">
                                    <div class="yk-progress-fill orange" :style="{'width': (playerData.skills[5][0] >= playerData.skills[5][3] ? 100 : Math.min(( ( playerData.skills[5][1] / playerData.skills[5][2] ) * 100 ), 100)) + '%'}"></div>
                                    <div v-if="playerData.skills[5][0] < playerData.skills[5][3]" class="yk-progress-text yk-text w-5 s-12" style="left: 5px; transform: translate(0%, -50%); text-shadow: 0px 1px 3px rgba(105, 40, 3, 0.59);">{{ playerData.skills[5][1] }} из {{ playerData.skills[5][2] }}</div>
                                </div>
                            </div>
                        </div>
"""

MARKER = 'v-if="playerData.skills[4][0] !== 0 || playerData.skills[4][1] !== 0"'
TAIL = '<div class="d-flex flex-1 text-center ml-10">'

for p in paths:
    if not p.exists():
        print("missing", p)
        continue
    c = p.read_text(encoding="utf-8")
    if "ПОИСК СОКРОВИЩ" in c:
        print("already", p.name)
        continue
    i = c.find(MARKER)
    if i < 0:
        print("no marker", p.name)
        continue
    j = c.find(TAIL, i)
    if j < 0:
        print("no tail", p.name)
        continue
    farm = c[i:j]
    farm = farm.replace(MARKER, 'v-if="playerData.skills[6]"')
    farm = farm.replace("playerData.skills[4]", "playerData.skills[6]")
    c2 = c[:i] + INSERT + farm + c[j:]
    p.write_text(c2, encoding="utf-8")
    print("patched", p.name)
