import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { useId, type ReactNode } from 'react'
import { buttonVariants } from '#/components/ui/button'
import { cn } from '#/lib/utils'

export function HomeMenu({
  label,
  trigger,
  children,
  iconOnly,
}: {
  label: string
  trigger: ReactNode
  children: ReactNode
  iconOnly?: boolean
}) {
  const id = useId()
  return (
    <>
      <ButtonPrimitive
        type="button"
        popoverTarget={id}
        data-home-menu
        aria-label={label}
        className={
          iconOnly
            ? cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'size-8')
            : 'flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground'
        }
      >
        {trigger}
      </ButtonPrimitive>
      <div
        id={id}
        popover="auto"
        className="fixed inset-auto top-14 right-4 m-0 min-w-32 rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
      >
        {children}
      </div>
    </>
  )
}

export const homeMenuLink =
  'block rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground'
