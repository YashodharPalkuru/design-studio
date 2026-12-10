import type * as React from 'react';
export type IconName = 'house' | 'search' | 'bell' | 'sliders-horizontal' | 'user' | 'users' | 'wifi' | 'moon' | 'sun' | 'battery-medium' | 'plus' | 'minus' | 'check' | 'x' | 'chevron-right' | 'chevron-left' | 'chevron-down' | 'chevron-up' | 'arrow-left' | 'arrow-right' | 'menu' | 'ellipsis' | 'ellipsis-vertical' | 'calendar' | 'clock' | 'info' | 'triangle-alert' | 'circle-check' | 'trash-2' | 'pencil' | 'copy' | 'share-2' | 'download' | 'upload' | 'external-link' | 'link' | 'log-out' | 'log-in' | 'settings' | 'lock' | 'eye' | 'eye-off' | 'mail' | 'phone' | 'map-pin' | 'heart' | 'star' | 'bookmark' | 'camera' | 'image' | 'mic' | 'play' | 'pause' | 'message-circle' | 'send' | 'filter' | 'refresh-cw' | 'house-plus' | 'file' | 'folder' | 'credit-card' | 'indian-rupee' | 'globe' | 'zap' | 'brand-linkedin' | 'brand-github' | 'brand-x' | 'linkedin' | 'github' | 'home' | 'sliders' | 'battery' | 'more' | 'alert' | 'trash' | 'edit' | 'logout';
export declare const iconNames: IconName[];
type Opt = { value: string; label: string; disabled?: boolean; description?: string };
type FieldProps = { label?: string; hint?: string; error?: string };
/** Built-in Lucide icon by `name`, or any lucide-react component via `icon` (drawn at 1.5 stroke). */
type IconSource = IconName | React.ComponentType<any>;
export declare function Icon(p: { name?: IconName; icon?: IconSource; size?: 'md' | 'sm'; label?: string; className?: string }): React.ReactElement;
type LinkLike = { /** Renders an <a> with the same look (navigation, not an action). */ href?: string; /** Open in a new tab. Default: true for http(s) links to another origin. */ external?: boolean; target?: string; rel?: string; download?: any };
export declare function Button(p: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & { type?: 'button' | 'submit' | 'reset' } & LinkLike & { variant?: 'primary' | 'secondary' | 'inverse' | 'ghost'; size?: 'md' | 'sm'; icon?: IconSource; loading?: boolean }): React.ReactElement;
export declare function IconButton(p: React.ButtonHTMLAttributes<HTMLButtonElement> & LinkLike & { icon: IconSource; label: string; variant?: 'ghost' | 'primary'; size?: 'md' | 'sm' }): React.ReactElement;
export declare function Input(p: React.InputHTMLAttributes<HTMLInputElement> & FieldProps): React.ReactElement;
export declare function DateField(p: React.InputHTMLAttributes<HTMLInputElement> & FieldProps): React.ReactElement;
export declare function Textarea(p: React.TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps): React.ReactElement;
export declare function Select(p: React.SelectHTMLAttributes<HTMLSelectElement> & FieldProps & { options: Opt[]; placeholder?: string }): React.ReactElement;
export declare function Checkbox(p: React.InputHTMLAttributes<HTMLInputElement> & { label: React.ReactNode; description?: React.ReactNode }): React.ReactElement;
export declare function RadioGroup(p: { label?: string; name?: string; options: Opt[]; value?: string; defaultValue?: string; onChange?: (v: string) => void; className?: string }): React.ReactElement;
export declare function Toggle(p: { label: string; checked?: boolean; defaultChecked?: boolean; disabled?: boolean; onChange?: (on: boolean) => void; className?: string }): React.ReactElement;
export declare function Slider(p: { label: string; min?: number; max?: number; step?: number; value?: number; defaultValue?: number; onChange?: (v: number) => void; format?: (v: number) => string; disabled?: boolean; className?: string }): React.ReactElement;
export declare function SegmentedControl(p: { label: string; options: Opt[]; value?: string; defaultValue?: string; onChange?: (v: string) => void; className?: string }): React.ReactElement;
export declare function Tabs(p: { label: string; tabs: { id: string; label: string; content: React.ReactNode }[]; value?: string; defaultValue?: string; onChange?: (id: string) => void; className?: string }): React.ReactElement;
type NavItem = { id: string; icon: IconSource; label: string; badge?: string };
export declare function NavBar(p: { items: NavItem[]; value?: string; defaultValue?: string; onChange?: (id: string) => void; label?: string; className?: string }): React.ReactElement;
export declare function TopBar(p: { title: React.ReactNode; onBack?: () => void; /** Shown before the title when there is no back button (e.g. a logo). */ leading?: React.ReactNode; actions?: React.ReactNode; className?: string }): React.ReactElement;
export declare function Sidebar(p: { items: NavItem[]; value?: string; defaultValue?: string; onChange?: (id: string) => void; collapsed?: boolean; header?: React.ReactNode; footer?: React.ReactNode; label?: string; className?: string }): React.ReactElement;
export declare function Card(p: { label?: string; value?: React.ReactNode; live?: boolean; raised?: boolean; className?: string; children?: React.ReactNode }): React.ReactElement;
export declare function List(p: { label?: string; className?: string; children?: React.ReactNode }): React.ReactElement;
export declare function ListItem(p: { icon?: IconSource; title: React.ReactNode; subtitle?: React.ReactNode; meta?: React.ReactNode; trailing?: React.ReactNode; onClick?: () => void }): React.ReactElement;
export declare function Badge(p: { variant?: 'neutral' | 'outline' | 'accent' | 'inverse'; dot?: boolean; className?: string; children?: React.ReactNode }): React.ReactElement;
export declare function Avatar(p: { name?: string; src?: string; size?: 'sm' | 'md' | 'lg'; className?: string }): React.ReactElement;
export declare function Table<R extends Record<string, any>>(p: { caption: string; columns: { key: string; label: string; numeric?: boolean; render?: (r: R) => React.ReactNode }[]; rows: R[]; rowKey?: string; loading?: boolean; loadingRows?: number; empty?: React.ReactNode; className?: string }): React.ReactElement;
export declare function Progress(p: { value?: number; max?: number; label: string; variant?: 'bar' | 'dots'; segments?: number; className?: string }): React.ReactElement;
export declare function Skeleton(p: { width?: number | string; height?: number | string; radius?: string; className?: string }): React.ReactElement;
export declare function EmptyState(p: { glyph?: string; title: React.ReactNode; body?: React.ReactNode; action?: React.ReactNode; className?: string }): React.ReactElement;
export declare function Dialog(p: { open: boolean; onClose?: () => void; title: React.ReactNode; actions?: React.ReactNode; className?: string; children?: React.ReactNode }): React.ReactElement;
export declare function Sheet(p: { open: boolean; onClose?: () => void; title: React.ReactNode; className?: string; children?: React.ReactNode }): React.ReactElement;
export declare function ToastProvider(p: { duration?: number; children?: React.ReactNode }): React.ReactElement;
export declare function useToast(): (message: React.ReactNode, opts?: { variant?: 'neutral' | 'alert'; /** @deprecated use variant */ tone?: 'neutral' | 'alert'; action?: { label: string; onClick: () => void }; duration?: number; persist?: boolean }) => string;
export declare function Tooltip(p: { content: React.ReactNode; placement?: 'top' | 'bottom'; children: React.ReactElement }): React.ReactElement;
export declare function Menu(p: { label: string; icon?: IconSource; align?: 'start' | 'end'; items: ({ label: string; icon?: IconSource; onClick?: () => void; /** @deprecated use onClick */ onSelect?: () => void; danger?: boolean; disabled?: boolean } | { separator: true })[] }): React.ReactElement;
type Span = 1|2|3|4|5|6|7|8|9|10|11|12;
export declare function Container(p: { as?: string; className?: string; children?: React.ReactNode }): React.ReactElement;
export declare function Grid(p: { className?: string; children?: React.ReactNode }): React.ReactElement;
/** span: columns below 600px (of 4); sm: 600-904px (of 8); lg: 905px+ (of 12). sm/lg default to scaled span. */
export declare function Col(p: { span?: Span; sm?: Span; lg?: Span; className?: string; children?: React.ReactNode }): React.ReactElement;
export declare function Stack(p: { direction?: 'row' | 'column'; gap?: 0|1|2|3|4|5|6|7|8|9; align?: string; justify?: string; wrap?: boolean; as?: string; className?: string; children?: React.ReactNode }): React.ReactElement;
export declare function AppShell(p: { items: { id: string; icon: IconSource; label: string; badge?: string }[]; value?: string; defaultValue?: string; onChange?: (id: string) => void; title: React.ReactNode; onBack?: () => void; actions?: React.ReactNode; brand?: React.ReactNode; className?: string; children?: React.ReactNode }): React.ReactElement;

