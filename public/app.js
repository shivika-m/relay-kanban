import { STORAGE_KEY, PRIORITIES, id, newBoard, demoWorkspace, readWorkspace, moveCard, boardStats, summaryInput } from './board.js';
import { icon } from './icons.js';

const $ = selector => document.querySelector(selector);
const editor = $('#editor');
const editorForm = $('#editor-form');
const summaryDialog = $('#summary-dialog');
const columns = $('#columns');
const search = $('#search');
const dateLabel = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });
const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

let workspace;
let editorContext;
let dragged;
let toastTimer;
let summaryRequest;
let summaryCache;

document.querySelectorAll('[data-icon]').forEach(element => { element.innerHTML = icon(element.dataset.icon); });

try {
  workspace = readWorkspace(localStorage);
  if (!workspace) {
    workspace = demoWorkspace();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
  }
} catch {
  workspace = demoWorkspace();
  toast('Browser storage could not be loaded. Changes will require available storage.');
}

const currentBoard = () => workspace.boards.find(board => board.id === workspace.activeId) ?? workspace.boards[0];
const getList = (board, listId) => board?.lists.find(list => list.id === listId);
const getCard = (list, cardId) => list?.cards.find(card => card.id === cardId);

function toast(message) {
  $('#toast').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 3400);
}

function commit(update) {
  try {
    const next = readWorkspace(localStorage) ?? structuredClone(workspace);
    if (!update(next)) return 'This item changed in another tab. Reopen it and try again.';
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    workspace = next;
  } catch {
    return 'Changes could not be saved. Check whether your browser allows local storage.';
  }
  render();
  return '';
}

function render() {
  const board = currentBoard();
  const stats = boardStats(board);
  document.title = board.title + ' · Relay';
  $('#board-nav').innerHTML = workspace.boards.map(item =>
    '<button class="board-link" type="button" data-action="switch-board" data-id="' + escape(item.id) + '"' +
      (item.id === board.id ? ' aria-current="page"' : '') + '>' + icon('layout') + '<span>' + escape(item.title) + '</span></button>'
  ).join('');
  $('#breadcrumb').textContent = board.title;
  $('#board-title').textContent = board.title;
  $('#board-description').textContent = board.description;
  $('#board-description').hidden = !board.description;
  $('#progress-percent').textContent = stats.percent + '%';
  $('#progress-bar').value = stats.percent;
  $('#progress-detail').textContent = stats.done + ' of ' + stats.total + ' cards complete';
  $('#card-total').textContent = stats.total + (stats.total === 1 ? ' card' : ' cards');
  renderColumns();
}

function renderColumns() {
  const board = currentBoard();
  const query = search.value.trim().toLowerCase();
  $('#filter-note').hidden = !query;
  $('#filter-note').textContent = 'Showing matching cards. Clear search to drag cards.';
  columns.innerHTML = board.lists.map((list, index) => {
    const cards = list.cards.filter(card =>
      [card.title, card.description, card.priority].some(value => value.toLowerCase().includes(query))
    );
    return '<section class="column" data-list="' + escape(list.id) + '" data-tone="' + (list.done ? 'done' : index % 3) + '">' +
      '<header class="column-heading"><span class="column-dot"></span><h3>' + escape(list.title) + '</h3>' +
      '<span class="count">' + cards.length + '</span><button class="icon-btn" type="button" data-action="edit-list" aria-label="Edit list: ' +
      escape(list.title) + '" title="Edit list">' + icon('more') + '</button></header>' +
      '<div class="card-list">' + (cards.length ? cards.map(card => renderCard(card, list.done, !query)).join('') :
        '<p class="empty-list">' + (query ? 'No matching cards' : 'No cards yet') + '</p>') + '</div>' +
      '<button class="add-card" type="button" data-action="new-card">' + icon('plus') + ' Add card</button></section>';
  }).join('') || '<p class="empty-list">Add a list to start organizing cards.</p>';
}

function renderCard(card, done, draggable) {
  const due = card.due ? new Date(card.due + 'T00:00:00') : null;
  const validDue = due && Number.isFinite(due.getTime());
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const late = validDue && !done && due < today;
  return '<article class="card" data-card="' + escape(card.id) + '" draggable="' + draggable + '">' +
    '<div class="card-top"><span class="priority" data-priority="' + escape(card.priority) + '">' + escape(card.priority) + '</span>' +
    (draggable ? '<span class="grip">' + icon('grip') + '</span>' : '') + '</div>' +
    '<button class="card-title" type="button" data-action="edit-card">' + escape(card.title) + '</button>' +
    (card.description ? '<p>' + escape(card.description) + '</p>' : '') +
    (validDue ? '<time class="card-date' + (late ? ' late' : '') + '" datetime="' + escape(card.due) + '">' +
      icon('calendar') + (late ? 'Overdue · ' : '') + dateLabel.format(due) + '</time>' : '') + '</article>';
}

