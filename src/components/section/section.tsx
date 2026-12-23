import {
  use,
  useId,
  type ComponentProps,
  type ComponentPropsWithoutRef,
} from 'react';
import { cn } from '@/utils/cn';
import { useReveal } from './hooks/use-reveal';
import { SectionTitleIdContext } from './section-context';

/**
 * One workbench file of the portfolio (about, experience…), revealed the first
 * time it is seen and named by its {@link SectionTitle}.
 */
export function Section({
  className,
  ...props
}: ComponentPropsWithoutRef<'section'>) {
  const titleId = useId();
  const [observe, revealed] = useReveal();

  return (
    <SectionTitleIdContext value={titleId}>
      <section
        ref={observe}
        aria-labelledby={titleId}
        data-revealed={revealed || undefined}
        className={cn('section-reveal', className)}
        {...props}
      />
    </SectionTitleIdContext>
  );
}

/**
 * Display headline of a {@link Section}, an `h2` in Iosevka SemiBold. Sized
 * and spaced for most sections; override `className` for the others.
 */
export function SectionTitle({ className, ...props }: ComponentProps<'h2'>) {
  const titleId = use(SectionTitleIdContext);

  return (
    <h2
      id={titleId}
      className={cn(
        'mt-10 mb-12 font-display text-display-lg font-semibold text-strong',
        className,
      )}
      {...props}
    />
  );
}
