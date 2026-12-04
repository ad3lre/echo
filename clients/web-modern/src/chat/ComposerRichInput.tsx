import {
  useLayoutEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type Ref,
  type TextareaHTMLAttributes,
} from 'react';
import {
  analyzeComposerText,
  findComposerChipAt,
  type ComposerHighlightContext,
} from './composerHighlight';

type ComposerRichInputProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'value' | 'onChange' | 'children'
> & {
  value: string;
  onValueChange: (value: string, caret: number) => void;
  highlightContext: ComposerHighlightContext;
  textareaRef?: Ref<HTMLTextAreaElement>;
};

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (!ref) return;
  if (typeof ref === 'function') {
    ref(value);
    return;
  }
  (ref as { current: T | null }).current = value;
}

export function ComposerRichInput({
  value,
  onValueChange,
  highlightContext,
  textareaRef,
  className,
  style,
  onScroll,
  onKeyDown,
  ...rest
}: ComposerRichInputProps) {
  const fieldRef = useRef<HTMLTextAreaElement | null>(null);
  const mirrorRef = useRef<HTMLDivElement | null>(null);

  const analysis = useMemo(
    () => analyzeComposerText(value, highlightContext),
    [value, highlightContext],
  );

  useLayoutEffect(() => {
    const field = fieldRef.current;
    const mirror = mirrorRef.current;
    if (!field || !mirror) return;
    mirror.scrollTop = field.scrollTop;
    mirror.scrollLeft = field.scrollLeft;
  }, [value, analysis.html]);

  const setFieldRef = (node: HTMLTextAreaElement | null) => {
    fieldRef.current = node;
    assignRef(textareaRef, node);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.nativeEvent.isComposing) return;

    const field = event.currentTarget;
    const start = field.selectionStart ?? 0;
    const end = field.selectionEnd ?? 0;
    if (start !== end) return;

    if (event.key === 'Backspace') {
      const chip = findComposerChipAt(
        value,
        start,
        highlightContext,
        'backspace',
      );
      if (!chip) return;
      event.preventDefault();
      const next = `${value.slice(0, chip.start)}${value.slice(chip.end)}`;
      onValueChange(next, chip.start);
      queueMicrotask(() => {
        fieldRef.current?.setSelectionRange(chip.start, chip.start);
      });
      return;
    }

    if (event.key === 'Delete') {
      const chip = findComposerChipAt(value, start, highlightContext, 'delete');
      if (!chip) return;
      event.preventDefault();
      const next = `${value.slice(0, chip.start)}${value.slice(chip.end)}`;
      onValueChange(next, chip.start);
      queueMicrotask(() => {
        fieldRef.current?.setSelectionRange(chip.start, chip.start);
      });
    }
  };

  return (
    <div className="ch-composer-rich">
      <div
        ref={mirrorRef}
        className="ch-composer-highlight"
        aria-hidden="true"
        dangerouslySetInnerHTML={{
          __html: analysis.html || '',
        }}
      />
      <textarea
        {...rest}
        ref={setFieldRef}
        className={['ch-composer-input', className].filter(Boolean).join(' ')}
        style={style as CSSProperties | undefined}
        value={value}
        onChange={(event) =>
          onValueChange(
            event.target.value,
            event.target.selectionStart ?? event.target.value.length,
          )
        }
        onScroll={(event) => {
          const mirror = mirrorRef.current;
          if (mirror) {
            mirror.scrollTop = event.currentTarget.scrollTop;
            mirror.scrollLeft = event.currentTarget.scrollLeft;
          }
          onScroll?.(event);
        }}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}
