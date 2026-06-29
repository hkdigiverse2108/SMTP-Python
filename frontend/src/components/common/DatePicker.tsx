import React from 'react';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker as MuiDatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';

interface DatePickerProps {
  value?: string; // YYYY-MM-DD
  onChange?: (value: string) => void;
  placeholder?: string;
}

export function DatePicker({ value = '', onChange, placeholder = 'DD-MM-YYYY' }: DatePickerProps) {
  const selectedDate = value ? dayjs(value) : null;

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <MuiDatePicker
        value={selectedDate}
        onChange={(newValue) => {
          if (onChange) {
            onChange(newValue && newValue.isValid() ? newValue.format('YYYY-MM-DD') : '');
          }
        }}
        format="DD-MM-YYYY"
        views={['year', 'month', 'day']}
        slotProps={{
          textField: {
            size: 'small',
            fullWidth: true,
            sx: {
              '& .MuiOutlinedInput-root': {
                fontFamily: 'inherit',
                fontSize: '0.875rem',
                borderRadius: '0.5rem',
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                transition: 'all 0.15s ease-in-out',
                '& fieldset': {
                  border: 'none',
                },
                '&:hover': {
                  borderColor: '#cbd5e1',
                },
                '&.Mui-focused': {
                  borderColor: '#2563eb', // primary-mid focus color
                  boxShadow: '0 0 0 1px #2563eb',
                },
              },
              '& .MuiInputBase-input': {
                padding: '8px 12px',
                height: 'auto',
                color: '#1e293b',
              },
            },
          },
          popper: {
            sx: {
              zIndex: 99999, // Render on top of modal backdrop
              '& .MuiPaper-root': {
                borderRadius: '0.75rem',
                border: '1px solid #e2e8f0',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
              }
            }
          }
        }}
      />
    </LocalizationProvider>
  );
}
