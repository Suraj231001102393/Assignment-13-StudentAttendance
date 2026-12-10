let logs = [];
const listeners = new Set();

export const getLogs = () => logs;
export const subscribeLogs = (cb) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export const loggerMiddleware = () => (next) => (action) => {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: action.type,
    time: new Date().toLocaleTimeString(),
  };
  logs = [entry, ...logs].slice(0, 25);
  listeners.forEach((cb) => cb(logs));
  return next(action);
};

export const persistenceMiddleware = (store) => (next) => (action) => {
  const result = next(action);
  const state = store.getState();
  try {
    localStorage.setItem('attendpulse_students', JSON.stringify(state.students.list));
    localStorage.setItem('attendpulse_records', JSON.stringify(state.attendance.records));
  } catch {
    // Ignore storage errors
  }
  return result;
};
