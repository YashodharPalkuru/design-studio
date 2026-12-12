import type * as React from 'react';
export type IconName = 'house' | 'search' | 'bell' | 'sliders-horizontal' | 'user' | 'users' | 'wifi' | 'moon' | 'sun' | 'battery-medium' | 'plus' | 'minus' | 'check' | 'x' | 'chevron-right' | 'chevron-left' | 'chevron-down' | 'chevron-up' | 'arrow-left' | 'arrow-right' | 'menu' | 'ellipsis' | 'ellipsis-vertical' | 'calendar' | 'clock' | 'info' | 'triangle-alert' | 'circle-check' | 'trash-2' | 'pencil' | 'copy' | 'share-2' | 'download' | 'upload' | 'external-link' | 'link' | 'log-out' | 'log-in' | 'settings' | 'lock' | 'eye' | 'eye-off' | 'mail' | 'phone' | 'map-pin' | 'heart' | 'star' | 'bookmark' | 'camera' | 'image' | 'mic' | 'play' | 'pause' | 'message-circle' | 'send' | 'filter' | 'refresh-cw' | 'house-plus' | 'file' | 'folder' | 'credit-card' | 'indian-rupee' | 'globe' | 'zap' | 'brand-linkedin' | 'brand-github' | 'brand-x' | 'linkedin' | 'github' | 'home' | 'sliders' | 'battery' | 'more' | 'alert' | 'trash' | 'edit' | 'logout' | 'arrow-up' | 'arrow-down' | 'arrow-up-down' | 'columns-3' | 'command' | 'corner-down-left' | 'folder-open' | 'chevrons-left' | 'chevrons-right' | 'circle-x' | 'calendar-range';
export declare const iconNames: IconName[];
type Opt = { value: string; label: string; disabled?: boolean; description?: string };
type FieldProps = { label?: string; hint?: string; error?: string; /** Adds "(optional)" after the label. */ optional?: boolean };
/** Extra props every component takes: `ref`, and the HTML attributes of its main element (id, style, data-*, aria-*, event handlers).
 * The ref and attributes go to the native control for form fields, the trigger button for Menu and Popover, the <dialog> for Dialog
 * and Sheet, otherwise the root element. className and style merge with the component's own. */
export type Dom<P, E extends Element = HTMLElement> = P & Omit<E extends SVGElement ? React.SVGAttributes<E> : React.HTMLAttributes<E>, keyof P> & React.RefAttributes<E>;
export type ControlProps = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: 'true'; 'aria-required'?: boolean };
/** Label, hint, error (alert icon + hidden "Error: ") and then the control; the hint stays while the error shows. Input, Select, Textarea,
 * Combobox, AmountInput and PhoneInput use it. The child gets id, aria-describedby (error id, then hint id), aria-invalid and aria-required;
 * a function child receives those props instead. Also exported from '@studio/monodot-react/forms'. */
export declare function Field(p: Dom<{ label?: React.ReactNode; hint?: React.ReactNode; error?: React.ReactNode; optional?: boolean; required?: boolean; optionalText?: string; /** Text under the control, e.g. "12/70". */ count?: React.ReactNode; id?: string; className?: string;
  /** Your own aria-describedby ids for the control; kept, and read before the error and hint. */ describedBy?: string;
  children: React.ReactElement | ((control: ControlProps) => React.ReactNode) }, HTMLDivElement>): React.ReactElement;
