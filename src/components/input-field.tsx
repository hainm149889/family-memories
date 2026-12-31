import { AnimatedPressable, Pressable } from "@components/pressable";
import { cn, tv } from "@utils/style";
import {
  forwardRef,
  memo,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import {
  Text,
  TextInput as RNTextInput,
  View,
  type GestureResponderEvent,
  type TextInputProps as RNTextInputProps,
  type TextProps,
  type ViewProps,
} from "react-native";
import Animated, {
  FadeInRight,
  FadeInUp,
  FadeOutRight,
  FadeOutUp,
  type AnimatedProps,
} from "react-native-reanimated";

export const inputFieldStyles = tv({
  base: "flex-row gap-x-2 rounded-xl border bg-white px-3 dark:bg-slate-900",
  variants: {
    state: {
      blurred: "border-slate-300 dark:border-slate-700",
      focused: "border-blue-500 dark:border-blue-400",
      invalid: "border-rose-500 dark:border-rose-400",
    },
    multiline: {
      true: "min-h-11 py-2.5 items-start",
      false: "h-11 items-center",
    },
  },
  defaultVariants: {
    state: "blurred",
    multiline: false,
  },
});

type InputFieldState = "blurred" | "focused" | "invalid";

export type InputFieldProps = Omit<
  RNTextInputProps,
  "className" | "value" | "onBlur" | "onFocus"
> &
  Pick<AnimatedProps<ViewProps>, "entering" | "exiting" | "layout"> & {
    className?: ViewProps["className"];
    inputContainerClassName?: ViewProps["className"];
    inputClassName?: RNTextInputProps["className"];
    label?: ReactNode;
    labelClassName?: TextProps["className"];
    required?: boolean;
    helperText?: ReactNode;
    helperClassName?: TextProps["className"];
    left?: ReactNode;
    right?: ReactNode;
    showClearButton?: boolean;
    onClear?: () => void;
    invalid?: boolean;
    value?: string | null;
    onFocus?: RNTextInputProps["onFocus"];
    onBlur?: RNTextInputProps["onBlur"];
    onPress?: (event: GestureResponderEvent) => unknown;
  };

const isTextContent = (content: ReactNode): content is string | number =>
  typeof content === "string" || typeof content === "number";

const CLEAR_HIT_SLOP = { top: 10, right: 10, bottom: 10, left: 10 };

const InputFieldBase = forwardRef<ComponentRef<typeof RNTextInput>, InputFieldProps>(
  (
    {
      inputContainerClassName,
      label,
      helperText,
      left,
      right,
      onClear,
      onPress,
      value,
      onChangeText,
      onFocus,
      onBlur,
      entering,
      exiting,
      layout,
      placeholder,
      placeholderTextColor = "#94a3b8",
      className = "",
      inputClassName = "",
      labelClassName = "",
      helperClassName = "",
      required = false,
      showClearButton = false,
      invalid = false,
      textAlignVertical = "center",
      ...rest
    },
    ref,
  ) => {
    const inputRef = useRef<ComponentRef<typeof RNTextInput>>(null);
    const [isFocused, setIsFocused] = useState(false);
    const [isPressed, setIsPressed] = useState(false);

    useImperativeHandle(ref, () => inputRef.current as ComponentRef<typeof RNTextInput>);

    const isInput = !onPress;
    const isHighlight = isFocused || isPressed;
    const hasValue = typeof value === "string" && value.length > 0;
    const canClear = showClearButton && isInput && hasValue && rest.editable !== false;

    const state: InputFieldState = invalid
      ? "invalid"
      : isHighlight
        ? "focused"
        : "blurred";

    const handleContainerPress = useCallback(
      (event: GestureResponderEvent) => {
        if (onPress) {
          onPress(event);
          return;
        }
        inputRef.current?.focus();
      },
      [onPress],
    );

    const handleFocus = useCallback<NonNullable<RNTextInputProps["onFocus"]>>(
      (event) => {
        setIsFocused(true);
        onFocus?.(event);
      },
      [onFocus],
    );

    const handleBlur = useCallback<NonNullable<RNTextInputProps["onBlur"]>>(
      (event) => {
        setIsFocused(false);
        onBlur?.(event);
      },
      [onBlur],
    );

    const handleClear = useCallback(
      (event: GestureResponderEvent) => {
        event.stopPropagation();
        if (onClear) {
          onClear();
        } else {
          onChangeText?.("");
        }
      },
      [onClear, onChangeText],
    );

    return (
      <Animated.View
        className={cn("self-stretch gap-y-1.5", className)}
        entering={entering}
        exiting={exiting}
        layout={layout}
      >
        {label ? (
          <View className="flex-row items-center gap-x-1">
            {isTextContent(label) ? (
              <Text
                className={cn(
                  "text-xs font-medium text-slate-900 dark:text-slate-100",
                  labelClassName,
                )}
              >
                {label}
              </Text>
            ) : (
              label
            )}
            {required ? <Text className="text-xs font-medium text-rose-500">*</Text> : null}
          </View>
        ) : null}

        <Pressable
          onPress={handleContainerPress}
          onPressIn={() => {
            if (!isInput) {
              setIsPressed(true);
            }
          }}
          onPressOut={() => {
            if (!isInput) {
              setIsPressed(false);
            }
          }}
          disabled={rest.editable === false}
          className={inputFieldStyles({
            state,
            multiline: Boolean(rest.multiline),
            className: inputContainerClassName,
          })}
        >
          {left}
          {isInput ? (
            <RNTextInput
              ref={inputRef}
              {...rest}
              placeholder={placeholder}
              placeholderTextColor={placeholderTextColor}
              className={cn(
                "flex-1 px-0 py-0 text-sm text-slate-900 dark:text-slate-50",
                inputClassName,
              )}
              value={value ?? ""}
              textAlignVertical={textAlignVertical}
              onChangeText={onChangeText}
              onFocus={handleFocus}
              onBlur={handleBlur}
            />
          ) : (
            <Text
              numberOfLines={rest.multiline ? undefined : 1}
              className={cn(
                "flex-1 text-sm",
                hasValue
                  ? "text-slate-900 dark:text-slate-50"
                  : "text-slate-400 dark:text-slate-500",
                inputClassName,
              )}
            >
              {hasValue ? value : placeholder ?? ""}
            </Text>
          )}
          {canClear ? (
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel="Xóa nội dung"
              entering={FadeInRight.duration(100)}
              exiting={FadeOutRight.duration(100)}
              hitSlop={CLEAR_HIT_SLOP}
              onPress={handleClear}
              className="h-5 w-5 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700"
            >
              <Text className="text-[10px] font-bold text-slate-600 dark:text-slate-200">
                ✕
              </Text>
            </AnimatedPressable>
          ) : null}
          {right}
        </Pressable>

        {helperText ? (
          isTextContent(helperText) ? (
            <Animated.Text
              entering={FadeInUp.duration(200)}
              exiting={FadeOutUp.duration(200)}
              className={cn(
                "text-xs",
                invalid
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-slate-500 dark:text-slate-400",
                helperClassName,
              )}
            >
              {helperText}
            </Animated.Text>
          ) : (
            helperText
          )
        ) : null}
      </Animated.View>
    );
  },
);

InputFieldBase.displayName = "InputField";

export const InputField = memo(InputFieldBase);
