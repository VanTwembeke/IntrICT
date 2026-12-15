import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import KalenderClient from '../src/app/dashboard/kalender/KalenderClient';

vi.mock('@/components/dashboard/DashboardShell', () => ({ useViewMode: () => ({ viewAs: 'user' }) }));
vi.mock('framer-motion', () => ({
  AnimatePresence: ({ children }) => children,
  motion: {
    div: ({ children, initial, animate, exit, ...props }) => React.createElement('div', props, children),
  },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('out-of-order week response cannot clear a newer failure or stop its retry', async () => {
  const requests = [];
  vi.stubGlobal('fetch', vi.fn((url, { signal }) => new Promise(resolve => requests.push({ url, signal, resolve }))));
  render(React.createElement(KalenderClient, {
    isAdmin: false, initialAppointments: [], appointmentTypes: [], workingHours: [], users: [], calendarToken: null, currentUserId: 'fixture',
  }));
  fireEvent.click(screen.getByRole('button', { name: 'Volgende week' }));
  fireEvent.click(screen.getByRole('button', { name: 'Volgende week' }));
  expect(requests[0].signal.aborted).toBe(true);
  await act(async () => requests[1].resolve({ ok: false }));
  expect(screen.getByRole('alert').textContent).toContain('konden niet worden geladen');
  await act(async () => requests[0].resolve({ ok: true, json: async () => [] }));
  expect(screen.getByRole('alert')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Opnieuw proberen' }));
  expect(requests[2].url).toBe(requests[1].url);
  await act(async () => requests[2].resolve({ ok: true, json: async () => [] }));
  expect(screen.queryByRole('alert')).toBeNull();
});
