const assert = require('node:assert/strict');
const { test } = require('node:test');
const { compileFunction } = require('node:vm');
const { build } = require('vite');

// Bundle the actual client in memory. Keep asset paths instead of embedding every sprite.
async function client(modules) {
  const [result] = await build({
    configFile: false,
    logLevel: 'error',
    define: { __PASEO_PETS_VERSION__: '"test"' },
    plugins: [
      {
        name: 'asset-paths',
        load(id) {
          if (id.endsWith('/client/assets.ts')) return 'export const assetUri = path => path';
        }
      }
    ],
    build: {
      write: false,
      lib: { entry: 'src/index.client.tsx', formats: ['cjs'] },
      rollupOptions: { external: (id) => /^(?:react|@getpaseo|@siberiacancode|zod)/.test(id) }
    }
  });
  const entry = {};
  compileFunction(result.output[0].code, ['module', 'require'])(
    entry,
    (id) => modules[id] ?? require(id)
  );
  return entry.exports;
}

test('Pet stats opens once across rapid clicks and commands, then reopens after close', async () => {
  let unmount;
  const loadingSettings = () => ({ status: 'loading' });
  const mount = (effect) => (unmount = effect());
  const contribute = await client({
    '@getpaseo/plugin/client': { useSettings: loadingSettings },
    '@getpaseo/plugin/client/ui': {},
    '@siberiacancode/reactuse': { createStore: () => ({}) },
    'react-native': {},
    react: {
      ...require('react'),
      useLayoutEffect: mount
    }
  });
  let screen;
  let sidebar;
  let command;
  contribute({
    addScreen: (item) => (screen = item),
    addSidebarHeaderItem: (item) => (sidebar = item),
    addCommandCenterItem: (item) => (command = item),
    addSidebarFooterItem() {},
    addSettingsScreen() {}
  });
  const props = { host: { id: 'test' } };
  const opened = [];
  const openScreen = (route) => opened.push(route);
  assert.throws(
    () =>
      command.onSelect({
        openScreen: () => {
          throw new Error('unavailable');
        }
      }),
    /unavailable/
  );
  command.onSelect({ openScreen });
  assert.equal(opened[0].screenId, screen.id);
  screen.Component(props);
  command.onSelect({ openScreen });
  assert.equal(opened.length, 1, 'The command must not stack an open screen');
  unmount();
  const toolbar = (currentScreen) =>
    sidebar.Component({ ...props, currentScreen, openScreen }).props.openStatistics;
  toolbar(opened[0])();
  assert.equal(opened.length, 1, 'Respect the current Paseo route');
  const press = toolbar(null);
  press();
  press();
  press();
  command.onSelect({ openScreen });
  assert.equal(opened.length, 2, 'Only one navigation before the next mount');
  assert.equal(opened[1].screenId, 'statistics');
  screen.Component(props);
  press();
  assert.equal(opened.length, 2, 'A stale button cannot stack a mounted screen');
});