/* ---- Text, Link, Divider, Chip, Alert, Accordion, Breadcrumb, Pagination, Popover, Combobox, FileUpload ---- */
export declare function Text(p: React.HTMLAttributes<HTMLElement> & { variant?: 'display-xl' | 'display-l' | 'display-m' | 'headline-l' | 'headline-m' | 'title' | 'heading' | 'body' | 'body-s' | 'label' | 'caption'; as?: keyof React.JSX.IntrinsicElements; tone?: 'secondary' }): React.ReactElement;
export declare function Link(p: React.AnchorHTMLAttributes<HTMLAnchorElement> & { external?: boolean }): React.ReactElement;
export declare function Divider(p: { orientation?: 'horizontal' | 'vertical'; label?: string; className?: string }): React.ReactElement;
export declare function Chip(p: { label: string; selected?: boolean; onClick?: () => void; onRemove?: () => void; icon?: IconSource; disabled?: boolean; className?: string }): React.ReactElement;
export declare function Alert(p: { variant?: 'info' | 'error'; title?: React.ReactNode; children?: React.ReactNode; onDismiss?: () => void; className?: string }): React.ReactElement;
export declare function Accordion(p: { items: { id: string; title: React.ReactNode; content: React.ReactNode }[]; multiple?: boolean; defaultOpen?: string | string[]; className?: string }): React.ReactElement;
export declare function Breadcrumb(p: { items: { label: string; href?: string }[]; label?: string; className?: string }): React.ReactElement;
export declare function Pagination(p: { page?: number; defaultPage?: number; pageCount: number; onChange?: (page: number) => void; siblings?: number; label?: string; className?: string }): React.ReactElement;
export declare function Popover(p: { label: string; icon?: IconSource; trigger?: React.ReactNode; align?: 'start' | 'end'; children?: React.ReactNode; className?: string }): React.ReactElement;
export declare function Combobox<T extends string | number = string>(p: { label: string; options: { value: T; label: string; disabled?: boolean }[]; value?: T | null; defaultValue?: T | null; onChange?: (value: T) => void; placeholder?: string; hint?: string; error?: string; emptyText?: string; disabled?: boolean; className?: string; id?: string }): React.ReactElement;
export declare function FileUpload(p: { label?: string; accept?: string; multiple?: boolean; maxSize?: number; hint?: string; onChange?: (files: File[]) => void; className?: string }): React.ReactElement;

