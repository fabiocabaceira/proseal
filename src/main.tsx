import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';
import { PAGE_HEAD, pageFromPath, type PageKey } from './data/pages';
import './styles/index.css';

const root = document.getElementById('root')!;
/* the prerender names the page on <html>: 404.html answers for any unknown address, so there the path says nothing */
const page = (document.documentElement.dataset.page as PageKey | undefined) ?? pageFromPath(location.pathname);
const tree = <App page={page} />;

/* the build prerenders every page, so #root arrives full and is hydrated; under `npm run dev` it is empty and mounted */
if (root.firstElementChild) {
  hydrateRoot(root, tree);
} else {
  document.body.className = PAGE_HEAD[page].bodyClass;
  createRoot(root).render(tree);
}
