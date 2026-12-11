import type * as React from 'react';
import type { Dom } from './monodot.js';
import type { IconSource } from './monodot.js';
export type TreeNode = { id: string | number; label: React.ReactNode; children?: TreeNode[]; /** null hides the icon. Default folder/file. */ icon?: IconSource | null; meta?: React.ReactNode; disabled?: boolean };
type Id = string | number;
export declare function TreeView(p: Dom<{ items: TreeNode[]; label: string; expanded?: Id[]; defaultExpanded?: Id[]; onExpandedChange?: (ids: Id[]) => void;
  selected?: Id[]; defaultSelected?: Id[]; onSelectedChange?: (ids: Id[]) => void; selectionMode?: 'single' | 'multiple' | 'none'; /** Enter or click. */ onAction?: (n: TreeNode) => void; className?: string }, HTMLUListElement>): React.ReactElement;
export declare function visibleNodes(items: TreeNode[], expanded: Set<Id>): { n: TreeNode; depth: number; parent: Id | null; pos: number; size: number }[];
