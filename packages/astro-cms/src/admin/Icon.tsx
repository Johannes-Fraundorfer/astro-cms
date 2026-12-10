import {
  AppWindow,
  ArrowDown,
  ArrowUp,
  Bold,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Ellipsis,
  ExternalLink,
  Eye,
  EyeOff,
  File,
  Globe,
  GripVertical,
  House,
  Image,
  Italic,
  Link,
  List,
  PanelRight,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SquareTerminal,
  StickyNotes,
  TextAlignStart,
  Trash2,
  Undo2,
  Users,
  LogOut,
  Video,
  X,
  type LucideIcon,
} from "lucide-react";
import type { DocumentType } from "../schema.ts";
import { DynamicIcon, iconNames, type IconName as LucideName } from "lucide-react/dynamic";

/** The dashboard's icons, all from Lucide (lucide.dev). */
const icons = {
  plus: Plus,
  search: Search,
  more: Ellipsis,
  close: X,
  grip: GripVertical,
  chevron: ChevronRight,
  back: ChevronLeft,
  globe: Globe,
  down: ChevronDown,
  eye: Eye,
  eyeOff: EyeOff,
  doc: File,
  form: TextAlignStart,
  canvas: AppWindow,
  terminal: SquareTerminal,
  panelRight: PanelRight,
  external: ExternalLink,
  image: Image,
  video: Video,
  house: House,
  stickyNotes: StickyNotes,
  users: Users,
  logout: LogOut,
  trash: Trash2,
  copy: Copy,
  undo: Undo2,
  link: Link,
  bold: Bold,
  italic: Italic,
  list: List,
  arrowUp: ArrowUp,
  arrowDown: ArrowDown,
  refresh: RefreshCw,
  check: Check,
  pencil: Pencil,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  const Component = icons[name];
  return <Component className="icon" size={size} strokeWidth={1.75} aria-hidden="true" />;
}

const lucideNames = new Set<string>(iconNames);

/**
 * An icon a site's config names: any Lucide icon in kebab-case (`settings`,
 * `file-text`, lucide.dev/icons), loaded on demand. Anything else is shown as text.
 */
export function ConfigIcon({ name, size = 14 }: { name: string; size?: number }) {
  if (!lucideNames.has(name)) return <>{name}</>;
  return <DynamicIcon className="icon" name={name as LucideName} size={size} strokeWidth={1.75} aria-hidden="true" />;
}

/**
 * A content type's icon. Pages get a page (the home page a house) and
 * collections that render pages (templates) a stack of pages; other types show
 * the icon their config names.
 */
export function TypeIcon({ type, size = 14 }: { type?: Pick<DocumentType, "url" | "kind" | "icon">; size?: number }) {
  if (!type) return <Icon name="doc" size={size} />;
  if (type.url && type.kind === "singleton") return <Icon name={type.url === "/" ? "house" : "doc"} size={size} />;
  if (type.url) return <Icon name="stickyNotes" size={size} />;
  return <ConfigIcon name={type.icon ?? (type.kind === "singleton" ? "settings" : "folder")} size={size} />;
}

/** A block type's icon: the one its config names, else a box. */
export const BlockIcon = ({ icon, size = 14 }: { icon?: string; size?: number }) => <ConfigIcon name={icon ?? "box"} size={size} />;
