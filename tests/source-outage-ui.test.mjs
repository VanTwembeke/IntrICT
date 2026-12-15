import React from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import MessagesPage from '../src/app/dashboard/messages/MessagesPage';
import MijnFacturenPage from '../src/app/dashboard/mijn-facturen/page';
import AanvragenPage from '../src/app/dashboard/aanvragen/page';

const { createClient, redirect } = vi.hoisted(() => ({ createClient: vi.fn(), redirect: vi.fn((path) => { throw new Error(`redirect:${path}`); }) }));
vi.mock('@/lib/supabase/server', () => ({ createClient }));
vi.mock('next/navigation', () => ({ redirect }));
vi.mock('framer-motion', () => {
  const element = (tag) => function MotionTestElement({ children, initial, animate, exit, transition, layout, whileHover, whileTap, ...props }) {
    void initial; void animate; void exit; void transition; void layout; void whileHover; void whileTap;
    return React.createElement(tag, props, children);
  };
  return { AnimatePresence: ({ children }) => children, motion: { div: element('div'), button: element('button') } };
});
beforeEach(() => vi.clearAllMocks());
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const profile = { id: 'admin', role: 'admin', full_name: 'Admin', email: 'admin@example.test' };
const conversation = { id: 'conversation', subject: 'Bestaand gesprek', created_at: '2026-01-01', updated_at: '2026-01-01', created_by: 'admin', last_message: null, unread_count: 0 };

test('failed inbox refresh retains previous conversations and retry replaces them only on success', async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ conversation: { ...conversation, conversation_participants: [] }, messages: [] }) })
    .mockResolvedValueOnce({ ok: false, json: async () => ({ error: 'private source failure' }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ conversations: [] }) });
  vi.stubGlobal('fetch', fetch);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  render(React.createElement(MessagesPage, { profile, allProfiles: [], initialConversations: [conversation] }));
  fireEvent.click(screen.getByRole('button', { name: /Bestaand gesprek/ }));
  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Gesprekken konden niet worden geladen.'));
  expect(screen.getByRole('button', { name: /Bestaand gesprek/ })).toBeTruthy();
  expect(screen.queryByText('Geen gesprekken gevonden')).toBeNull();
  expect(screen.queryByText(/private source failure/)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Opnieuw proberen' }));
  await waitFor(() => expect(screen.getByText('Geen gesprekken gevonden')).toBeTruthy());
  expect(screen.queryByRole('alert')).toBeNull();
  expect(fetch).toHaveBeenLastCalledWith('/api/messages', { cache: 'no-store' });
});

test.each([
  ['HTTP failure', () => Promise.resolve({ ok: false, json: async () => ({ error: 'private error' }) })],
  ['network failure', () => Promise.reject(new Error('network failure'))],
  ['invalid JSON', () => Promise.resolve({ ok: true, json: async () => { throw new SyntaxError('invalid JSON'); } })],
  ['missing conversations', () => Promise.resolve({ ok: true, json: async () => ({}) })],
  ['null body', () => Promise.resolve({ ok: true, json: async () => null })],
])('initial inbox %s settles loading without an empty state and can recover', async (_name, failure) => {
  let resolveRetry;
  const fetch = vi.fn().mockImplementationOnce(failure).mockImplementationOnce(() => new Promise((resolve) => { resolveRetry = resolve; }));
  vi.stubGlobal('fetch', fetch);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  render(React.createElement(MessagesPage, { profile, allProfiles: [] }));
  await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
  expect(screen.queryByText('Berichten Laden...')).toBeNull();
  expect(screen.queryByText('Geen gesprekken gevonden')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Opnieuw proberen' }));
  expect(screen.getByRole('button', { name: 'Opnieuw laden...' }).disabled).toBe(true);
  resolveRetry({ ok: true, json: async () => ({ conversations: [conversation] }) });
  await waitFor(() => expect(screen.getByRole('button', { name: /Bestaand gesprek/ })).toBeTruthy());
  expect(screen.queryByRole('alert')).toBeNull();
});

test('successful empty inbox shows the empty state without a load error', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ conversations: [] }) }));
  render(React.createElement(MessagesPage, { profile, allProfiles: [] }));
  await waitFor(() => expect(screen.getByText('Geen gesprekken gevonden')).toBeTruthy());
  expect(screen.queryByRole('alert')).toBeNull();
});

