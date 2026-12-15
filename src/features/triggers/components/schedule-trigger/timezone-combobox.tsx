"use client";

import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { timezoneAliases, timezoneMatchScore } from "./utils";

interface Props
  extends Omit<ComponentProps<typeof Button>, "value" | "onChange"> {
  value: string;
  options: string[];
  onValueChange: (zone: string) => void;
}

// Rest props (id, aria-describedby, aria-invalid from FormControl) land on the
// trigger so the form label points at it.
export function TimezoneCombobox({
  value,
  options,
  onValueChange,
  className,
  ...props
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    // modal: Radix traps focus and lets the list scroll inside the parent Dialog.
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          {...props}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between font-normal", className)}
        >
          <span className="truncate">{value}</span>
          <ChevronsUpDownIcon className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) p-0"
      >
        <Command filter={timezoneMatchScore}>
          <CommandInput placeholder="Search, e.g. kolkata or new york" />
          <CommandList>
            <CommandEmpty>No timezone found.</CommandEmpty>
            <CommandGroup>
              {options.map((zone) => (
                <CommandItem
                  key={zone}
                  value={zone}
                  keywords={timezoneAliases(zone)}
                  onSelect={() => {
                    onValueChange(zone);
                    setOpen(false);
                  }}
                >
                  <CheckIcon
                    className={zone === value ? "opacity-100" : "opacity-0"}
                  />
                  {zone}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
