import test from 'node:test';
import assert from 'node:assert/strict';
import { demoWorkspace, boardStats, moveCard, readWorkspace, summaryInput, STORAGE_KEY } from '../public/board.js';
import { onRequest } from '../functions/api/summary.js';

test('moves and reorders cards without losing their identity, progress, or saved order', () => {
  const initial = demoWorkspace();
  const [board] = initial.boards;
  const [backlog, todo, , done] = board.lists;
  const [card] = backlog.cards;
  const [first, second] = todo.cards;
  assert.equal(moveCard(board, todo.id, second.id, todo.id, first.id), true);
  assert.equal(moveCard(board, backlog.id, card.id, done.id, 'unknown-card'), false);
  assert.equal(moveCard(board, backlog.id, card.id, done.id), true);
  assert.equal(done.cards.at(-1), card);
  assert.deepEqual(boardStats(board), { total: 8, done: 3, percent: 38 });
  const storage = new Map([[STORAGE_KEY, JSON.stringify(initial)]]);
  const saved = readWorkspace({ getItem: key => storage.get(key) });
  assert.equal(saved.boards[0].lists[1].cards[0].id, second.id);
  assert.equal(saved.boards[0].lists[3].cards.at(-1).id, card.id);
});

function request(board, options = {}) {
  return new Request('http://localhost:3000/api/summary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    body: JSON.stringify(board)
  });
}

test('passes the expected Gemini payload and validates structured output', async () => {
  const input = summaryInput(demoWorkspace().boards[0]);
  const summary = { overview: '2 of 8 cards are complete.', risks: ['The responsive homepage is overdue.'], nextSteps: ['Draft homepage copy.'] };
  const mockGemini = async (url, config) => {
    assert.match(url, /gemini-3\.1-flash-lite:generateContent$/);
    assert.equal(config.headers['x-goog-api-key'], 'test-key');
    const payload = JSON.parse(config.body);
    const snapshot = JSON.parse(payload.contents[0].parts[0].text);
    assert.equal(snapshot.totalCards, 8);
    assert.equal(snapshot.completedCards, 2);
    assert.equal(snapshot.lists[0].cards[0].id, undefined);
    assert.equal(payload.generationConfig.responseMimeType, 'application/json');
    return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(summary) }] } }] });
  };
  const response = await onRequest({ request: request(input), env: { GEMINI_API_KEY: 'test-key' } }, mockGemini);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { summary });
});

test('handles missing configuration, empty boards, quota, and invalid output', async () => {
  const [board, emptyBoard] = demoWorkspace().boards;
  const input = summaryInput(board);
  assert.equal((await onRequest({ request: request(input), env: {} })).status, 503);
  assert.equal((await onRequest({ request: request(summaryInput(emptyBoard)), env: {} })).status, 400);
  assert.equal((await onRequest({ request: request(input, { headers: { Origin: 'https://example.org' } }), env: {} })).status, 403);
  const invoke = mock => onRequest({ request: request(input), env: { GEMINI_API_KEY: 'test-key' } }, mock);
  assert.equal((await invoke(async () => new Response(null, { status: 429 }))).status, 429);
  assert.equal((await invoke(async () => Response.json({ candidates: [] }))).status, 502);
});
