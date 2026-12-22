(function () {
  'use strict';
  const { DIRS, colors: C, store } = Arcade;
  const LEVELS = [
    [
      '#######',
      '#     #',
      '#  #  #',
      '# @$ .#',
      '#     #',
      '#  #  #',
      '#######',
    ],
    [
      '#######',
      '#    .#',
      '# #   #',
      '#  $  #',
      '# @  ##',
      '#    ##',
      '#######',
    ],
    [
      '########',
      '#     .#',
      '# ###  #',
      '#.   $ #',
      '# $ @  #',
      '#   #  #',
      '########',
    ],
    [
      '########',
      '##  #. #',
      '#     @#',
      '#    .##',
      '## $ $ #',
      '##     #',
      '########',
    ],
    [
      '#######',
      '#     #',
      '##  $@#',
      '#. $# #',
      '# #  .#',
      '#     #',
      '#######',
    ],
    [
      '#########',
      '# #  @  #',
      '#    .  #',
      '#  $  . #',
      '#     $ #',
      '#  # ####',
      '#      ##',
      '#########',
    ],
    [
      '#######',
      '# .  .#',
      '#  $ ##',
      '#     #',
      '#   $@#',
      '#  #$.#',
      '#     #',
      '#######',
    ],
    [
      '#########',
      '#       #',
      '#. #$   #',
      '# #@ #  #',
      '#. $   ##',
      '# .$   ##',
      '# # #   #',
      '#########',
    ],
    [
      '########',
      '#    # #',
      '##$   .#',
      '## $ $ #',
      '#.@#   #',
      '#  .   #',
      '#  # # #',
      '########',
    ],
    [
      '########',
      '#  .   #',
      '##@#   #',
      '#  $$ ##',
      '# # $  #',
      '# #  . #',
      '#.     #',
      '########',
    ],
    [
      '########',
      '###  . #',
      '##  .# #',
      '#  @$$ #',
      '#    $##',
      '#  #  ##',
      '#.     #',
      '########',
    ],
    [
      '#########',
      '# .#.  ##',
      '#    # ##',
      '# .# #$ #',
      '# $  #. #',
      '# $   $ #',
      '##  ##@ #',
      '#########',
    ],
  ];

  const indexAt = (cells, x, y) => cells.findIndex(([a, b]) => a === x && b === y);
  function create(level) {
    const history = [];
    const s = { player: null, boxes: [], goals: [], steps: 0 };
    level.forEach((row, y) => [...row].forEach((c, x) => {
      if ('@+'.includes(c)) s.player = [x, y];
      if ('$*'.includes(c)) s.boxes.push([x, y]);
      if ('.*+'.includes(c)) s.goals.push([x, y]);
    }));
    s.wall = (x, y) => !level[y]?.[x] || level[y][x] === '#';
    s.done = () => s.boxes.every(([x, y]) => indexAt(s.goals, x, y) >= 0);
    s.move = (dir) => {
      if (!DIRS[dir]) return null;
      const [dx, dy] = DIRS[dir];
      const x = s.player[0] + dx;
      const y = s.player[1] + dy;
      if (s.wall(x, y)) return null;
      const box = indexAt(s.boxes, x, y);
      if (box >= 0) {
        if (s.wall(x + dx, y + dy) || indexAt(s.boxes, x + dx, y + dy) >= 0) return null;
        s.boxes[box] = [x + dx, y + dy];
      }
      history.push({ player: s.player, box });
      s.player = [x, y];
      s.steps++;
      return box < 0 ? 'move' : 'push';
    };
    s.undo = () => {
      const last = history.pop();
      if (!last) return;
      if (last.box >= 0) s.boxes[last.box] = s.player;
      s.player = last.player;
      s.steps--;
    };
    return s;
  }
  Arcade.logic.sokoban = { LEVELS, create };

  // 안전모와 멜빵바지를 입은 창고지기
  const WORKER = [
    '     ######     ',
    '    #oyyyyo#    ',
    '   #oywyyoyo#   ',
    '   #oywyyoyo#   ',
    '  #yyyyyyyyyy#  ',
    '  ############  ',
    '   #kppppppk#   ',
    '   #ppkppkpp#   ',
    '   #prpppprp#   ',
    '    #ppkkpp#    ',
    '   #rbsrrsbr#   ',
    '  #rrbssssbrr#  ',
    '  #ppbyssybpp#  ',
    '   ##bbbbbb##   ',
    '    #bb##bb#    ',
    '   ####  ####   ',
  ];
  const PALETTE = {
    '#': C.ink, k: C.ink, o: C.orange, y: C.yellow, w: C.chalk,
    p: '#ffcf99', r: C.red, s: C.sky, b: '#3378ae',
  };

  // 한 칸은 16×16 도트. 상자와 벽돌의 윗면에 빛이 닿는다.
  function paintTile(rect, wall, goal, box, player, shade) {
    if (wall) {
      rect(C.ink, 0, 0, 16, 16);
      const brick = (x, y, width) => {
        rect('#314159', x, y, width, 7);
        rect(shade ? '#627998' : '#6c83a1', x, y, width, 5);
        rect('#99b4c7', x, y, width, 1);
        rect('#829db9', x, y + 1, 1, 4);
        rect('#506581', x + width - 1, y + 1, 1, 5);
      };
      brick(0, 0, 15);
      brick(0, 8, 7);
      brick(8, 8, 7);
      return;
    }
    rect(shade ? C.deep : '#194d40', 0, 0, 16, 16);
    rect(C.board, 2, 2, 2, 1);
    rect(C.board, 13, 13, 1, 1);
    if (goal && !box) {
      for (const x of [1, 12]) for (const y of [1, 12]) {
        rect(C.red, x, y === 1 ? 1 : 14, 3, 1);
        rect(C.red, x === 1 ? 1 : 14, y, 1, 3);
      }
      for (let i = 0; i < 6; i++) {
        rect(C.red, 4 + i, 4 + i, 3, 3);
        rect(C.red, 9 - i, 4 + i, 3, 3);
      }
      rect(C.chalk, 7, 7, 2, 2);
    }
    if (box) {
      const edge = goal ? C.line : '#864123';
      const wood = goal ? C.mint : C.orange;
      const light = goal ? '#c8fbc3' : '#ffe196';
      rect(C.ink, 0, 0, 16, 16);
      rect(edge, 1, 1, 14, 14);
      rect(wood, 1, 1, 14, 12);
      rect(light, 1, 1, 14, 1);
      rect(light, 1, 2, 1, 11);
      rect(edge, 3, 3, 10, 9);
      for (const x of [4, 7, 10]) rect(goal ? C.board : '#c6682d', x, 4, 2, 7);
      for (const x of [2, 13]) for (const y of [2, 12]) rect(edge, x, y, 1, 1);
      if (goal) {
        for (let i = 0; i < 3; i++) rect(C.chalk, 4 + i, 7 + i, 2, 2);
        for (let i = 0; i < 5; i++) rect(C.chalk, 6 + i, 9 - i, 2, 2);
      } else {
        for (let i = 0; i < 8; i++) {
          rect(wood, 3 + i, 10 - i, 3, 2);
          rect(light, 3 + i, 10 - i, 1, 1);
        }
      }
    }
    if (player) WORKER.forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== ' ') rect(PALETTE[c], x, y, 1, 1);
    }));
  }

  const SIZE = 432;
  const SAVE = 'sokoban:cleared';
  const LAST = LEVELS.length - 1;
  let nextLevel = null;
  Arcade.register({
    id: 'sokoban', title: '창고지기', kind: 'puzzle', players: 1, best: null,
    pad: 'cross', swipe: 'once', cursor: true,
    desc: '상자를 제자리에 밀어요',
    how: '방향키를 쓰거나 갈 쪽을 눌러 움직여요. 상자를 하나씩 밀어 빨간 표시에 놓아요. 잘못 움직이면 되돌리기 버튼이나 F 키를 눌러요.',
    mount(ctx) {
      const { g, el, at } = ctx.canvas(SIZE, SIZE);
      const saved = store.get(SAVE, 0);
      const cleared = Number.isInteger(saved) ? Math.max(0, Math.min(saved, LEVELS.length)) : 0;
      const limit = Math.min(LAST, cleared);
      let level = Math.min(nextLevel ?? limit, limit);
      nextLevel = null;
      let s;
      let ended = false;
      const reset = (i) => {
        if (ended || i < 0 || i > limit) return;
        level = i;
        s = create(LEVELS[i]);
        draw();
      };
      const undo = () => {
        if (ended || !s.steps) return;
        s.undo();
        ctx.sfx('tick');
        draw();
      };
      const back = ctx.tool('되돌리기', undo);
      const restart = ctx.tool('이 판 처음부터', () => reset(level));
      const prev = ctx.tool('이전 판', () => reset(level - 1));
      const next = ctx.tool('다음 판', () => reset(level + 1));

      const tools = back.parentElement;
      tools.style.flexWrap = 'wrap';
      for (const button of [back, restart, prev, next]) button.style.paddingInline = '6px';

      // 도트의 양 끝을 실제 캔버스 픽셀에 맞춰 틈이 생기지 않게 한다.
      const scale = el.width / SIZE;
      const snap = (v) => Math.round(v * scale) / scale;
      let tile, left, top;
      function draw() {
        ctx.info(`${level + 1}/${LEVELS.length}판 · ${s.steps}번 이동`);
        back.disabled = !s.steps;
        prev.disabled = level === 0;
        next.disabled = level === limit;
        const map = LEVELS[level];
        tile = SIZE / Math.max(map.length, map[0].length);
        left = (SIZE - tile * map[0].length) / 2;
        top = (SIZE - tile * map.length) / 2;
        g.fillStyle = C.ink;
        g.fillRect(0, 0, SIZE, SIZE);
        map.forEach((row, y) => [...row].forEach((c, x) => {
          const px = (a) => snap(left + (x + a / 16) * tile);
          const py = (b) => snap(top + (y + b / 16) * tile);
          const rect = (color, a, b, w, h) => {
            g.fillStyle = color;
            g.fillRect(px(a), py(b), px(a + w) - px(a), py(b + h) - py(b));
          };
          const goal = indexAt(s.goals, x, y) >= 0;
          paintTile(rect, c === '#', goal, indexAt(s.boxes, x, y) >= 0,
            s.player[0] === x && s.player[1] === y, (x + y) % 2);
        }));
      }

      function step(name) {
        if (ended) return;
        const action = s.move(name);
        if (!action) return;
        draw();
        ctx.sfx(action === 'push' ? 'hit' : 'move');
        if (!s.done()) return;
        ended = true;
        if (level >= cleared) store.set(SAVE, level + 1);
        ctx.later(() => {
          nextLevel = level === LAST ? 0 : level + 1;
          ctx.over({
            win: true,
            title: level === LAST ? '축하해요! 12판을 모두 깼어요!' : `${level + 1}판을 깼어요!`,
            text: `${s.steps}번 움직여 상자를 모두 정리했어요.`,
          });
        }, 450);
      }

      // 공통 틀이 이미 밀기로 처리한 손짓은 다시 클릭으로 세지 않는다.
      let swiped = false;
      el.style.cursor = 'pointer';
      el.addEventListener('pointerdown', () => { swiped = false; });
      el.addEventListener('click', (e) => {
        if (swiped || ended) return;
        const p = at(e);
        const dx = (p.x - left) / tile - s.player[0] - 0.5;
        const dy = (p.y - top) / tile - s.player[1] - 0.5;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.5) return;
        step(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      });
      reset(level);
      ctx.fontReady(draw);
      return {
        key(name, down, code) {
          if (!down || ended) return;
          if (code === 'swipe') swiped = true;
          if (name === 'b') undo();
          else if (DIRS[name]) step(name);
        },
        destroy() {
          tools.style.flexWrap = '';
          // 결과에서 게임 고르기로 나가면 이어하기는 저장한 진도를 따른다.
          if (el.ownerDocument.location.hash !== '#sokoban') nextLevel = null;
        },
      };
    },
  });
})();
