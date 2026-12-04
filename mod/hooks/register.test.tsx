import { expect, test } from 'claude-code/testing'

import type { View, Worktree } from '../types'

const row = (over: Partial<Worktree>): Worktree => ({
  id: 'w1',
  name: 'claude-code-worktrees',
  path: '/repo',
  root: true,
  branch: 'main',
  origin: 'ccwt',
  locked: false,
  lockReason: null,
  provisioned: true,
  repairing: null,
  services: [{ name: 'dev', state: 'running', port: 5249, url: 'http://localhost:5249', startedAt: null, exitCode: null, reachable: true }],
  issues: [],
  ...over,
})

const VIEW: View = {
  kind: 'here',
  projectId: 'p1',
  projectName: 'claude-code-worktrees',
  dashboard: 'http://localhost:5600/project/p1',
  hereId: 'w1',
  rows: [
    row({}),
    row({
      id: 'w2',
      name: 'mod-desktop-look',
      path: '/repo/.claude/worktrees/mod-desktop-look',
      root: false,
      services: [{ name: 'dev', state: 'stopped', port: 5229, url: 'http://localhost:5229', startedAt: null, exitCode: null, reachable: false }],
    }),
  ],
  others: [],
  pulls: { w2: { number: 78, title: 't', url: 'https://x/78', state: 'merged' } },
  holders: {},
}

const BAND = {
  plugin: 'ccwt-mod',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 100, scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const

test('the band draws on every surface, a merged worktree at rest offering removal', async ($, on) => {
  on('state.get', (_, e) => ({ value: e.key === 'view' ? { value: VIEW, version: 1 } : { value: undefined, version: 0 } }))

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /claude-code-worktrees/ }))?.text).toContain('claude-code-worktrees')
    expect((await ui.find({ type: 'Text', text: /PR #78 merged/ }))?.text).toBe('PR #78 merged')
    expect(await ui.find({ type: 'Link', text: /^remove\.\.\.$/i })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /WORKTREE/ })).toBeUndefined()
    await ui.unmount()
  }
})

test('on VS Code a long name reaches the drawing whole, for the surface to cut', async ($, on) => {
  const long = { ...VIEW, rows: [row({ name: 'kape-5348-express-security-auth-redirect-and-more' }), ...VIEW.rows.slice(1)] }
  on('state.get', (_, e) => ({ value: e.key === 'view' ? { value: long, version: 1 } : { value: undefined, version: 0 } }))

  const ui = await $.ui.mount({ ...BAND, surface: 'vscode', props: { ...BAND.props, bodyColumns: 70 } })
  expect((await ui.find({ type: 'Text', text: /^kape-/ }))?.text).toBe('kape-5348-express-security-auth-redirect-and-more')
  await ui.unmount()
})

test('the minimized bar leads with the session worktree and its port, on every surface', async ($, on) => {
  on('state.get', (_, e) => ({
    value: e.key === 'view' ? { value: VIEW, version: 1 } : e.key === 'minimized' ? { value: true, version: 1 } : { value: undefined, version: 0 },
  }))

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /^claude-code-worktrees$/ }))?.text).toBe('claude-code-worktrees')
    expect((await ui.find({ type: 'Link', text: ':5249' }))?.text).toBe(':5249')
    expect((await ui.find({ type: 'Text', text: /more/ }))?.text).toBe('+1 more')
    await ui.unmount()
  }
})
