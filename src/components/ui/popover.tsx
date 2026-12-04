"use client";

import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * shadcn/ui Popover (new-york), with a Motion enter/exit: a crisp scale + fade that grows
 * from the anchor edge. Only `transform` and `opacity` animate, in 150ms.
 *
 * The open state is shared through context so `PopoverContent` can sit inside
 * `AnimatePresence` and play its exit before Radix unmounts it. Works controlled
 * (`open` / `onOpenChange`) or uncontrolled (`defaultOpen`), like the stock component.
 */
const PopoverOpenContext = React.createContext(false);

function Popover({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isControlled = openProp !== undefined;
  const open = isControlled ? openProp : uncontrolledOpen;

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange],
  );

  return (
    <PopoverOpenContext.Provider value={open}>
      <PopoverPrimitive.Root
        data-slot="popover"
        onOpenChange={handleOpenChange}
        open={open}
        {...props}
      />
    </PopoverOpenContext.Provider>
  );
}

function PopoverTrigger(
  props: React.ComponentProps<typeof PopoverPrimitive.Trigger>,
) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

function PopoverAnchor(
  props: React.ComponentProps<typeof PopoverPrimitive.Anchor>,
) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />;
}

function PopoverContent({
  className,
  align = "center",
  sideOffset = 8,
  portalled = true,
  children,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content> & {
  /**
   * Render in a portal on `document.body` (the shadcn default). Pass `false` to keep the
   * panel in place in the DOM, e.g. inside a form that should contain its own panels.
   */
  portalled?: boolean;
}) {
  const open = React.useContext(PopoverOpenContext);

  const content = (
    <PopoverPrimitive.Content
      align={align}
      asChild
      data-slot="popover-content"
      forceMount
      sideOffset={sideOffset}
      {...props}
    >
      <motion.div
        animate={{ opacity: 1, scale: 1 }}
        className={cn(
          "z-50 rounded-2xl border border-line bg-white text-ink shadow-[0_10px_34px_rgb(20_30_24/16%)] outline-hidden",
          className,
        )}
        exit={{ opacity: 0, scale: 0.97 }}
        initial={{ opacity: 0, scale: 0.97 }}
        style={{
          transformOrigin: "var(--radix-popover-content-transform-origin)",
        }}
        transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </motion.div>
    </PopoverPrimitive.Content>
  );

  return (
    <AnimatePresence>
      {open &&
        (portalled ? (
          <PopoverPrimitive.Portal forceMount key="popover-portal">
            {content}
          </PopoverPrimitive.Portal>
        ) : (
          <React.Fragment key="popover-inline">{content}</React.Fragment>
        ))}
    </AnimatePresence>
  );
}

export { Popover, PopoverAnchor, PopoverContent, PopoverTrigger };