function openEditor(type, listId, cardId) {
  const board = currentBoard();
  const list = getList(board, listId);
  const card = getCard(list, cardId);
  const item = type === 'board' && listId ? board : type === 'list' ? list : card;
  editorContext = { type, boardId: board.id, listId, cardId, isNew: !item };
  $('#editor-title').textContent = (item ? 'Edit ' : 'New ') + type;
  $('#delete-button').hidden = !item || (type === 'board' && workspace.boards.length === 1);
  $('#delete-button').textContent = 'Delete ' + type;
  $('#save-button').textContent = item ? 'Save changes' : 'Create ' + type;
  $('#editor-error').hidden = true;

  const title = '<label>Title<input name="title" required maxlength="80" value="' + escape(item?.title) + '"></label>';
  const description = '<label>Description<textarea name="description" maxlength="500" rows="3">' +
    escape(item?.description) + '</textarea></label>';
  const listFields = '<label class="checkbox"><input type="checkbox" name="done"' +
    (list?.done ? ' checked' : '') + '> Cards in this list count as complete</label>';
  const cardFields = '<div class="field-row"><label for="card-priority"><span>Priority</span><select id="card-priority" name="priority">' +
    PRIORITIES.map(priority => '<option' + (priority === (card?.priority ?? 'Medium') ? ' selected' : '') + '>' + priority + '</option>').join('') +
    '</select></label><label>Due date<input type="date" name="due" min="0001-01-01" max="9999-12-31" value="' + escape(card?.due) + '"></label></div>' +
    '<label for="card-destination"><span>List</span><select id="card-destination" name="destination" aria-label="List">' + board.lists.map(option =>
      '<option value="' + escape(option.id) + '"' + (option.id === listId ? ' selected' : '') + '>' + escape(option.title) + '</option>'
    ).join('') + '</select></label>';

  $('#editor-fields').innerHTML = title + (type === 'list' ? listFields : description) + (type === 'card' ? cardFields : '');
  editor.showModal();
  editorForm.elements.title.focus();
}

function editorError(message) {
  $('#editor-error').textContent = message;
  $('#editor-error').hidden = false;
}

editorForm.addEventListener('submit', event => {
  event.preventDefault();
  const form = new FormData(editorForm);
  const title = form.get('title').trim();
  if (!title) return editorError('Enter a title.');
  const { type, isNew, boardId, listId, cardId } = editorContext;
  const description = form.get('description')?.trim() ?? '';
  const error = commit(next => {
    if (type === 'board' && isNew) {
      const board = newBoard(title, description);
      next.boards.push(board);
      next.activeId = board.id;
      return true;
    }
    const board = next.boards.find(item => item.id === boardId);
    if (!board) return false;
    if (type === 'board') {
      Object.assign(board, { title, description });
      return true;
    }
    const list = getList(board, listId);
    if (type === 'list') {
      const values = { title, done: form.has('done') };
      if (isNew) board.lists.push({ id: id(), cards: [], ...values });
      else if (list) Object.assign(list, values);
      else return false;
      return true;
    }
    const destination = form.get('destination');
    const target = getList(board, destination);
    if (!list || !target) return false;
    const values = { title, description, priority: form.get('priority'), due: form.get('due') };
    if (isNew) target.cards.push({ id: id(), ...values });
    else {
      const card = getCard(list, cardId);
      if (!card) return false;
      Object.assign(card, values);
      if (listId !== destination) return moveCard(board, listId, cardId, destination);
    }
    return true;
  });
  if (error) return editorError(error);
  editor.close();
  toast(isNew ? 'Created ' + type + '.' : 'Changes saved.');
});

function deleteItem() {
  const { type, boardId, listId, cardId } = editorContext;
  const labels = { board: 'Delete this board and all its lists and cards?', list: 'Delete this list and all its cards?', card: 'Delete this card?' };
  if (!window.confirm(labels[type])) return;
  const error = commit(next => {
    const board = next.boards.find(item => item.id === boardId);
    if (!board) return false;
    if (type === 'board') {
      if (next.boards.length === 1) return false;
      next.boards = next.boards.filter(item => item !== board);
      if (next.activeId === boardId) next.activeId = next.boards[0].id;
      return true;
    }
    const list = getList(board, listId);
    if (!list) return false;
    if (type === 'list') board.lists = board.lists.filter(item => item !== list);
    else {
      if (!getCard(list, cardId)) return false;
      list.cards = list.cards.filter(card => card.id !== cardId);
    }
    return true;
  });
  if (error) return editorError(error);
  editor.close();
  toast('Deleted ' + type + '.');
}

function showSummary() {
  const input = JSON.stringify(summaryInput(currentBoard()));
  $('#summary-content').replaceChildren();
  $('#summary-status').textContent = '';
  if (summaryCache?.input === input) displaySummary(summaryCache.summary);
  summaryDialog.showModal();
}

