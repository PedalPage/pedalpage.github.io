// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { expect, it, vi } from 'vitest';
import { settings, store } from './settings.svelte';

it('tells when the storage cannot be read', async () => {
  vi.spyOn(store, 'settings').mockRejectedValueOnce(new Error('blocked'));
  await settings.load();
  expect(settings.error).toContain('blocked');
  expect(settings.loaded).toBe(false);
});

it('tells when a change was not saved, until one is', async () => {
  vi.spyOn(store, 'updateSettings').mockRejectedValueOnce(new Error('disk full'));
  expect(await settings.setRider(216, 80)).toBe(false);
  expect(settings.error).toContain('disk full');
  expect(settings.ftpW).toBeUndefined();
  expect(await settings.setRider(216, 80)).toBe(true);
  expect(settings).toMatchObject({ error: '', ftpW: 216, weightKg: 80 });
});
