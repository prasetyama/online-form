import DatePicker from 'react-datepicker';
import { Calendar } from 'lucide-react';
import 'react-datepicker/dist/react-datepicker.css';

interface DateTimePickerProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    showTimeSelect?: boolean;
    className?: string;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

const parseDateValue = (val?: string): Date | null => {
    if (!val) return null;
    const trimmed = val.trim();

    // Match YYYY-MM-DD or YYYY-MM-DDTHH:mm or YYYY-MM-DD HH:mm
    let m = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
    if (m) {
        const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] || 0), Number(m[5] || 0));
        return Number.isNaN(d.getTime()) ? null : d;
    }

    // Match DD-MM-YYYY or DD-MM-YYYY HH:mm
    m = trimmed.match(/^(\d{2})-(\d{2})-(\d{4})(?:[T ](\d{2}):(\d{2}))?/);
    if (m) {
        const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4] || 0), Number(m[5] || 0));
        return Number.isNaN(d.getTime()) ? null : d;
    }

    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatToIsoLocal = (date: Date | null, includeTime: boolean): string => {
    if (!date) return '';
    const datePart = `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
    if (!includeTime) return datePart;
    return `${datePart}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
};

export const DateTimePicker = ({
    value,
    onChange,
    placeholder = 'dd-mm-yyyy HH:mm',
    showTimeSelect = true,
    className = '',
}: DateTimePickerProps) => {
    const selectedDate = parseDateValue(value);

    return (
        <div className="relative w-full">
            <DatePicker
                selected={selectedDate}
                onChange={(date: Date | null) => onChange(formatToIsoLocal(date, showTimeSelect))}
                showTimeSelect={showTimeSelect}
                timeFormat="HH:mm"
                timeIntervals={15}
                timeCaption="Jam"
                dateFormat={showTimeSelect ? 'dd-MM-yyyy HH:mm' : 'dd-MM-yyyy'}
                placeholderText={placeholder}
                wrapperClassName="w-full"
                className={`w-full px-3.5 py-2.5 pr-9 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 shadow-sm ${className}`}
                autoComplete="off"
            />
            <Calendar
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
        </div>
    );
};

