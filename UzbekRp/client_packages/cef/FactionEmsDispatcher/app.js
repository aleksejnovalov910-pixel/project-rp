(function () {
  const callsNode = document.getElementById('calls');
  const closeButton = document.getElementById('closeButton');
  let calls = [];

  function trigger(name, ...args) {
    if (window.mp && typeof window.mp.trigger === 'function') {
      window.mp.trigger(name, ...args);
    }
  }

  function text(value, fallback) {
    const result = String(value == null ? '' : value).replace(/_/g, ' ').trim();
    return result || fallback;
  }

  function rowCell(className, value) {
    const node = document.createElement('div');
    node.className = className;
    node.textContent = value;
    return node;
  }

  function selectCall(call) {
    trigger('client_faction_ems_dispatcher_select', call.id);
  }

  function render() {
    callsNode.innerHTML = '';
    if (!calls.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = 'Активных вызовов нет';
      callsNode.appendChild(empty);
      return;
    }

    calls.forEach((call) => {
      const row = document.createElement('div');
      row.className = 'yk-table-row';

      const body = document.createElement('div');
      body.className = 'd-flex center-align flex-1';

      body.append(
        rowCell('type-col yk-text', Number(call.type) === 0 ? 'Звонок' : 'Срочный вызов'),
        rowCell('data-col truncate', `${text(call.name, 'Пациент')}, ${text(call.streetName, 'Неизвестная улица')}`),
        rowCell('dist-col', `${Math.max(0, Number(call.dist) || 0)} м`),
        rowCell('medic-col truncate', text(call.medic, '-'))
      );

      const action = document.createElement('div');
      action.className = 'yk-table-column-btn';
      action.textContent = call.canCancel ? 'Отмена' : 'Выбрать';
      action.addEventListener('click', () => selectCall(call));

      row.append(body, action);
      callsNode.appendChild(row);
    });
  }

  window.factionEmsDispatcherSetCalls = function (nextCalls) {
    calls = Array.isArray(nextCalls) ? nextCalls : [];
    render();
  };

  function close() {
    trigger('client_faction_ems_dispatcher_close');
  }

  closeButton.addEventListener('click', close);
  document.addEventListener('keyup', (event) => {
    if (event.key === 'Escape' || event.which === 27) close();
  });

  render();
  trigger('client_faction_ems_dispatcher_ready');
}());
