import { Pressable, type PressableProps } from "@components/pressable";
import { cn, tv, type VariantProps } from "@utils/style";
import {
  GlassView,
  isGlassEffectAPIAvailable,
  type GlassViewProps,
} from "expo-glass-effect";
import Animated, { type AnimatedProps } from "react-native-reanimated";
import { useResolveClassNames } from "uniwind";

const AnimatedGlassView = Animated.createAnimatedComponent(GlassView);

const isGlassAvailable =
  typeof isGlassEffectAPIAvailable === "function" &&
  isGlassEffectAPIAvailable();

type ResolvedStyle = ReturnType<typeof useResolveClassNames>;

function extractSecondColorFromGradient(gradientStr: string): string | undefined {
  const inner = gradientStr
    .replace(/^linear-gradient\s*\(/i, "")
    .replace(/\)$/, "");
  const parts = inner.split(/,\s*(?![^(]*\))/);
  let colorCount = 0;
  for (const part of parts) {
    const trimmed = part.trim();
    if (
      /^(to\s+(top|bottom|left|right)|\d+(deg|rad|turn|grad))/i.test(trimmed)
    ) {
      continue;
    }
    const colorMatch = trimmed.match(
      /^(rgba?\([^)]+\)|hsla?\([^)]+\)|#[0-9a-fA-F]{3,8}|[a-zA-Z]+)/,
    );
    if (colorMatch?.[1]) {
      colorCount += 1;
      if (colorCount === 2) {
        return colorMatch[1];
      }
    }
  }
  return undefined;
}

function getGradientColor(rawStyle: ResolvedStyle): string | undefined {
  const record = rawStyle as Record<string, unknown>;
  const gradient = record.experimental_backgroundImage ?? record.backgroundImage;

  if (typeof gradient === "string") {
    return extractSecondColorFromGradient(gradient);
  }

  if (Array.isArray(gradient) && gradient.length > 0) {
    const first = gradient[0] as { colorStops?: Array<{ color?: unknown }> } | undefined;
    const stopColor = first?.colorStops?.[1]?.color;
    if (typeof stopColor === "string") {
      return stopColor;
    }
  }

  return undefined;
}

function processGlassStyle(rawStyle: ResolvedStyle) {
  const record = rawStyle as Record<string, unknown>;
  const gradientColor = getGradientColor(rawStyle);
  const bgColor = typeof record.backgroundColor === "string" ? record.backgroundColor : undefined;

  const containerStyle = Object.fromEntries(
    Object.entries(rawStyle).filter(
      ([key]) =>
        key !== "backgroundColor" &&
        key !== "backgroundImage" &&
        key !== "experimental_backgroundImage" &&
        !/^border(?:.*(?:Color|Width)|Style)$/.test(key),
    ),
  );

  return {
    containerStyle,
    tintColor: gradientColor ?? bgColor,
  };
}

export const buttonStyles = tv({
  base: "",
  variants: {
    variant: {
      filled: "",
      outline: "bg-transparent border-slate-300 dark:border-slate-700",
      icon: "",
    },
    size: {
      sm: "h-7",
      md: "h-11",
      auto: "h-auto",
    },
    radius: {
      sharp: "rounded-lg",
      soft: "rounded-xl",
      round: "rounded-full",
    },
  },
  compoundVariants: [
    { variant: "outline", size: "sm", class: "border" },
    { variant: "outline", size: "md", class: "border" },
    { variant: "outline", size: "auto", class: "border" },
    { variant: "icon", size: "sm", class: "size-7" },
    { variant: "icon", size: "md", class: "size-10" },
  ],
  defaultVariants: {
    size: "md",
    radius: "soft",
    variant: "filled",
  },
});

export type ButtonVariants = VariantProps<typeof buttonStyles>;

export const buttonContentStyles = tv({
  base: "flex-row items-center justify-center disabled:opacity-50",
  variants: {
    size: {
      sm: "w-full h-full gap-x-1 px-2",
      md: "w-full h-full gap-x-2 px-4",
      auto: "",
    },
    variant: {
      icon: !isGlassAvailable
        ? "rounded-full border border-slate-300 dark:border-slate-700"
        : "",
      filled: "",
      outline: "",
    },
  },
  compoundVariants: [
    { variant: "icon", size: "sm", class: "gap-x-0 px-0" },
    { variant: "icon", size: "md", class: "gap-x-0 px-0" },
    { variant: "icon", size: "auto", class: "p-2" },
  ],
  defaultVariants: {
    size: "md",
  },
});

export type ButtonContentVariants = VariantProps<typeof buttonContentStyles>;

export type ButtonProps = Pick<
  AnimatedProps<GlassViewProps>,
  "entering" | "exiting" | "layout"
> &
  PressableProps &
  ButtonVariants;

export const Button = ({
  entering,
  exiting,
  layout,
  className = "",
  variant,
  size,
  radius,
  ...rest
}: ButtonProps) => {
  const containerClassName = cn(
    buttonStyles({ variant, size, radius }),
    className,
    variant === "icon" && [
      "flex-none rounded-full",
      size === "auto" && "w-auto",
    ],
  );
  const resolvedStyle = useResolveClassNames(containerClassName);
  const { containerStyle, tintColor } = processGlassStyle(resolvedStyle);
  const contentClassName = buttonContentStyles({ size, variant });

  if (!isGlassAvailable) {
    return (
      <Animated.View
        className={containerClassName}
        data-glass={false}
        entering={entering}
        exiting={exiting}
        layout={layout}
      >
        <Pressable {...rest} className={contentClassName} />
      </Animated.View>
    );
  }

  return (
    <AnimatedGlassView
      style={containerStyle}
      glassEffectStyle={variant === "icon" && !tintColor ? "regular" : "clear"}
      tintColor={tintColor}
      isInteractive={!rest.disabled}
      entering={entering}
      exiting={exiting}
      layout={layout}
    >
      <Pressable {...rest} className={contentClassName} />
    </AnimatedGlassView>
  );
};
