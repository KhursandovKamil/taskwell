import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import { dashboardSlices } from '@modules/tasks/board/_slices';
import { notificationsSlices } from '@modules/notifications/_slices';
import { tasksSlices } from '@modules/tasks/_slices';
import { themesSlices } from '@modules/themes/_slices';
import { websocketSlices } from '@modules/websocket/_slices';
import { rootSaga } from '@sagas/rootSaga';

const sagaMiddleware = createSagaMiddleware();

export const store = configureStore({
  reducer: {
    ...dashboardSlices,
    ...tasksSlices,
    ...themesSlices,
    ...notificationsSlices,
    ...websocketSlices,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ thunk: false, serializableCheck: false }).concat(sagaMiddleware),
});

sagaMiddleware.run(rootSaga);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
