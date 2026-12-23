import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mockIntersectionObserver } from '@/test/intersection-observer';
import { Section, SectionTitle } from './section';

describe('components/Section', () => {
  it('is a region named after its title', () => {
    render(
      <>
        <Section>
          <SectionTitle>Projetos</SectionTitle>
        </Section>
        <Section>
          <SectionTitle>Contato</SectionTitle>
        </Section>
      </>,
    );

    expect(
      screen.getByRole('region', { name: 'Projetos' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Contato' })).toBeInTheDocument();
  });

  it('is revealed when first seen, and stays so out of view', () => {
    const { setOnScreen } = mockIntersectionObserver();
    render(
      <Section>
        <SectionTitle>Projetos</SectionTitle>
      </Section>,
    );
    const section = screen.getByRole('region', { name: 'Projetos' });

    act(() => setOnScreen(section, false));
    expect(section).not.toHaveAttribute('data-revealed');

    act(() => setOnScreen(section, true));
    act(() => setOnScreen(section, false));
    expect(section).toHaveAttribute('data-revealed');
  });
});
