import * as React from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface CurrencyInputProps extends Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'type'> {
    value: number | string | null | undefined;
    onValueChange: (value: number) => void;
    locale?: string;
    allowDecimal?: boolean;
    prefix?: string;
}

function formatWithSeparators(value: string, locale: string, allowDecimal: boolean): string {
    if (value === '' || value === '-') return value;

    const isNegative = value.startsWith('-');
    const stripped = value.replace(/[^\d.]/g, '');

    if (stripped === '') return isNegative ? '-' : '';

    let integerPart: string;
    let decimalPart: string | undefined;

    if (allowDecimal) {
        const firstDot = stripped.indexOf('.');
        if (firstDot !== -1) {
            integerPart = stripped.slice(0, firstDot);
            decimalPart = stripped.slice(firstDot + 1).replace(/\./g, '');
        } else {
            integerPart = stripped;
        }
    } else {
        integerPart = stripped.replace(/\./g, '');
    }

    // Remove leading zeros but keep at least one digit
    integerPart = integerPart.replace(/^0+(?=\d)/, '');
    if (integerPart === '') integerPart = '0';

    const separator = locale === 'id-ID' ? '.' : ',';
    const decimalSep = locale === 'id-ID' ? ',' : '.';

    const formatted = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, separator);

    let result = isNegative ? `-${formatted}` : formatted;

    if (allowDecimal && decimalPart !== undefined) {
        result += decimalSep + decimalPart;
    }

    return result;
}

function parseToNumber(display: string, locale: string): number {
    if (display === '' || display === '-') return 0;

    let cleaned: string;
    if (locale === 'id-ID') {
        // Indonesian: dot is thousand sep, comma is decimal
        cleaned = display.replace(/\./g, '').replace(',', '.');
    } else {
        // English: comma is thousand sep, dot is decimal
        cleaned = display.replace(/,/g, '');
    }

    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
}

const CurrencyInput = React.forwardRef<HTMLInputElement, CurrencyInputProps>(
    ({ className, value, onValueChange, locale = 'id-ID', allowDecimal = false, prefix, disabled, ...props }, ref) => {
        const inputRef = React.useRef<HTMLInputElement | null>(null);
        const [display, setDisplay] = React.useState('');
        const cursorRef = React.useRef<number | null>(null);

        // Sync display when value changes externally
        React.useEffect(() => {
            const numericValue = value === null || value === undefined || value === '' ? 0 : Number(value);
            const currentParsed = parseToNumber(display, locale);

            // Only update display if the numeric value actually differs
            // This prevents overwriting user input mid-edit
            if (numericValue !== currentParsed) {
                if (numericValue === 0 && (value === null || value === undefined || value === '')) {
                    setDisplay('');
                } else {
                    setDisplay(formatWithSeparators(String(numericValue), locale, allowDecimal));
                }
            }
        }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

        // Restore cursor position after React re-renders the formatted value
        React.useLayoutEffect(() => {
            const input = inputRef.current;
            if (input && cursorRef.current !== null) {
                input.setSelectionRange(cursorRef.current, cursorRef.current);
                cursorRef.current = null;
            }
        }, [display]);

        const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const input = e.target;
            const raw = input.value;
            const cursorPos = input.selectionStart ?? 0;

            const decimalSep = locale === 'id-ID' ? ',' : '.';
            const allowedPattern = allowDecimal
                ? new RegExp(`[^\\d\\-${locale === 'id-ID' ? ',' : '.'}]`, 'g')
                : /[^\d\-]/g;

            // Strip everything except digits, minus, and (if allowed) decimal separator
            let cleaned = raw.replace(allowedPattern, '');

            // Only allow minus at the start
            if (cleaned.indexOf('-') > 0) {
                cleaned = cleaned.replace(/-/g, '');
            }

            // Only allow one decimal separator
            if (allowDecimal) {
                const parts = cleaned.split(decimalSep);
                if (parts.length > 2) {
                    cleaned = parts[0] + decimalSep + parts.slice(1).join('');
                }
            }

            // Normalize to use dot for formatWithSeparators
            const normalized = locale === 'id-ID'
                ? cleaned.replace(',', '.')
                : cleaned;

            const formatted = formatWithSeparators(normalized, locale, allowDecimal);

            // Calculate new cursor position based on separator changes
            const separatorsBeforeCursorOld = (raw.slice(0, cursorPos).match(/[.,]/g) || []).length;
            const charsBefore = cursorPos - separatorsBeforeCursorOld;

            let newCursor = 0;
            let charsCount = 0;
            for (let i = 0; i < formatted.length; i++) {
                if (charsCount === charsBefore) {
                    newCursor = i;
                    break;
                }
                const ch = formatted[i];
                const thousandSep = locale === 'id-ID' ? '.' : ',';
                if (ch !== thousandSep) {
                    charsCount++;
                }
                newCursor = i + 1;
            }

            cursorRef.current = newCursor;
            setDisplay(formatted);
            onValueChange(parseToNumber(formatted, locale));
        };

        const setRef = React.useCallback(
            (node: HTMLInputElement | null) => {
                inputRef.current = node;
                if (typeof ref === 'function') {
                    ref(node);
                } else if (ref) {
                    ref.current = node;
                }
            },
            [ref],
        );

        return (
            <div className="relative">
                {prefix && (
                    <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 select-none text-sm">
                        {prefix}
                    </span>
                )}
                <Input
                    ref={setRef}
                    type="text"
                    inputMode="numeric"
                    className={cn(prefix && 'pl-12', 'text-right', className)}
                    value={display}
                    onChange={handleChange}
                    disabled={disabled}
                    {...props}
                />
            </div>
        );
    },
);

CurrencyInput.displayName = 'CurrencyInput';

export { CurrencyInput };
