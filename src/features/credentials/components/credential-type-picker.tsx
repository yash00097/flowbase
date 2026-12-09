"use client";

import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import Image from "next/image";
import { RadioGroup } from "@/components/ui/radio-group";
import type { CredentialType } from "@/generated/prisma";
import { cn } from "@/lib/utils";
import {
  CREDENTIAL_CATEGORIES,
  CREDENTIAL_TYPES,
  type CredentialTypeConfig,
  getCredentialTypesByCategory,
  isCredentialType,
} from "../lib/credential-types";

interface CredentialTypePickerProps {
  value: CredentialType;
  onChange: (type: CredentialType) => void;
  locked?: boolean;
}

const Tile = ({
  config,
  locked,
}: {
  config: CredentialTypeConfig;
  locked?: boolean;
}) => (
  <RadioGroupPrimitive.Item
    value={config.type}
    className={cn(
      "flex min-w-0 items-center gap-2 rounded-md border bg-background px-3 py-2 text-left text-sm text-foreground outline-none",
      "transition-colors motion-reduce:transition-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
      "data-[state=checked]:border-primary data-[state=checked]:bg-primary/5",
      locked ? "cursor-default" : "hover:bg-accent",
    )}
  >
    <Image
      src={config.logo}
      alt=""
      width={20}
      height={20}
      className="shrink-0"
    />
    <span className="truncate">{config.label}</span>
  </RadioGroupPrimitive.Item>
);

const GRID = "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4";

export const CredentialTypePicker = ({
  value,
  onChange,
  locked,
}: CredentialTypePickerProps) => (
  <RadioGroup
    aria-label="Credential type"
    value={value}
    onValueChange={(v) => isCredentialType(v) && onChange(v)}
    disabled={locked}
    className="gap-4"
  >
    {locked ? (
      <div className="space-y-2">
        <div className={GRID}>
          <Tile config={CREDENTIAL_TYPES[value]} locked />
        </div>
        <p className="text-muted-foreground text-xs">
          Type can't be changed after creation.
        </p>
      </div>
    ) : (
      CREDENTIAL_CATEGORIES.map(({ id, label }) => (
        <fieldset key={id} className="min-w-0 space-y-2">
          <legend className="text-muted-foreground text-xs font-medium">
            {label}
          </legend>
          <div className={GRID}>
            {getCredentialTypesByCategory(id).map((config) => (
              <Tile key={config.type} config={config} />
            ))}
          </div>
        </fieldset>
      ))
    )}
  </RadioGroup>
);
