import { Button as ButtonPrimitive } from "@base-ui/react/button"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button-variants"

// Base UI expects a native <button> unless told otherwise. Link-buttons
// (`render={<NavLink … />}`) render an <a>, so they opt out automatically —
// otherwise Base UI logs an accessibility error for every one of them.
const rendersNativeButton = (render) => !render || render.type === "button"

function Button({
  className,
  variant = "default",
  size = "default",
  render,
  nativeButton = rendersNativeButton(render),
  ...props
}) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      render={render}
      nativeButton={nativeButton}
      {...props}
    />
  )
}

export { Button }