/** Built-in Lucide icon by `name`, or any lucide-react component via `icon` (drawn at 1.5 stroke). */
export type IconSource = IconName | React.ComponentType<any>;
export declare function Icon(p: Dom<{ name?: IconName; icon?: IconSource; size?: 'md' | 'sm'; label?: string; className?: string }, SVGSVGElement>): React.ReactElement;
type LinkLike = { /** Renders an <a> with the same look (navigation, not an action). */ href?: string; /** Open in a new tab. Default: true for http(s) links to another origin. */ external?: boolean; target?: string; rel?: string; download?: any };
export declare function Button(p: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & { type?: 'button' | 'submit' | 'reset' } & LinkLike & { /** danger: destructive actions (Delete). Outlined in the error colour, never filled like primary. */ variant?: 'primary' | 'secondary' | 'inverse' | 'ghost' | 'danger' | 'success'; size?: 'md' | 'sm'; icon?: IconSource; loading?: boolean } & React.RefAttributes<HTMLButtonElement | HTMLAnchorElement>): React.ReactElement;
export declare function IconButton(p: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title'> & LinkLike & { icon: IconSource; label: string; variant?: 'ghost' | 'primary'; size?: 'md' | 'sm'; /** Native hover tooltip. Default: label. null turns it off (Tooltip does). */ title?: string | null } & React.RefAttributes<HTMLButtonElement | HTMLAnchorElement>): React.ReactElement;
export declare function Input(p: React.InputHTMLAttributes<HTMLInputElement> & FieldProps & React.RefAttributes<HTMLInputElement>): React.ReactElement;
/** @deprecated Native date input: the browser's format (mm/dd/yyyy in many locales) and icon. Use DatePicker from '@studio/monodot-react/dates' (DD/MM/YYYY, Monodot calendar). */
export declare function DateField(p: React.InputHTMLAttributes<HTMLInputElement> & FieldProps & React.RefAttributes<HTMLInputElement>): React.ReactElement;
export declare function Textarea(p: React.TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps & React.RefAttributes<HTMLTextAreaElement>): React.ReactElement;
export declare function Select(p: React.SelectHTMLAttributes<HTMLSelectElement> & FieldProps & { options: Opt[]; placeholder?: string } & React.RefAttributes<HTMLSelectElement>): React.ReactElement;
export declare function Checkbox(p: React.InputHTMLAttributes<HTMLInputElement> & { label: React.ReactNode; description?: React.ReactNode; /** The new checked state, like Toggle's onChange. onChange still gets the event. */ onCheckedChange?: (checked: boolean) => void } & React.RefAttributes<HTMLInputElement>): React.ReactElement;
export declare function RadioGroup(p: Dom<{ label?: string; name?: string; options: Opt[]; value?: string; defaultValue?: string; onChange?: (v: string) => void; className?: string }, HTMLFieldSetElement>): React.ReactElement;
export declare function Toggle(p: Dom<{ /** Accessible name. Optional when a <label htmlFor={id}> or aria-labelledby names it. */ label?: string; checked?: boolean; defaultChecked?: boolean; disabled?: boolean; onChange?: (on: boolean) => void; /** Same as onChange; the name Checkbox also has. */ onCheckedChange?: (on: boolean) => void;
  /** With name, sends name=value (default 'on') with the form when on, nothing when off (like a checkbox). */ name?: string; value?: string; form?: string; className?: string }, HTMLButtonElement>): React.ReactElement;
/** With `format`, the input also gets aria-valuetext (screen readers say "₹25,000", not "25000"). */
export declare function Slider(p: Dom<{ label: string; id?: string; name?: string; min?: number; max?: number; step?: number; value?: number; defaultValue?: number; onChange?: (v: number) => void; format?: (v: number) => string; disabled?: boolean; className?: string }, HTMLInputElement>): React.ReactElement;
export declare function SegmentedControl(p: Dom<{ label: string; options: Opt[]; value?: string; defaultValue?: string; onChange?: (v: string) => void; /** Segments share the full width. Default: as wide as the options. */ fill?: boolean; disabled?: boolean; className?: string }, HTMLDivElement>): React.ReactElement;
/** Arrow keys follow the visual direction (swapped in dir="rtl") and skip disabled tabs. */
export declare function Tabs(p: Dom<{ label: string; tabs: { id: string; label: string; content: React.ReactNode; disabled?: boolean }[]; value?: string; defaultValue?: string; onChange?: (id: string) => void; className?: string }, HTMLDivElement>): React.ReactElement;
type NavItem = { id: string; icon: IconSource; label: string; badge?: string };
export declare function NavBar(p: Dom<{ items: NavItem[]; value?: string; defaultValue?: string; onChange?: (id: string) => void; label?: string; className?: string }, HTMLElement>): React.ReactElement;
export declare function TopBar(p: Dom<{ title: React.ReactNode; onBack?: () => void; /** Shown before the title when there is no back button (e.g. a logo). */ leading?: React.ReactNode; actions?: React.ReactNode; className?: string }, HTMLElement>): React.ReactElement;
export declare function Sidebar(p: Dom<{ items: NavItem[]; value?: string; defaultValue?: string; onChange?: (id: string) => void; collapsed?: boolean; header?: React.ReactNode; footer?: React.ReactNode; label?: string; className?: string }, HTMLElement>): React.ReactElement;
export declare function Card(p: Dom<{ label?: string; value?: React.ReactNode; live?: boolean; raised?: boolean; className?: string; children?: React.ReactNode }, HTMLElement>): React.ReactElement;
export declare function List(p: Dom<{ label?: string; className?: string; children?: React.ReactNode }, HTMLUListElement>): React.ReactElement;
export declare function ListItem(p: Dom<{ icon?: IconSource; title: React.ReactNode; subtitle?: React.ReactNode; meta?: React.ReactNode; trailing?: React.ReactNode; onClick?: () => void }, HTMLLIElement>): React.ReactElement;
export declare function Badge(p: Dom<{ /** success / warning / info / danger: status tints (brands with status tokens). */ variant?: 'neutral' | 'outline' | 'accent' | 'inverse' | 'success' | 'warning' | 'info' | 'danger'; dot?: boolean; className?: string; children?: React.ReactNode }, HTMLSpanElement>): React.ReactElement;
export declare function Avatar(p: Dom<{ name?: string; src?: string; size?: 'sm' | 'md' | 'lg'; className?: string }, HTMLSpanElement>): React.ReactElement;
export declare function Table<R extends Record<string, any>>(p: Dom<{ caption: string; columns: { key: string; label: string; numeric?: boolean; render?: (r: R) => React.ReactNode }[]; rows: R[]; rowKey?: string; loading?: boolean; loadingRows?: number; empty?: React.ReactNode; className?: string }, HTMLDivElement>): React.ReactElement;
export declare function Progress(p: Dom<{ value?: number; max?: number; label: string; variant?: 'bar' | 'dots'; segments?: number; className?: string }, HTMLDivElement>): React.ReactElement;
export declare function Skeleton(p: Dom<{ width?: number | string; height?: number | string; radius?: string; className?: string }, HTMLSpanElement>): React.ReactElement;
export declare function EmptyState(p: Dom<{ glyph?: string; title: React.ReactNode; body?: React.ReactNode; action?: React.ReactNode; /** Title heading level. Default 2. */ headingLevel?: 2 | 3 | 4 | 5 | 6; className?: string }, HTMLDivElement>): React.ReactElement;
export declare function Dialog(p: Dom<{ open: boolean; /** Escape, backdrop click. Fires with onOpenChange(false). */ onClose?: () => void; /** Same moment as onClose, the name CommandPalette uses. */ onOpenChange?: (open: boolean) => void; title: React.ReactNode; actions?: React.ReactNode; className?: string; children?: React.ReactNode }, HTMLDialogElement>): React.ReactElement;
export declare function Sheet(p: Dom<{ open: boolean; onClose?: () => void; onOpenChange?: (open: boolean) => void; title: React.ReactNode; className?: string; children?: React.ReactNode }, HTMLDialogElement>): React.ReactElement;
/** Defaults come from the tokens: --component-toast-duration (4000), --component-snackbar-duration (6000), --component-toast-max-visible (3);
 * messages with an action stay at least --component-snackbar-action-min-duration (10000). While a modal Dialog is open the toasts render
 * inside it (top layer), so they stay visible and clickable. */
export declare function ToastProvider(p: { duration?: number; snackbarDuration?: number; /** Toasts visible at once; the rest queue. Default 3. */ max?: number; label?: string; /** Moves focus to the region. Default 'F8'. */ hotkey?: string; children?: React.ReactNode }): React.ReactElement;
export type ToastOptions = { id?: string; /** 'error' is the same as 'alert' (matches Alert). */ variant?: 'neutral' | 'alert' | 'error'; /** @deprecated use variant */ tone?: 'neutral' | 'alert'; action?: { label: string; onClick: () => void }; duration?: number; persist?: boolean; onDismiss?: () => void };
export interface ToastApi {
  (message: React.ReactNode, opts?: ToastOptions): string;
  /** One at a time, bottom; for "Archived · Undo". */
  snackbar(message: React.ReactNode, opts?: ToastOptions): string;
  dismiss(id: string): void;
  update(id: string, patch: Partial<ToastOptions> & { msg?: React.ReactNode }): void;
  clear(): void;
  promise<T>(p: Promise<T>, msgs: { loading: React.ReactNode; success: React.ReactNode | ((v: T) => React.ReactNode); error: React.ReactNode | ((e: unknown) => React.ReactNode) }): Promise<T>;
}
export declare function useToast(): ToastApi;
export declare function useSnackbar(): ToastApi['snackbar'];
export declare function Tooltip(p: Dom<{ content: React.ReactNode; placement?: 'top' | 'bottom'; className?: string; children: React.ReactElement }, HTMLSpanElement>): React.ReactElement;
export declare function Menu(p: Dom<{ label: string; icon?: IconSource; align?: 'start' | 'end'; className?: string; items: ({ label: string; icon?: IconSource; onClick?: () => void; /** @deprecated use onClick */ onSelect?: () => void; danger?: boolean; disabled?: boolean } | { separator: true })[] }, HTMLButtonElement>): React.ReactElement;
type Span = 1|2|3|4|5|6|7|8|9|10|11|12;
export declare function Container(p: Dom<{ as?: string; className?: string; children?: React.ReactNode }, HTMLElement>): React.ReactElement;
export declare function Grid(p: Dom<{ className?: string; children?: React.ReactNode }, HTMLDivElement>): React.ReactElement;
/** span: columns below 600px (of 4); sm: 600-904px (of 8); md: 905px+ (of 12). Same breakpoint names as the tokens and the Tailwind preset. sm/md default to scaled span. */
export declare function Col(p: Dom<{ span?: Span; sm?: Span; md?: Span; /** @deprecated use md (same 905px breakpoint) */ lg?: Span; className?: string; children?: React.ReactNode }, HTMLDivElement>): React.ReactElement;
export declare function Stack(p: Dom<{ direction?: 'row' | 'column'; gap?: 0|1|2|3|4|5|6|7|8|9; align?: string; justify?: string; wrap?: boolean; as?: string; className?: string; children?: React.ReactNode }, HTMLElement>): React.ReactElement;
export declare function AppShell(p: Dom<{ items: { id: string; icon: IconSource; label: string; badge?: string }[]; value?: string; defaultValue?: string; onChange?: (id: string) => void; title: React.ReactNode; onBack?: () => void; actions?: React.ReactNode; brand?: React.ReactNode; className?: string; children?: React.ReactNode }, HTMLDivElement>): React.ReactElement;

/* ---- Text, Link, Divider, Chip, Alert, Accordion, Breadcrumb, Pagination, Popover, Combobox, FileUpload ---- */
export declare function Text(p: React.HTMLAttributes<HTMLElement> & { variant?: 'display-xl' | 'display-l' | 'display-m' | 'headline-l' | 'headline-m' | 'title' | 'heading' | 'body' | 'body-s' | 'label' | 'caption'; as?: keyof React.JSX.IntrinsicElements; tone?: 'secondary' } & React.RefAttributes<HTMLElement>): React.ReactElement;
export declare function Link(p: React.AnchorHTMLAttributes<HTMLAnchorElement> & { external?: boolean } & React.RefAttributes<HTMLAnchorElement>): React.ReactElement;
export declare function Divider(p: Dom<{ orientation?: 'horizontal' | 'vertical'; label?: string; className?: string }, HTMLElement>): React.ReactElement;
export declare function Chip(p: Dom<{ label: string; selected?: boolean; onClick?: () => void; onRemove?: () => void; icon?: IconSource; disabled?: boolean; className?: string }, HTMLSpanElement>): React.ReactElement;
/** @deprecated variant 'info' is the old name for 'neutral'. */
export declare function Alert(p: Dom<{ variant: 'info'; title?: React.ReactNode; children?: React.ReactNode; onDismiss?: () => void; className?: string }, HTMLDivElement>): React.ReactElement;
export declare function Alert(p: Dom<{ variant?: 'neutral' | 'error'; title?: React.ReactNode; children?: React.ReactNode; onDismiss?: () => void; className?: string }, HTMLDivElement>): React.ReactElement;
export declare function Accordion(p: Dom<{ items: { id: string; title: React.ReactNode; content: React.ReactNode }[]; multiple?: boolean; /** Controlled: ids of the open items. */ open?: string[]; defaultOpen?: string | string[]; onOpenChange?: (open: string[]) => void; /** Heading level that wraps each button. Default 3. */ headingLevel?: 2 | 3 | 4 | 5 | 6; className?: string }, HTMLDivElement>): React.ReactElement;
export declare function Breadcrumb(p: Dom<{ items: { label: string; href?: string }[]; label?: string; className?: string }, HTMLElement>): React.ReactElement;
export declare function Pagination(p: Dom<{ page?: number; defaultPage?: number; pageCount: number; onChange?: (page: number) => void; siblings?: number; label?: string; className?: string }, HTMLElement>): React.ReactElement;
export declare function Popover(p: Dom<{ label: string; icon?: IconSource; trigger?: React.ReactNode; align?: 'start' | 'end'; children?: React.ReactNode; className?: string }, HTMLButtonElement>): React.ReactElement;
export declare function Combobox<T extends string | number = string>(p: Dom<{ label: string; options: { value: T; label: string; disabled?: boolean }[]; value?: T | null; defaultValue?: T | null; onChange?: (value: T) => void; placeholder?: string; hint?: string; error?: string; emptyText?: string; disabled?: boolean; className?: string; id?: string }, HTMLInputElement>): React.ReactElement;
export declare function FileUpload(p: Dom<{ id?: string; label?: string; accept?: string; multiple?: boolean; maxSize?: number; hint?: string; onChange?: (files: File[]) => void; className?: string }, HTMLDivElement>): React.ReactElement;

/* ---- Theme. Dark is the default; preference is kept in localStorage ('monodot-theme'). React-free part: '@studio/monodot-react/theme'. ---- */
export { themeScript, createThemeScript, getThemePreference, setTheme, ThemePreference, Theme } from './theme.js';
import type { ThemePreference, Theme } from './theme.js';
/** fallback: preference when nothing is saved (default 'dark'; 'system' follows the OS). */
export declare function useTheme(opts?: { fallback?: ThemePreference }): { preference: ThemePreference; theme: Theme; setTheme: (preference: ThemePreference) => void };

/* ---- SiteHeader, Timeline ---- */
export declare function SiteHeader(p: Dom<{ brand?: React.ReactNode; links?: { label: string; href: string; current?: boolean }[]; actions?: React.ReactNode; /** nav aria-label */ label?: string; sticky?: boolean; className?: string }, HTMLElement>): React.ReactElement;
export declare function Timeline(p: Dom<{ items: { id?: string; title: React.ReactNode; meta?: React.ReactNode; subtitle?: React.ReactNode; content?: React.ReactNode; current?: boolean }[]; label?: string; headingLevel?: 2 | 3 | 4 | 5 | 6; className?: string }, HTMLOListElement>): React.ReactElement;
/** Arrow key as the user means it: ArrowLeft/ArrowRight are swapped when the element is right-to-left. */
export declare function logicalKey(e: { key: string; currentTarget?: EventTarget | null; target?: EventTarget | null }): string;

/* ---- Strings: every built-in user-facing word. Wrap the app (or a part) in <StringsProvider strings={{ ... }}> to translate or reword. ---- */
export type MonodotStrings = {
  back: string; close: string; dismiss: string; menu: string; live: string; main: string; sidebar: string; breadcrumb: string;
  /** Hidden prefix of every field error, e.g. 'Error: '. */ error: string; optional: string; newTab: string; remove: (label: string) => string;
  notifications: string; moreToasts: (n: number) => string;
  pagination: string; previousPage: string; nextPage: string; page: (n: number) => string; pagesSkipped: (from: number, to: number) => string;
  noResults: string; results: (n: number) => string; noData: string; table: string;
  dropHere: string; chooseFile: string; chooseFiles: string; selectedFiles: string;
  fileTooLarge: (name: string, max: string, size: string) => string; fileWrongType: (name: string, types: string) => string;
  inRupees: (label: string) => string; errorSummary: string;
  filterRows: string; noMatchingRows: string; loadError: string; tryAgain: string; clearFilters: string; columns: string; showColumns: string;
  selectAllRows: string; selectRow: (row: string | number) => string; filterBy: (column: string) => string; allValues: (column: string) => string;
  rowsPerPage: string; selection: string; selected: (n: number) => string; loadingRows: string; rowsFound: (n: number) => string;
  range: (from: number, to: number, total: number) => string; pages: (caption: string) => string; sortedBy: (column: string, ascending: boolean) => string; sortRemoved: string;
  commandPalette: string; commandPlaceholder: string; search: string; toMove: string; toRun: string;
  tableView: string; viewOf: (kind: string) => string; item: string; value: string; share: string; total: string; other: string;
};
/** The English defaults. */
export declare const defaultStrings: MonodotStrings;
/** Replaces any of the built-in strings below it; nested providers change only the keys they name. Component props (label, emptyText...) still win. */
export declare function StringsProvider(p: { strings: Partial<MonodotStrings>; children?: React.ReactNode }): React.ReactElement;
export declare function useStrings(): MonodotStrings;