/* ---- Theme. Dark is the default; preference is kept in localStorage ('monodot-theme'). React-free part: '@studio/monodot-react/theme'. ---- */
export type ThemePreference = 'dark' | 'light' | 'system';
export type Theme = 'dark' | 'light';
/** Inline script for <head> (before CSS paints): applies the saved preference, else `fallback` (default 'dark'). */
export declare function createThemeScript(opts?: { fallback?: ThemePreference }): string;
/** createThemeScript() with the dark default. */
export declare const themeScript: string;
export declare function getThemePreference(fallback?: ThemePreference): ThemePreference;
export declare function setTheme(preference: ThemePreference, opts?: { persist?: boolean }): void;
declare function subscribeTheme(onChange: () => void, fallback?: ThemePreference): () => void;
declare function themeSnapshot(fallback?: ThemePreference): string;
/** fallback: preference when nothing is saved (default 'dark'; 'system' follows the OS). */
export declare function useTheme(opts?: { fallback?: ThemePreference }): { preference: ThemePreference; theme: Theme; setTheme: (preference: ThemePreference) => void };

/* ---- SiteHeader, Timeline ---- */
export declare function SiteHeader(p: { brand?: React.ReactNode; links?: { label: string; href: string; current?: boolean }[]; actions?: React.ReactNode; /** nav aria-label */ label?: string; sticky?: boolean; className?: string }): React.ReactElement;
export declare function Timeline(p: { items: { id?: string; title: React.ReactNode; meta?: React.ReactNode; subtitle?: React.ReactNode; content?: React.ReactNode; current?: boolean }[]; label?: string; headingLevel?: 2 | 3 | 4 | 5 | 6; className?: string }): React.ReactElement;

/* ---- Charts (@studio/monodot-react/charts) ---- */
export type Series = { key: string; label: string };
type Common = {
  /** Visible caption; also the table caption. */
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Value formatter for axis, labels and table. Default: Indian grouping, 1 decimal. Try formatCompactINR. */
  format?: (v: number) => string;
  /** Show the Table/Chart switch (default true). */
  table?: boolean;
  className?: string;
};
type XY<R> = Common & {
  data: R[];
  /** Key of the category / x value in each row. */
  x: keyof R & string;
  /** Header of the x column in the table view. */
  xLabel?: string;
  series: Series[];
  xFormat?: (v: any) => string;
  height?: number;
  /** 'auto': grey ramp up to 3 series, categorical above. */
  palette?: 'auto' | 'mono' | 'categorical';
};
export declare function LineChart<R extends Record<string, any>>(p: XY<R> & { area?: boolean; zero?: boolean; /** series key drawn in the one red */ highlight?: string; markers?: 'auto' | boolean }): React.ReactElement;
export declare function AreaChart<R extends Record<string, any>>(p: XY<R> & { zero?: boolean; highlight?: string; markers?: 'auto' | boolean }): React.ReactElement;
export declare function BarChart<R extends Record<string, any>>(p: XY<R> & { orientation?: 'vertical' | 'horizontal'; /** category (x value) drawn in red; single series */ highlight?: any; /** series key drawn in red */ highlightSeries?: string; valueLabels?: 'auto' | boolean }): React.ReactElement;
export declare function DonutChart(p: Common & { data: { label: string; value: number }[]; /** label drawn in red, others grey */ highlight?: string; centerLabel?: string; centerValue?: React.ReactNode; size?: number; /** slices before folding into Other (default 6) */ max?: number; otherLabel?: string }): React.ReactElement;
export declare function Sparkline(p: { data: number[]; /** Accessible name, e.g. "Net worth, last 12 months" */ label: string; width?: number | 'fill'; height?: number; area?: boolean; format?: (v: number) => string; highlightLast?: boolean; className?: string }): React.ReactElement;

/* india helpers on the page: window.Monodot.india */
export declare const india: { formatCompactINR(n: number): string; formatINR(n: number, o?: object): string; formatNumberIN(n: number, o?: object): string; [k: string]: (...a: any[]) => any };