function requestsSource(result, { user = { id: 'admin' }, role = 'admin', reject = false } = {}) {
  const query = { select: vi.fn().mockReturnThis(), order: vi.fn(() => reject ? Promise.reject(new Error('private database detail')) : Promise.resolve(result)) };
  const roleQuery = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), single: vi.fn().mockResolvedValue({ data: { role } }) };
  const from = vi.fn((table) => table === 'profiles' ? roleQuery : query);
  createClient.mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user } }) }, from });
  return { query, from, roleQuery };
}

test.each(['returned error', 'thrown error', 'missing data'])('requests page renders a distinct safe source error for %s', async (kind) => {
  requestsSource({ data: null, error: kind === 'missing data' ? null : { message: 'private database detail' } }, { reject: kind === 'thrown error' });
  render(await AanvragenPage());
  expect(screen.getByRole('alert').textContent).toContain('Aanvragen konden niet worden geladen.');
  expect(screen.queryByText('Nog geen aanvragen.')).toBeNull();
  expect(screen.queryByText(/0 nieuw/)).toBeNull();
  expect(screen.queryByText(/private database detail/)).toBeNull();
  expect(screen.getByRole('link', { name: 'Opnieuw proberen' }).getAttribute('href')).toBe('/dashboard/aanvragen');
});

test('requests page shows empty only after a successful empty query', async () => {
  requestsSource({ data: [], error: null });
  render(await AanvragenPage());
  expect(screen.getByText('Nog geen aanvragen.')).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
});

test('successful server reads preserve joined customer data, priority ordering, and search', async () => {
  const request = (id, date) => ({ id, user_id: id, status: 'pending', created_at: date, package_name: 'Pakket', package_price: 100, profile: { full_name: id, email: `${id}@example.test`, company: `Bedrijf ${id}`, phone: '12345' } });
  const { query, roleQuery } = requestsSource({ data: [request('newer', '2026-01-02'), request('oldest', '2026-01-01')], error: null });
  render(await AanvragenPage());
  expect(query.select).toHaveBeenCalledWith('*, profile:profiles(full_name, email, company, phone)');
  expect(query.order).toHaveBeenCalledWith('created_at', { ascending: false });
  expect(roleQuery.eq).toHaveBeenCalledWith('id', 'admin');
  expect(screen.getAllByRole('button', { expanded: false })[0].textContent).toContain('oldest');
  fireEvent.click(screen.getByRole('button', { name: /oldest/ }));
  expect(screen.getByRole('link', { name: 'oldest@example.test' }).getAttribute('href')).toBe('mailto:oldest@example.test');
  expect(screen.getByText('Bedrijf oldest')).toBeTruthy();
  fireEvent.change(screen.getByRole('searchbox', { name: 'Zoek aanvragen' }), { target: { value: 'newer@example.test' } });
  expect(screen.queryByText('oldest')).toBeNull();
  expect(screen.getByText('newer')).toBeTruthy();
});

test.each([
  [{ user: null }, '/login'],
  [{ role: 'user' }, '/dashboard'],
])('requests page preserves access redirects for %j', async (options, destination) => {
  const { from } = requestsSource({ data: [], error: null }, options);
  await expect(AanvragenPage()).rejects.toThrow(`redirect:${destination}`);
  expect(from).not.toHaveBeenCalledWith('package_requests');
});



const response = (body, ok = true) => ({ ok, json: async () => body });
const thread = (id) => ({ ...conversation, id, subject: `Gesprek ${id}` });
const detail = (row) => response({ conversation: { ...row, conversation_participants: [] }, messages: [] });

