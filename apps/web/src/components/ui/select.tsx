'use client';

import * as SelectPrimitive from '@radix-ui/react-select';

import { cn } from '../../lib/utils';

interface Option {
  label: string;
  value: string;
}

export const Select = ({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  container,
  className
}: {
  id?: string;
  ariaLabel: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  container?: HTMLElement | null;
  className?: string;
}) => (
  <SelectPrimitive.Root value={value} onValueChange={onChange}>
    <SelectPrimitive.Trigger
      aria-label={ariaLabel}
      className={cn('app-select-trigger', className)}
      id={id}
    >
      <SelectPrimitive.Value />
      <SelectPrimitive.Icon aria-hidden='true' className='app-select-chevron'>
        <svg
          fill='none'
          height='16'
          stroke='currentColor'
          strokeLinecap='round'
          strokeLinejoin='round'
          strokeWidth='1.8'
          viewBox='0 0 24 24'
          width='16'
        >
          <path d='m6 9 6 6 6-6' />
        </svg>
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
    <SelectPrimitive.Portal container={container}>
      <SelectPrimitive.Content className='app-select-content' position='popper' sideOffset={4}>
        <SelectPrimitive.Viewport className='app-select-viewport'>
          {options.map((option) => (
            <SelectPrimitive.Item
              key={option.value}
              className='app-select-item'
              value={option.value}
            >
              <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
              <SelectPrimitive.ItemIndicator aria-hidden='true'>✓</SelectPrimitive.ItemIndicator>
            </SelectPrimitive.Item>
          ))}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  </SelectPrimitive.Root>
);
