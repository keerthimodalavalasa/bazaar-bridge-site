import type {ReactNode} from 'react';

/** A plain phone frame. It is a picture for screen readers, so it needs a label. */
export function Phone({label, children}: {label: string; children: ReactNode}) {
  return (
    <div className="bb-phone" role="img" aria-label={label}>
      {children}
    </div>
  );
}
