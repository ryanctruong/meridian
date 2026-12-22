import type { ComponentProps } from 'react';

const BlueButton = ({ type = 'button', className = '', ...props }: ComponentProps<'button'>) => (
    <button
        type={type}
        className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-primary p-2 font-casual text-sm text-background transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover disabled:cursor-default disabled:opacity-50 disabled:hover:bg-primary ${className}`}
        {...props}
    />
);

export default BlueButton;
