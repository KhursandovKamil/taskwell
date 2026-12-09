import { themeSlice } from '@modules/themes/_slices';

describe('theme slice', () => {
  it('has dark as the initial theme', () => {
    const state = themeSlice.reducer(undefined, { type: '@@init' });
    expect(state.themeId).toBe('dark');
  });

  it('setTheme updates the theme id', () => {
    const state = themeSlice.reducer(
      undefined,
      themeSlice.actions.setTheme('nord'),
    );
    expect(state.themeId).toBe('nord');
  });

  it('exposes themeId through the slice selector', () => {
    const state = themeSlice.reducer(
      undefined,
      themeSlice.actions.setTheme('nord'),
    );
    expect(themeSlice.selectors.themeId({ [themeSlice.name]: state })).toBe(
      'nord',
    );
  });
});
