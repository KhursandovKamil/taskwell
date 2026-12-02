import { takeEvery } from 'redux-saga/effects';
import { themeSlice } from '@modules/themes/_slices';
import { THEMES } from '@modules/themes/_consts';
import { findTheme } from '@modules/themes/_consts';

export function* handleSetTheme(
  action: ReturnType<typeof themeSlice.actions.setTheme>,
): Generator<any, void, any> {
  const theme = findTheme(action.payload);
  if (!theme) return;

  const root = document.documentElement;
  for (const t of THEMES) {
    root.classList.remove(t.className);
  }
  root.classList.add(theme.className);
  root.setAttribute('data-theme', theme.id);

  try {
    localStorage.setItem('taskwell-theme', theme.id);
  } catch {
    // localStorage may be unavailable or blocked (e.g. private browsing).
  }
}

export function* watchSetTheme(): Generator<any, void, any> {
  yield takeEvery(themeSlice.actions.setTheme.type, handleSetTheme);
}
