import { twMerge } from "tailwind-merge";
import { tv, type VariantProps } from "tailwind-variants";

type ClassValue = string | false | null | undefined | ClassValue[];

function flattenClasses(inputs: ClassValue[]): string[] {
  const result: string[] = [];
  for (const input of inputs) {
    if (!input) {
      continue;
    }
    if (Array.isArray(input)) {
      result.push(...flattenClasses(input));
    } else {
      result.push(input);
    }
  }
  return result;
}

export function cn(...inputs: ClassValue[]): string {
  return twMerge(flattenClasses(inputs).join(" "));
}

export { tv, type VariantProps };
