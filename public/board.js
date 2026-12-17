export const STORAGE_KEY = 'relay.workspace.v1';
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const id = () => crypto.randomUUID();

export function newBoard(title, description = '') {
  return {
    id: id(), title, description,
    lists: [
      { id: id(), title: 'To do', done: false, cards: [] },
      { id: id(), title: 'In progress', done: false, cards: [] },
      { id: id(), title: 'Done', done: true, cards: [] }
    ]
  };
}

export function demoWorkspace() {
  const board = newBoard('Studio launch', 'Plan, build, and ship the new studio website.');
  board.lists.unshift({ id: id(), title: 'Backlog', done: false, cards: [] });
  const dateIn = days => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  };
  const makeCard = (title, description, priority, days) => ({
    id: id(), title, description, priority, due: days == null ? '' : dateIn(days)
  });
  board.lists[0].cards = [
    makeCard('Collect launch references', 'Gather examples of landing pages and launch emails we like.', 'Low'),
    makeCard('Outline the FAQ page', 'Use common client questions to define the first draft.', 'Medium')
  ];
  board.lists[1].cards = [
    makeCard('Draft homepage copy', 'Write the headline, service descriptions, and primary call to action.', 'High', 2),
    makeCard('Prepare launch checklist', 'Include analytics, browser testing, and a final content review.', 'Medium', 4)
  ];
  board.lists[2].cards = [
    makeCard('Build the responsive homepage', 'The mobile hero needs approved homepage copy before layout can be finalized.', 'High', -1),
    makeCard('Review visual direction', 'Compare the two layout options and capture feedback.', 'Medium', 1)
  ];
  board.lists[3].cards = [
    makeCard('Define the project scope', 'Agree on the launch pages and what can wait until after release.', 'Medium'),
    makeCard('Set up the project workspace', 'Create the board, add starter tasks, and identify milestones.', 'Low')
  ];
  const second = newBoard('Personal projects', 'Keep small ideas and side projects moving.');
  return { version: 1, activeId: board.id, boards: [board, second] };
}

export function readWorkspace(storage) {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return null;
  const workspace = JSON.parse(raw);
  if (workspace?.version !== 1 || !Array.isArray(workspace.boards) || !workspace.boards.length) {
    throw new Error('Unsupported workspace format.');
  }
  return workspace;
}

export function moveCard(board, fromId, cardId, toId, beforeId = null) {
  const source = board.lists.find(list => list.id === fromId);
  const target = board.lists.find(list => list.id === toId);
  const sourceIndex = source?.cards.findIndex(card => card.id === cardId) ?? -1;
  if (!target || sourceIndex === -1 || beforeId === cardId) return false;
  if (beforeId && !target.cards.some(card => card.id === beforeId)) return false;
  const [card] = source.cards.splice(sourceIndex, 1);
  const targetIndex = beforeId ? target.cards.findIndex(item => item.id === beforeId) : target.cards.length;
  target.cards.splice(targetIndex, 0, card);
  return true;
}

export function boardStats(board) {
  const total = board.lists.reduce((sum, list) => sum + list.cards.length, 0);
  const done = board.lists.reduce((sum, list) => sum + (list.done ? list.cards.length : 0), 0);
  return { total, done, percent: total ? Math.round(done * 100 / total) : 0 };
}

export function summaryInput(board) {
  return {
    title: board.title,
    description: board.description,
    lists: board.lists.map(list => ({
      title: list.title, done: list.done,
      cards: list.cards.map(({ title, description, priority, due }) => ({ title, description, priority, due }))
    }))
  };
}
