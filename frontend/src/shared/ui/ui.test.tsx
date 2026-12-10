import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Button, CloseIcon, Input } from './index';

describe('shared form controls', () => {
  it('uses a native button and defaults to a non-submitting control', () => {
    const label = 'Confirm';

    const markup = renderToStaticMarkup(<Button>{label}</Button>);

    expect(markup).toContain('<button type="button"');
    expect(markup).not.toContain('disabled');
    expect(markup).toContain(label);
  });

  it('marks a loading button busy and disables it while retaining its label', () => {
    const label = 'Confirm';

    const markup = renderToStaticMarkup(
      <Button type="submit" loading>
        {label}
      </Button>,
    );

    expect(markup).toContain('type="submit"');
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain('disabled=""');
    expect(markup).toContain(label);
  });

  it('keeps the icon decorative and exposes the disabled control label', () => {
    const label = 'Clear search';

    const markup = renderToStaticMarkup(
      <Button aria-label={label} disabled>
        <CloseIcon />
      </Button>,
    );

    expect(markup).toMatch(/<svg[^>]*aria-hidden="true"/u);
    expect(markup).toContain('disabled=""');
    expect(markup).toContain(`aria-label="${label}"`);
  });

  it('associates the visible label and error without dropping an existing description', () => {
    const field = { id: 'query', label: 'Search', error: 'Enter a keyword' };
    const hint = 'query-hint';

    const markup = renderToStaticMarkup(<Input {...field} aria-describedby={hint} />);

    expect(markup).toContain('for="query"');
    expect(markup).toContain('id="query"');
    expect(markup).toContain('aria-describedby="query-hint query-error"');
    expect(markup).toContain('aria-invalid="true"');
    expect(markup).toContain('id="query-error"');
    expect(markup).toContain(field.error);
  });
});