test('a late detail response cannot replace the selected thread or expose its composer', async () => {
  const a = thread('A'), b = thread('B');
  let slowA;
  const fetch = vi.fn((url) => {
    if (url.endsWith('/conversation/A')) return new Promise((resolve) => { slowA = resolve; });
    if (url.endsWith('/conversation/B')) return Promise.resolve(detail(b));
    return Promise.resolve(response({ conversations: [a, b] }));
  });
  vi.stubGlobal('fetch', fetch);
  render(React.createElement(MessagesPage, { profile, allProfiles: [], initialConversations: [a, b] }));
  fireEvent.click(screen.getByRole('button', { name: /Gesprek A/ }));
  expect(screen.queryByPlaceholderText('Typ je bericht...')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /Gesprek B/ }));
  await screen.findByRole('heading', { name: 'Gesprek B' });
  await act(async () => slowA(detail(a)));
  expect(screen.queryByRole('heading', { name: 'Gesprek A' })).toBeNull();
  expect(screen.getByRole('heading', { name: 'Gesprek B' })).toBeTruthy();
});

test('detail outage hides previous composer, retry opens the selected thread, draft stays with original', async () => {
  const a = thread('A'), b = thread('B');
  let brokenB = true;
  vi.stubGlobal('fetch', vi.fn(async (url) => url.endsWith('/conversation/A') ? detail(a) :
    url.endsWith('/conversation/B') ? (brokenB ? response({}, false) : detail(b)) :
      response({ conversations: [a, b] })));
  vi.spyOn(console, 'error').mockImplementation(() => {});
  render(React.createElement(MessagesPage, { profile, allProfiles: [], initialConversations: [a, b] }));
  fireEvent.click(screen.getByRole('button', { name: /Gesprek A/ }));
  fireEvent.change(await screen.findByPlaceholderText('Typ je bericht...'), { target: { value: 'Alleen voor A' } });
  fireEvent.click(screen.getByRole('button', { name: /Gesprek B/ }));
  expect((await screen.findByRole('alert')).textContent).toContain('Dit gesprek kon niet worden geladen.');
  expect(screen.queryByPlaceholderText('Typ je bericht...')).toBeNull();
  brokenB = false;
  fireEvent.click(screen.getByRole('button', { name: 'Opnieuw proberen' }));
  expect((await screen.findByPlaceholderText('Typ je bericht...')).value).toBe('');
  fireEvent.click(screen.getByRole('button', { name: /Gesprek A/ }));
  expect((await screen.findByPlaceholderText('Typ je bericht...')).value).toBe('Alleen voor A');
});

test('older conversations can be loaded after the first page without dropping initial rows', async () => {
  const first = Array.from({ length: 20 }, (_, i) => thread(`nieuw-${i}`));
  const fetch = vi.fn(async () => response({ conversations: [thread('oud')] }));
  vi.stubGlobal('fetch', fetch);
  render(React.createElement(MessagesPage, { profile, allProfiles: [], initialConversations: first }));
  fireEvent.click(screen.getByRole('button', { name: 'Meer gesprekken laden' }));
  expect(await screen.findByRole('button', { name: /Gesprek oud/ })).toBeTruthy();
  expect(screen.getByRole('button', { name: /Gesprek nieuw-0/ })).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith('/api/messages?limit=50&offset=20', { cache: 'no-store' });
});

test('invoice read errors do not render an empty invoice list', async () => {
  const invoices = {
    select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), not: vi.fn().mockReturnThis(),
    order: vi.fn().mockResolvedValue({ data: null, error: { message: 'private database detail' } }),
  };
  const roles = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), single: vi.fn().mockResolvedValue({ data: { role: 'user' } }) };
  createClient.mockResolvedValue({
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'fixture' } } }) },
    from: (table) => table === 'profiles' ? roles : invoices,
  });
  await expect(MijnFacturenPage()).rejects.toThrow('Facturen konden niet worden geladen.');
  invoices.order.mockResolvedValue({ data: [], error: null });
  render(await MijnFacturenPage());
  expect(screen.getByText('Nog geen facturen beschikbaar.')).toBeTruthy();
});