function displaySummary(summary) {
  const content = $('#summary-content');
  content.replaceChildren();
  const overview = document.createElement('p');
  overview.textContent = summary.overview;
  content.append(overview);
  for (const [name, items] of [['Risks and blockers', summary.risks], ['Next steps', summary.nextSteps]]) {
    const heading = document.createElement('h3');
    heading.textContent = name;
    content.append(heading);
    if (!items.length) {
      const empty = document.createElement('p');
      empty.textContent = name === 'Next steps' ? 'No next steps identified.' : 'No risks identified from this board.';
      content.append(empty);
      continue;
    }
    const list = document.createElement('ul');
    for (const item of items) {
      const entry = document.createElement('li');
      entry.textContent = item;
      list.append(entry);
    }
    content.append(list);
  }
}

async function generateSummary(button) {
  const input = JSON.stringify(summaryInput(currentBoard()));
  const request = new AbortController();
  summaryRequest = request;
  button.disabled = true;
  $('#summary-content').replaceChildren();
  $('#summary-status').textContent = 'Generating your summary…';
  try {
    const response = await fetch('/api/summary', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: input, signal: request.signal
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? 'Summary unavailable. Try again.');
    if (request.signal.aborted) return;
    if (input !== JSON.stringify(summaryInput(currentBoard()))) {
      $('#summary-status').textContent = 'The board changed. Generate a new summary.';
      return;
    }
    summaryCache = { input, summary: data.summary };
    $('#summary-status').textContent = 'Generated by Google Gemini';
    displaySummary(data.summary);
  } catch (error) {
    if (!request.signal.aborted) {
      $('#summary-status').textContent = error instanceof SyntaxError || error instanceof TypeError
        ? 'The summary service could not be reached. Try again.' : error.message;
    }
  } finally {
    if (summaryRequest === request) {
      summaryRequest = null;
      button.disabled = false;
    }
  }
}

summaryDialog.addEventListener('close', () => {
  if (summaryDialog.open) return;
  summaryRequest?.abort();
  summaryRequest = null;
  $('[data-action="generate"]').disabled = false;
});

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const listId = button.closest('[data-list]')?.dataset.list;
  const cardId = button.closest('[data-card]')?.dataset.card;
  switch (button.dataset.action) {
    case 'switch-board': {
      const error = commit(next => {
        if (!next.boards.some(board => board.id === button.dataset.id)) return false;
        next.activeId = button.dataset.id;
        return true;
      });
      if (error) return toast(error);
      search.value = '';
      renderColumns();
      columns.scrollLeft = 0;
      $('#board-nav [aria-current="page"]')?.focus();
      break;
    }
    case 'new-board': openEditor('board'); break;
    case 'edit-board': openEditor('board', currentBoard().id); break;
    case 'new-list': openEditor('list'); break;
    case 'edit-list': openEditor('list', listId); break;
    case 'new-card': openEditor('card', listId); break;
    case 'edit-card': openEditor('card', listId, cardId); break;
    case 'close-editor': editor.close(); break;
    case 'delete': deleteItem(); break;
    case 'summary': showSummary(); break;
    case 'close-summary': summaryDialog.close(); break;
    case 'generate': generateSummary(button); break;
  }
});

function clearDropTargets() {
  columns.querySelectorAll('.drop-active, .drop-before').forEach(element =>
    element.classList.remove('drop-active', 'drop-before')
  );
}

columns.addEventListener('dragstart', event => {
  const card = event.target.closest('.card[draggable="true"]');
  if (!card) return;
  dragged = { boardId: currentBoard().id, listId: card.closest('.column').dataset.list, cardId: card.dataset.card };
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', card.dataset.card);
  card.classList.add('dragging');
});

columns.addEventListener('dragover', event => {
  const column = event.target.closest('.column');
  if (!dragged || !column) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  clearDropTargets();
  column.classList.add('drop-active');
  const card = event.target.closest('.card');
  if (card?.dataset.card !== dragged.cardId) card?.classList.add('drop-before');
});

columns.addEventListener('dragleave', event => {
  if (!columns.contains(event.relatedTarget)) clearDropTargets();
});

function finishDrag() {
  clearDropTargets();
  columns.querySelector('.dragging')?.classList.remove('dragging');
  dragged = null;
}
columns.addEventListener('dragend', finishDrag);

columns.addEventListener('drop', event => {
  const column = event.target.closest('.column');
  if (!dragged || !column) return;
  event.preventDefault();
  const { boardId, listId, cardId } = dragged;
  const beforeId = event.target.closest('.card')?.dataset.card ?? null;
  finishDrag();
  if (beforeId === cardId) return;
  const error = commit(next => {
    const board = next.boards.find(item => item.id === boardId);
    return board && moveCard(board, listId, cardId, column.dataset.list, beforeId);
  });
  toast(error || 'Card moved.');
});

search.addEventListener('input', renderColumns);
window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY || editor.open) return;
  try {
    const updated = readWorkspace(localStorage);
    if (!updated) return;
    finishDrag();
    workspace = updated;
    render();
  } catch {
    toast('The workspace could not be refreshed from browser storage.');
  }
});
render();
