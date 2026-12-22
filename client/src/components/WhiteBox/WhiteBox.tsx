import { createElement, type ComponentPropsWithRef } from 'react';

type WhiteBoxElement = 'div' | 'section' | 'article' | 'button' | 'dialog';
type WhiteBoxProps<T extends WhiteBoxElement> = ComponentPropsWithRef<T> & {
    as?: T;
    padding?: 'none' | 'compact' | 'snug' | 'default';
};

const paddingClasses = {
    none: 'p-0',
    compact: 'p-1.5',
    snug: 'p-3',
    default: 'p-4',
};

const WhiteBox = <T extends WhiteBoxElement = 'div'>({
    as,
    padding = 'default',
    className = '',
    ...props
}: WhiteBoxProps<T>) => createElement(as ?? 'div', {
    ...props,
    className: `min-w-0 rounded-xl border border-border bg-surface ${paddingClasses[padding]} ${className}`,
});

export default WhiteBox;