test('Statistics opens without the sidebar, ranks pets, and keeps the selected profile by ID', async () => {
  const cat = { species: 'animals:cat:ginger', joinedAt: Date.now(), sleepMs: 0 };
  const pets = [
    { ...cat, id: 'one', steps: 100, balls: 4, activeMs: 60_000 },
    {
      ...cat,
      id: 'two',
      steps: 450,
      balls: 0,
      activeMs: 120_000,
      journal: { pats: 17, scenes: { 'sakura-forest': 120_000 } }
    }
  ];
  const archived = { joinedAt: cat.joinedAt, steps: 450, balls: 0 };
  // Keep the screen's hook values between button presses, without starting timers or a host.
  const states = new Map();
  let state;
  let index;
  let receive;
  let subscribedPet;
  let receiveRecords;
  let visibleGoals;
  let modal;
  let refresh;
  /* eslint-disable react/no-unnecessary-use-prefix -- Stubs must use the runtime's hook names. */
  const contribute = await client({
    '@getpaseo/plugin/client': {
      useSettings: ({ schema }) => ({ status: 'ready', values: schema.parse({ pets, archived }) }),
      useSubscription(contract, { petId }, callback) {
        if (contract.name === 'pets.work-records') {
          receiveRecords = callback;
          return { status: 'live' };
        }
        assert.equal(contract.name, 'pets.work');
        subscribedPet = petId;
        receive = callback;
        return { status: 'live' };
      }
    },
    '@getpaseo/plugin/client/ui': { Icon: 'Icon', ScrollView: 'ScrollView' },
    '@siberiacancode/reactuse': {
      createStore: () => ({}),
      useInterval(callback, delay) {
        assert.equal(delay, 5000);
        refresh = callback;
      }
    },
    'react-native': {
      useColorScheme: () => 'dark',
      Modal: 'Modal',
      ScrollView: 'ScrollView',
      Pressable: 'Pressable',
      Text: 'Text',
      View: 'View',
      Image: 'Image'
    },
    react: {
      ...require('react'),
      useLayoutEffect() {},
      useState(initial) {
        const values = state;
        const slot = index++;
        if (!(slot in values)) values[slot] = typeof initial === 'function' ? initial() : initial;
        return [values[slot], (value) => (values[slot] = value)];
      },
      useRef: (current) => ({ current }),
      useMemo: (compute) => compute()
    }
  });
  /* eslint-enable react/no-unnecessary-use-prefix */
  const screens = [];
  let command;
  contribute({
    addScreen: (screen) => screens.push(screen),
    addCommandCenterItem: (item) => (command = item),
    addSidebarHeaderItem() {},
    addSidebarFooterItem() {},
    addSettingsScreen() {}
  });
  assert.deepEqual(
    screens.map((screen) => screen.id),
    ['statistics']
  );
  let opened;
  command.onSelect({ openScreen: (route) => (opened = route) });
  assert.equal(opened.screenId, screens[0].id);

  const props = {
    theme: {
      colors: { surface0: '#141414', foregroundMuted: '#999999', statusSuccess: '#44B266' }
    },
    host: { id: 'test' },
    layout: { compact: false },
    params: {}
  };
  const buttons = new Map();
  function visit(node) {
    if (Array.isArray(node)) return node.map(visit).join(' ');
    if (!node?.props) return typeof node === 'string' || typeof node === 'number' ? node : '';
    if (typeof node.type === 'function') {
      const key = node.key ? `${node.type.name}:${node.key}` : node.type;
      state = states.get(key) ?? [];
      states.set(key, state);
      index = 0;
      return visit(node.type(node.props));
    }
    if (node.type === 'ScrollView')
      node.props.onLayout?.({ nativeEvent: { layout: { width: 900 } } });
    if (node.props.accessibilityRole === 'progressbar') {
      visibleGoals.push(node.props.accessibilityLabel);
      const { now, max } = node.props.accessibilityValue;
      const { foregroundMuted, statusSuccess } = props.theme.colors;
      assert.equal(
        node.props.children.props.style.backgroundColor,
        now === max ? statusSuccess : foregroundMuted
      );
    }
    const text = visit(node.props.children);
    if (node.type === 'Modal') {
      modal = { text: text.replaceAll(/\s+/g, ' '), close: node.props.onRequestClose };
    }
    if (node.props.onPress)
      buttons.set(node.props.accessibilityLabel ?? text.trim(), node.props.onPress);
    return text;
  }
  function render() {
    modal = undefined;
    visibleGoals = [];
    buttons.clear();
    return visit(screens[0].Component(props)).replaceAll(/\s+/g, ' ');
  }
  const board = render();
  assert.match(
    board,
    /Pet leaderboard.*Distance.*Cat #2.*450 m.*Cat #1.*100 m.*Shared achievements.*Show all 24 achievements/
  );
  assert.match(board, /of 24 unlocked/);
  assert.equal(visibleGoals.length, 3);
  assert.doesNotMatch(board, /Walked 1 km together/);
  receiveRecords({ projects: 3, sessions: 8, actions: 92 });
  render();
  assert.deepEqual(visibleGoals.slice(0, 2), ['Mission control', 'Desk buddy']);
  buttons.get('View achievement: Desk buddy')();
  render();
  assert.match(modal.text, /In progress Desk buddy.*8 \/ 10 80%.*2 more sessions/);
  // The target stays open through a refresh, even after it leaves the closest three.
  receiveRecords({ projects: 3, sessions: 10, actions: 92 });
  refresh();
  render();
  assert.match(modal.text, /Unlocked Desk buddy.*10 \/ 10 100%/);
  buttons.get('Close achievement')();
  render();
  assert.equal(modal, undefined);
  assert.equal(visibleGoals.length, 3);
  assert.ok(!visibleGoals.includes('Desk buddy'));
  buttons.get('Show all 24 achievements')();
  const expanded = render();
  assert.equal(new Set(visibleGoals).size, 24);
  assert.match(expanded, /Mission control 92 \/ 100/);
  assert.match(expanded, /Walked 1 km together/);
  assert.match(expanded, /First request Unlocked/);
  assert.match(expanded, /Project hopper Unlocked/);
  assert.doesNotMatch(expanded, /Four digits|First edit|Show all|Categories/);
  buttons.get('View achievement: On the move')();
  render();
  assert.match(
    modal.text,
    /Unlocked On the move Walk 1 km together 1 km \/ 1 km 100%.*Shared achievement/
  );
  modal.close();
  render();
  assert.equal(modal, undefined);
  buttons.get('View achievement: Best friends')();
  render();
  assert.match(modal.text, /In progress Best friends.*17 \/ 100 17%.*Cat #2 · 83 more pats/);
  buttons.get('Dismiss achievement')();
  refresh();
  render();
  assert.equal(modal, undefined);
  assert.equal(visibleGoals.length, 24);
  buttons.get('Show less')();
  render();
  assert.equal(visibleGoals.length, 3);
  assert.doesNotMatch(board, /AI activity|Team effort|Working together|Host totals/);
  assert.equal(subscribedPet, undefined);
  buttons.get('Rank by balls caught')();
  assert.match(render(), /Cat #1.*100 m 1m 4.*Cat #2/);
  buttons.get('View Cat #2')();
  pets[1].balls = 5;
  pets[1].steps = 7178.8;
  // Host checkpoints and navigation should not leak new counters between ticks.
  assert.match(
    render(),
    /Cat #2.*Distance 450 m Balls caught 0.*Times petted 17.*Favorite location Sakura Forest/
  );
  refresh();
  assert.match(render(), /Cat #2.*Distance 7\.2 km Balls caught 5/);
  assert.equal(subscribedPet, 'two');
  receive({ projects: 3, sessions: 7, completed: 21, favoriteModel: 'model-b' });
  const second = render();
  assert.match(
    second,
    /Working together Projects 3 Work sessions 7 Completed requests 21 Favorite model model-b/
  );
  assert.doesNotMatch(
    second,
    /Sleep time|Success rate|Permissions|AI activity|Host totals|Shared achievements/
  );
  buttons.get('Next pet')();
  const first = render();
  assert.match(first, /Cat #1.*100/);
  assert.equal(subscribedPet, 'one');
  assert.doesNotMatch(first, /model-b|Completed requests 21/);
  receive({ projects: 1, sessions: 1, completed: 2 });
  assert.match(render(), /Projects 1 Work sessions 1 Completed requests 2 Favorite model —/);
  buttons.get('Leaderboard')();
  props.layout.compact = true;
  assert.match(render(), /Cat #2.*Cat #1/);
  buttons.get('Rank by distance')();
  assert.match(render(), /Cat #2.*7\.2 km.*Cat #1.*100 m/);
  buttons.get('Rank by active time')();
  assert.match(render(), /Cat #2.*2m.*Cat #1.*1m/);
  buttons.get('View Cat #1')();
  receiveRecords({ projects: 0, sessions: 0, actions: 0 });
  pets.length = 0;
  assert.match(render(), /Add pet.*Shared achievements.*450 m \/ 1 km.*walk 550 m more/);
  pets.push({ ...cat, id: 'three', steps: 7, activeMs: 100, balls: 0 });
  assert.match(render(), /Pet leaderboard.*Cat.*457 m \/ 1 km/);
});
