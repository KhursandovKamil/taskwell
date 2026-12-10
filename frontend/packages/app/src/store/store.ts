import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import { authSlice } from '@modules/auth/_slices';
import { tasksDashboardSlice } from '@modules/tasks/board/_slices';
import { notificationsSlice } from '@modules/notifications/_slices';
import { tasksSlice } from '@modules/tasks/_slices';
import { themeSlice } from '@modules/themes/_slices';
import { websocketSlice } from '@modules/websocket/_slices';
import { queueSlice } from '@modules/queue/_slices';
import { rootSaga } from '@sagas/rootSaga';

export const createAppStore = () => {
  const sagaMiddleware = createSagaMiddleware();

  const appStore = configureStore({
    reducer: {
      [authSlice.name]: authSlice.reducer,
      [tasksDashboardSlice.name]: tasksDashboardSlice.reducer,
      [tasksSlice.name]: tasksSlice.reducer,
      [themeSlice.name]: themeSlice.reducer,
      [notificationsSlice.name]: notificationsSlice.reducer,
      [websocketSlice.name]: websocketSlice.reducer,
      [queueSlice.name]: queueSlice.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: false, serializableCheck: false }).concat(
        sagaMiddleware,
      ),
  });

  sagaMiddleware.run(rootSaga);

  return appStore;
};

export const store = createAppStore();

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
