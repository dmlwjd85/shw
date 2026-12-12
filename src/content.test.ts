import { describe, expect, it } from 'vitest';
import { comingSoonMessage, renderPlaceholder, siteTitle } from './content.ts';

describe('placeholder', () => {
  it('제목 shw와 준비 중 안내를 보여 준다', () => {
    const html = renderPlaceholder(siteTitle, comingSoonMessage);

    expect(siteTitle).toBe('shw');
    expect(comingSoonMessage).toContain('준비 중');
    expect(html).toContain('<h1>shw</h1>');
    expect(html).toContain('아직 준비 중입니다.');
  });
});
