import { GAME_STATES } from './constants.js';

export class GameState {
  constructor() {
    this.current = GAME_STATES.LOADING;
    this.previous = null;
    this._listeners = new Map();
  }

  get state() {
    return this.current;
  }

  is(state) {
    return this.current === state;
  }

  setState(nextState) {
    if (this.current === nextState) return;
    this.previous = this.current;
    this.current = nextState;

    const handlers = this._listeners.get('*');
    if (handlers) {
      handlers.forEach((fn) => fn(this.current, this.previous));
    }
    const specific = this._listeners.get(nextState);
    if (specific) {
      specific.forEach((fn) => fn(this.current, this.previous));
    }
  }

  onChange(stateOrWildcard, callback) {
    if (!this._listeners.has(stateOrWildcard)) {
      this._listeners.set(stateOrWildcard, new Set());
    }
    this._listeners.get(stateOrWildcard).add(callback);
    return () => {
      this._listeners.get(stateOrWildcard)?.delete(callback);
    };
  }
}
