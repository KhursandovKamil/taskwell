import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import { authSlice } from '@modules/auth/_slices';
import { tasksDashboardSlice } from '@modules/tasks/board/_slices';
import { notificationsSlice } from '@modules/notifications/_slices';
import { tasksSlice } from '@modules/tasks/_slices';
import { themeSlice } from '@modules/themes/_slices';
import { websocketSlice } from '@modules/websocket/_slices';
import { rootSaga } from '@sagas/rootSaga';

const sagaMiddleware = createSagaMiddleware();

export const store = configureStore({
  reducer: {
    [authSlice.name]: authSlice.reducer,
    [tasksDashboardSlice.name]: tasksDashboardSlice.reducer,
    [tasksSlice.name]: tasksSlice.reducer,
    [themeSlice.name]: themeSlice.reducer,
    [notificationsSlice.name]: notificationsSlice.reducer,
    [websocketSlice.name]: websocketSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ thunk: false, serializableCheck: false }).concat(
      sagaMiddleware,
    ),
});

sagaMiddleware.run(rootSaga);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
