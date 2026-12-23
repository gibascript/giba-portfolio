import type { ComponentProps } from 'react';
import { FileIcon } from '@/components/file-icon';
import type { FileIconType } from '@/components/file-icon/file-icons';
import { cn } from '@/utils/cn';

type TabProps = ComponentProps<'div'> & {
  active?: boolean;
};

type TabTriggerProps = ComponentProps<'button'> & {
  icon?: FileIconType;
};

/**
 * Editor tab bar: a 36px row of {@link Tab}s that scrolls sideways when the
 * files do not fit.
 */
export function Tabs({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex h-tab-bar shrink-0 items-stretch overflow-x-auto border-b border-subtle bg-surface',
        className,
      )}
      {...props}
    />
  );
}

/**
 * One editor tab, holding a {@link TabTrigger}. The `active` tab is lighter,
 * with a top line, and merges into the editor below.
 */
export function Tab({ active = false, className, ...props }: TabProps) {
  return (
    <div
      data-active={active || undefined}
      className={cn(
        '-mb-px flex h-full shrink-0 items-center border-y border-r border-y-transparent border-r-subtle bg-surface font-sans text-lg whitespace-nowrap text-muted transition-colors not-data-active:hover:bg-surface-hover data-active:border-t-strong data-active:border-b-surface-active data-active:bg-surface-active data-active:text-body',
        className,
      )}
      {...props}
    />
  );
}

/** Selects the tab: the `icon` of its file type, then the file name. */
export function TabTrigger({
  icon,
  className,
  children,
  ...props
}: TabTriggerProps) {
  return (
    <button
      type="button"
      className={cn('flex h-full items-center gap-1.5 px-3', className)}
      {...props}
    >
      {icon && <FileIcon type={icon} />}
      {children}
    </button>
  );
}
