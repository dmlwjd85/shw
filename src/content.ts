export const siteTitle = 'shw';

export const comingSoonMessage =
  '아직 준비 중입니다. 무엇을 만들지는 정해지지 않았고, 이 화면은 그 자리를 잠시 대신합니다.';

export function renderPlaceholder(title: string, message: string): string {
  return `<main class="placeholder"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p></main>`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
