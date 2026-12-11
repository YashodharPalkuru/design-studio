import type * as React from 'react';
import type { IconSource } from './monodot.js';
export type Command = { id?: string; label: string; group?: string; keywords?: string[]; /** e.g. 'mod+s' */ shortcut?: string; icon?: IconSource; disabled?: boolean; onSelect?: () => void };
/** Opens with Cmd+K / Ctrl+K (hotkey; false to turn off). Controlled with open + onOpenChange, or on its own. */
export declare function CommandPalette(p: { commands: Command[]; open?: boolean; onOpenChange?: (open: boolean) => void; hotkey?: string | false; placeholder?: string; emptyText?: string; label?: string; className?: string }): React.ReactElement;
export declare function CommandButton(p: { onClick?: () => void; label?: string; shortcut?: string; className?: string }): React.ReactElement;
export declare function formatShortcut(combo: string, mac?: boolean): string;
export declare function matchShortcut(e: KeyboardEvent | React.KeyboardEvent, combo: string, mac?: boolean): boolean;
export declare function scoreCommand(c: Command, query: string): number;
export declare function isMac(): boolean;
