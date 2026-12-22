import type { HTMLAttributes } from 'react';

type WhiteBoxProps = HTMLAttributes<HTMLElement> & {
    as?: 'div' | 'section' | 'article';
};

const WhiteBox = ({ as: Component = 'div', className = '', ...props }: WhiteBoxProps) => (
    <Component
        className={`min-w-0 rounded-xl border border-border bg-surface p-4 ${className}`}
        {...props}
    />
);

export default WhiteBox;
