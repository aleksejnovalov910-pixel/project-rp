(function () {
  const actionMenu = document.getElementById('actionMenu');
  const colLeft = document.getElementById('actionColLeft');
  const colRight = document.getElementById('actionColRight');
  const jobsModal = document.getElementById('jobsModal');
  const jobsStats = document.getElementById('jobsStats');
  const jobsExit = document.getElementById('jobsExit');
  const listModal = document.getElementById('listModal');
  const listTitle = document.getElementById('listTitle');
  const listBlock = document.getElementById('listMenuBlock');
  const listClose = document.getElementById('listMenuCloseBtn');

  const trigger = (name, value) =>
    window.mp && typeof mp.trigger === 'function' && mp.trigger(name, value);

  function hideAll() {
    actionMenu.classList.add('acm-hidden');
    jobsModal.classList.add('acm-hidden');
    listModal.classList.add('acm-hidden');
    colLeft.innerHTML = '';
    colRight.innerHTML = '';
    jobsStats.innerHTML = '';
    listBlock.innerHTML = '';
  }

  function makeActionBtn(item, index) {
    const el = document.createElement('button');
    el.type = 'button';
    const label = String(item && item.label != null ? item.label : item);
    el.className = 'acm-btn' + (/[a-z]/.test(label) ? ' acm-btn-raw' : '');
    el.textContent = label;
    el.addEventListener('mouseenter', () => el.classList.add('acm-btn-hover'));
    el.addEventListener('mouseleave', () => el.classList.remove('acm-btn-hover'));
    el.addEventListener('click', () => trigger('client.adminCommandsMenu.select', index));
    return el;
  }

  /** Interface 3: scrollable list (орг / F_* keys / help). */
  function setItems(items, closeLabel, title) {
    hideAll();
    listTitle.textContent = title || 'MENU';
    const list = Array.isArray(items) ? items : [];
    list.forEach((item, index) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'acm-list-item';
      el.textContent = String(item && item.label != null ? item.label : item);
      el.addEventListener('mouseenter', () => el.classList.add('acm-btn-hover'));
      el.addEventListener('mouseleave', () => el.classList.remove('acm-btn-hover'));
      el.addEventListener('click', () => trigger('client.adminCommandsMenu.select', index));
      listBlock.appendChild(el);
    });
    listClose.textContent = closeLabel || 'Отмена';
    listModal.classList.remove('acm-hidden');
  }

  /** Interface 2: two-column player actions. */
  function setActions(itemsOrCols, closeLabel) {
    hideAll();
    let left = [];
    let right = [];
    if (itemsOrCols && Array.isArray(itemsOrCols.left)) {
      left = itemsOrCols.left;
      right = itemsOrCols.right || [];
    } else {
      (Array.isArray(itemsOrCols) ? itemsOrCols : []).forEach((item) => {
        ((item && item.col === 1) ? right : left).push(item);
      });
    }
    let index = 0;
    left.forEach((item) => { colLeft.appendChild(makeActionBtn(item, index++)); });
    right.forEach((item) => { colRight.appendChild(makeActionBtn(item, index++)); });
    if (closeLabel) {
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'acm-btn';
      cancel.textContent = closeLabel;
      cancel.addEventListener('click', () => trigger('client.adminCommandsMenu.close'));
      colLeft.appendChild(cancel);
    }
    actionMenu.classList.remove('acm-hidden');
  }

  /** Interface 1: PLAYERS ONLINE. */
  function showJobs(lines) {
    hideAll();
    jobsStats.innerHTML = '';
    (Array.isArray(lines) ? lines : []).forEach((row) => {
      const div = document.createElement('div');
      if (Array.isArray(row)) div.textContent = `${row[0]}: ${row[1]}`;
      else if (row && typeof row === 'object') div.textContent = `${row.name}: ${row.count}`;
      else div.textContent = String(row);
      jobsStats.appendChild(div);
    });
    jobsModal.classList.remove('acm-hidden');
  }

  function hide() { hideAll(); }

  jobsExit.addEventListener('click', () => trigger('client.adminCommandsMenu.close'));
  listClose.addEventListener('click', () => trigger('client.adminCommandsMenu.close'));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') trigger('client.adminCommandsMenu.close');
  });

  window.adminCommandsMenu = { setItems, setActions, showJobs, hide };
  trigger('client.adminCommandsMenu.ready');
})();
