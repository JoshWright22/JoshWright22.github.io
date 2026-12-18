import { renderToString } from 'react-dom/server';
import App, { routeOf } from './App';

export const render = (pathname: string) => renderToString(<App route={routeOf(pathname)} />);
