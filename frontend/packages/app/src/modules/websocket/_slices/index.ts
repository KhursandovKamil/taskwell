import websocketReducer, { wsError } from './websocketSlice';
export type { WebsocketState } from './websocketSlice';
export { wsError };

export const websocketSlices = {
  '@websocket/websocket': websocketReducer,
};
