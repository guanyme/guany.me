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
      <button
        type="button"
        popoverTarget={id}
        aria-label={label}
        className={
          iconOnly
            ? cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'size-8')
            : 'flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground'
        }
      >
        {trigger}
      </button>
      <div
        id={id}
        popover="auto"
        className="fixed top-14 right-4 left-auto m-0 min-w-32 rounded-md border bg-popover p-1 text-popover-foreground shadow-md supports-[right:anchor(right)]:right-[anchor(right)] supports-[top:anchor(bottom)]:top-[anchor(bottom)]"
      >
        {children}
      </div>
    </>
  )
}

export const homeMenuLink =
  'block rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground'
