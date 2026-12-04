import { findObject, items } from '../content';
import { afterNarration, narrate } from './narration';
import { useGame, type GameState } from './store';
import type { Action, Condition, ObjectDef } from './types';

type ConditionState = Pick<GameState, 'flags' | 'inventory'>;

function holds(c: Condition, s: ConditionState): boolean {
  switch (c.type) {
    case 'flag':
      return !!s.flags[c.flag] === (c.equals ?? true);
    case 'hasItem':
      return s.inventory.includes(c.item);
    case 'not':
      return !holds(c.condition, s);
  }
}

/** True when every condition holds (or there are none). */
export function check(conditions: Condition[] | undefined, s: ConditionState = useGame.getState()): boolean {
  return !conditions || conditions.every((c) => holds(c, s));
}

export function runActions(actions: Action[]) {
  for (const action of actions) {
    const s = useGame.getState();
    switch (action.type) {
      case 'narrate':
        narrate(action.line, action.at);
        break;
      case 'interrogate':
        s.openInterrogation(action.desk);
        break;
      case 'setFlag':
        useGame.setState({ flags: { ...s.flags, [action.flag]: action.value ?? true } });
        break;
      case 'toggleFlag':
        useGame.setState({ flags: { ...s.flags, [action.flag]: !s.flags[action.flag] } });
        break;
      case 'giveItem':
        if (!s.inventory.includes(action.item)) {
          const name = items[action.item]?.name ?? action.item;
          useGame.setState({ inventory: [...s.inventory, action.item], toast: `${name} — ajouté à l'inventaire` });
        }
        break;
      case 'removeItem':
        useGame.setState({ inventory: s.inventory.filter((i) => i !== action.item) });
        break;
      case 'showPanel':
        s.openPanel(action.panel);
        break;
      case 'end':
        afterNarration(() => useGame.getState().end());
        break;
      case 'goToRoom':
        s.goToRoom(action.room, action.entry);
        break;
      case 'if':
        runActions(check(action.when) ? action.then : (action.else ?? []));
        break;
    }
  }
}

/** The interact label to show for an object in the current state. */
export function interactLabel(obj: ObjectDef, s: ConditionState = useGame.getState()): string | null {
  if (!obj.interact) return null;
  return obj.interact.labelWhen?.find((l) => check(l.when, s))?.label ?? obj.interact.label;
}

export function interactWith(objectId: string) {
  const s = useGame.getState();
  const obj = findObject(s.roomId, objectId);
  if (obj?.interact) runActions(obj.interact.actions);
}

export function inspect(objectId: string) {
  const s = useGame.getState();
  const obj = findObject(s.roomId, objectId);
  if (!obj?.inspect) return;
  s.openInspect(objectId);
  if (obj.inspect.onInspect) runActions(obj.inspect.onInspect);
}
