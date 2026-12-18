import { hydrateRoot } from 'react-dom/client';
import App, { routeOf } from './App';
import { startLenis } from './scroll';
import './styles.css';

history.scrollRestoration = 'manual';
hydrateRoot(document.getElementById('root')!, <App route={routeOf(location.pathname)} />);
startLenis();
