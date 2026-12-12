import './style.css';
import { comingSoonMessage, renderPlaceholder, siteTitle } from './content.ts';

const app = document.querySelector<HTMLElement>('#app');
if (!app) {
  throw new Error('앱 루트를 찾을 수 없습니다.');
}

document.title = siteTitle;
app.innerHTML = renderPlaceholder(siteTitle, comingSoonMessage);
