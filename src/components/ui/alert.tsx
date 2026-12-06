import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative w-full rounded-lg border p-4 text-sm flex items-start gap-3",
  {
    variants: {
      variant: {
        default: "bg-card text-foreground border-border",
        info: "bg-muted text-foreground border-border",
        success: "bg-success/10 text-foreground border-success",
        warning: "bg-warning/10 text-foreground border-warning",
        destructive: "bg-destructive/10 text-foreground border-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

function Alert({ className, variant, role = "status", ...props }: AlertProps) {
  return (
    <div
      role={role}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Alert };
