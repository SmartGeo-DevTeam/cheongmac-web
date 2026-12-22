import type { ComponentProps } from 'react';

/** Shared admin create/edit form layout. Keep individual fields grouped. */
export default function AdminEditForm(props: Omit<ComponentProps<'form'>, 'className'>) {
  return <form {...props} className="grid gap-6" />;
}
