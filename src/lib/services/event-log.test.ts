import { describe, expect, it } from 'vitest';
import { EventLog, hex } from './event-log';

describe('EventLog', () => {
  it('records only while enabled and keeps the log after stopping', () => {
    const log = new EventLog();
    log.log('trainer', 'before');
    log.start();
    log.log('trainer', 'during');
    log.stop();
    log.log('trainer', 'after');
    expect(log.text()).toMatch(/^\d{4}-\d\d-\d\dT[\d:.]+Z \[trainer\] during$/m);
    expect(log.text()).not.toMatch(/before|after/);
  });

  it('continues the same log when switched off and on', () => {
    const log = new EventLog();
    log.start();
    log.log('app', 'first ride');
    log.stop();
    log.start();
    expect(log.text()).toContain('first ride');
  });

  it('changes nothing when started twice', () => {
    const log = new EventLog();
    log.start();
    const text = log.text();
    log.start();
    expect(log.text()).toBe(text);
  });

  it('forgets the past only when cleared', () => {
    const log = new EventLog();
    log.start();
    log.log('app', 'first ride');
    log.clear();
    log.log('app', 'second ride');
    expect(log.text()).not.toContain('first ride');
    expect(log.text()).toContain('second ride');
  });

  it('returns the newest lines', () => {
    const log = new EventLog();
    log.start();
    for (const n of [1, 2, 3]) log.log('app', `line ${n}`);
    expect(log.tail(2)).toMatch(/^\S+ \[app\] line 2\n\S+ \[app\] line 3$/);
  });

  it('prints only the bytes a view covers', () => {
    expect(hex(new DataView(Uint8Array.of(1, 2, 255, 4).buffer, 1, 2))).toBe('02 ff');
  });
});
