/**
 * ----------------------------------------
 * Module: Public Framework Contracts
 * ----------------------------------------
 *
 * Defines the stable TypeScript surface available to JavaScript-optional
 * application pages, components, requests, auth providers, and plugins.
 * ----------------------------------------
 */

import type {
  RuntimeFeatureManifest
} from "./compiler/types.ts";
import type {
  DevtoolsEventRecord,
  DevtoolsRouteSnapshot,
  DevtoolsScopeSnapshot
} from "./devtools/protocol.ts";
import { VD_ADAPTER } from "./constants.ts";

/** Read-only value derived from an explicitly supplied reactive state source. */
export interface ComputedValue<T> {
  readonly value: T;
  dispose(): void;
}

/** Options for a lightweight subscription to a selected state value. */
export interface WatchOptions {
  immediate?: boolean;
}

/** A value that may be returned directly or through a Promise. */
export type MaybePromise<T> = T | Promise<T>;
/** Extensible record whose unmodelled values require safe narrowing. */
export type UnknownRecord = Record<string, unknown>;
/** Generic application state record used by public runtime contracts. */
export type StateRecord = UnknownRecord;
/** Public members returned from a component init result under `expose`. */
export type ComponentExpose = Record<string, unknown>;
/** Lazy resource loader used by build adapters. */
export type ResourceLoader<T = unknown> = () => MaybePromise<T>;

/** Lazy resources associated with pages or components. */
export interface ResourceGroup {
  html?: Record<string, ResourceLoader<string>>;
  modules?: Record<string, ResourceLoader<UnknownRecord>>;
  data?: Record<string, ResourceLoader<UnknownRecord>>;
  styles?: Record<string, ResourceLoader<string>>;
  configs?: Record<string, PageConfig>;
  manifests?: Record<
    string,
    ResourceLoader<RuntimeFeatureManifest | undefined>
  >;
}

/** Capability names an adapter may explicitly declare and verify. */
export type ResourceAdapterCapability =
  | "resource-discovery"
  | "page-config"
  | "page-data"
  | "layouts"
  | "compiler-manifests";

/** Current version of the public resource-adapter contract. */
export type ResourceAdapterVersion = typeof VD_ADAPTER.VERSION;

/** Build-tool-independent page and component resources. */
export interface ResourceAdapter {
  /** Optional explicit contract version; omitted adapters remain compatible. */
  version?: ResourceAdapterVersion;
  /** Optional verified features provided by this adapter implementation. */
  capabilities?: readonly ResourceAdapterCapability[];
  pages: ResourceGroup;
  components?: ResourceGroup;
  layouts?: ResourceGroup;
}

/** Fully resolved route information supplied to pages and guards. */
export interface RouteLocation {
  matched: boolean;
  page: string;
  path: string;
  pattern: string;
  hash: string;
  params: Record<string, string>;
  query: Record<string, string | string[]>;
  meta: UnknownRecord;
  beforeEnter?: NavigationGuard | null;
}

/** Destination and previous route supplied to a navigation guard. */
export interface NavigationGuardContext {
  to: RouteLocation;
  from: RouteLocation | null;
}

/** Values a navigation guard may return. */
export type NavigationGuardResult = boolean | string | void;
/** Function that allows, blocks, or redirects navigation. */
export type NavigationGuard = (
  context: NavigationGuardContext
) => MaybePromise<NavigationGuardResult>;

/** Plain-text content rendered into the initial static SEO document. */
export interface SeoSummary {
  heading: string;
  text: string;
}

/** Open Graph metadata used by link previews and supported crawlers. */
export interface SeoOpenGraph {
  title?: string;
  description?: string;
  type?: string;
  url?: string;
  image?: string;
  imageAlt?: string;
}

/** Twitter/X card metadata for shared links. */
export interface SeoTwitterCard {
  card?: "summary" | "summary_large_image";
  title?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
}

/** Shared metadata fields accepted by page and dynamic-entry SEO records. */
export interface SeoMetadata {
  title: string;
  description: string;
  canonical?: string;
  /** Locale-specific alternate URLs keyed by BCP 47 language tag or `x-default`. */
  alternates?: Record<string, string>;
  robots?: string;
  keywords?: string[];
  lang?: string;
  openGraph?: SeoOpenGraph;
  twitter?: SeoTwitterCard;
  jsonLd?: UnknownRecord | UnknownRecord[];
  summary?: SeoSummary;
}

/** Concrete dynamic route rendered from a parameterized page folder. */
export interface SeoRouteEntry extends SeoMetadata {
  path: string;
}

/** Context passed to optional full-content static SEO render hooks. */
export interface SeoStaticRenderContext {
  page: string;
  route: string;
  root?: string;
  seo: SeoMetadata;
  /** Build-only data supplied by a page prerender entry, when configured. */
  data?: unknown;
}

/** HTML returned by an optional build-time static content renderer. */
export interface SeoStaticContent {
  html: string;
  mode?: "replace" | "append";
  hydration?: "client-takeover" | false;
}

/** Values accepted from the optional build-time static content renderer. */
export type SeoStaticRenderResult =
  | string
  | SeoStaticContent
  | null
  | undefined;

/** Optional build-time hook for route-specific server-delivered content. */
export type SeoStaticRenderHook = (
  context: SeoStaticRenderContext
) => MaybePromise<SeoStaticRenderResult>;

/** One concrete route and its application-owned build-time data. */
export interface PrerenderEntry {
  path: string;
  data?: unknown;
}

/** Context supplied to a page's build-only prerender renderer. */
export interface PrerenderRenderContext extends SeoStaticRenderContext {
  data?: unknown;
}

/** Page-owned build-time static rendering contract. */
export interface PagePrerenderConfig {
  entries?: () => MaybePromise<PrerenderEntry[]>;
  render: (
    context: PrerenderRenderContext
  ) => MaybePromise<SeoStaticRenderResult>;
}

/** Context passed to build-time SEO entry hooks. */
export interface SeoEntriesContext {
  page: string;
  route: string;
  root?: string;
}

/** Build-time hook that can load concrete SEO routes from an API or CMS. */
export type SeoEntriesHook = (
  context: SeoEntriesContext
) => MaybePromise<SeoRouteEntry[]>;

/** SEO declaration stored in a page's config.js or optional config.ts file. */
export interface SeoConfig extends SeoMetadata {
  entries?: SeoRouteEntry[] | SeoEntriesHook;
}

/** Optional route metadata and cross-page write policy for one page. */
export interface PageConfig {
  path?: string;
  layout?: string | false;
  meta?: UnknownRecord;
  beforeEnter?: NavigationGuard;
  allowExternalWrite?: string[];
  seo?: SeoConfig;
  /** Optional build-only route generation; never shipped to the browser. */
  prerender?: PagePrerenderConfig;
}

/** Runtime context shared by client, build, and future server page data loaders. */
export interface PageDataContext {
  page: string;
  route: RouteLocation;
  params: Record<string, string>;
  query: Record<string, string | string[]>;
  meta: UnknownRecord;
  mode: "build" | "client" | "server";
  /** Client read cancellation; optional in build/server contexts. Forward to I/O. */
  signal?: AbortSignal;
}

/** Application-owned loader exported from a conventional page data module. */
export type PageDataLoader = (
  context: PageDataContext
) => MaybePromise<unknown>;

/** Opt-in public page freshness; app-local LRU retains up to 100 route variants. */
export interface PageDataCachePolicy {
  /** Time in milliseconds for which a loaded value is served as fresh. */
  maxAgeMs: number;
  /** Extra period serving stale data; shared refresh failures do not reset its age. */
  staleWhileRevalidateMs?: number;
}

/** Browser router options accepted by createApp. */
export interface RouterOptions {
  /** Public deployment prefix, such as /VeloDom/. Defaults to the origin root. */
  basePath?: string;
  beforeEach?: NavigationGuard | NavigationGuard[];
  notFoundPage?: string;
}

/** Renderable value accepted from an application error-boundary hook. */
export type ErrorBoundaryFallback =
  | string
  | Node
  | DocumentFragment
  | null
  | undefined
  | false;

/** Subsystem that owns one structured runtime or compiler diagnostic. */
export type ErrorDiagnosticGroup =
  | "compiler"
  | "router"
  | "request"
  | "component"
  | "runtime";

/** One application/framework ownership level associated with an error. */
export interface ErrorOwnershipFrame {
  file?: string;
  kind: "application" | "page" | "layout" | "component" | "directive" | "request" | "middleware" | "auth";
  name: string;
}

/** One normalized source frame retained from an error stack. */
export interface ErrorSourceFrame {
  column: number;
  file: string;
  functionName?: string;
  internal: boolean;
  line: number;
}

/** Stable structured report emitted by VeloDom runtime error boundaries. */
export interface VeloDomErrorReport {
  code: string;
  directive?: string;
  element?: string;
  expression?: string;
  formatted: string;
  group: ErrorDiagnosticGroup;
  hint?: string;
  location: {
    file: string;
    line: number;
    column: number;
  };
  message: string;
  rawMessage: string;
  ownership: ErrorOwnershipFrame[];
  severity: "error" | "warning";
  sourceStack: ErrorSourceFrame[];
  title: string;
}

/** Context supplied when VeloDom offers an application recoverable fallback. */
export interface ErrorBoundaryContext {
  error: unknown;
  diagnostic: VeloDomErrorReport;
  title: string;
  message: string;
  location: {
    file: string;
    line: number;
    column: number;
  };
  phase: "navigation" | "component" | "runtime";
  target: HTMLElement;
  page?: string;
  component?: string;
  retry(): MaybePromise<unknown>;
  navigate(path: string): MaybePromise<unknown>;
}

/** Application hook that may render a fallback instead of a fatal screen. */
export type ErrorBoundaryHook = (
  context: ErrorBoundaryContext
) => MaybePromise<ErrorBoundaryFallback>;

/** Runtime values supplied to an authentication provider. */
export interface AuthProviderContext {
  routeName: string;
  state: StateRecord | null;
  el: Element | null;
  signal?: AbortSignal;
  options: UnknownRecord;
}

/** Flexible payload returned by application authentication providers. */
export interface AuthSessionPayload {
  authenticated?: boolean;
  loggedIn?: boolean;
  token?: string;
  roles?: string[];
  user?: {
    roles?: string[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

/** Application-defined request authentication provider. */
export type AuthProvider = (
  context: AuthProviderContext
) => MaybePromise<AuthSessionPayload | null | false>;

/** Authentication registry accepted by createApp. */
export interface AuthOptions {
  defaultProvider?: string;
  providers?: Record<string, AuthProvider>;
}

/** Document direction values supported by multilingual helpers. */
export type DirectionValue = "ltr" | "rtl" | "auto";

/** One locale entry accepted by the optional direction plugin. */
export interface DirectionLocaleDefinition {
  lang?: string;
  direction: DirectionValue;
}

/** Configuration for createDirectionPlugin(). */
export interface DirectionPluginOptions {
  defaultLocale?: string;
  locales?: Record<string, DirectionLocaleDefinition>;
}

/** Runtime direction controller installed only by createDirectionPlugin(). */
export interface DirectionController {
  readonly locale: string;
  readonly lang: string;
  readonly direction: DirectionValue;
  readonly isRTL: boolean;
  setLocale(locale: string): void;
  setDirection(direction: DirectionValue): void;
}

/** Options for generating project-owned RTL icon flip CSS. */
export interface RtlFlipStyleOptions {
  selector?: string;
  rtlSelector?: string;
  transformVariable?: string;
  baseTransform?: string;
  rtlTransform?: string;
}

/** Runtime values supplied to request handlers and middleware. */
export interface RequestContext {
  routeName?: string;
  signal?: AbortSignal;
  state?: StateRecord;
  el?: Element;
  auth?: AuthSessionPayload | null;
  navigate?: (path: string) => MaybePromise<unknown>;
  [key: string]: unknown;
}

/** Payload supplied to request lifecycle hooks and success callbacks. */
export interface RequestLifecyclePayload {
  route: string;
  routeName: string;
  params: StateRecord;
  state?: StateRecord;
  element?: Element;
  session?: AuthSessionPayload | null;
  signal?: AbortSignal;
  result?: unknown;
  error?: unknown;
  ok?: boolean;
  stage?: string;
}

/** Global hook that runs before an authorized declarative request executes. */
export type RequestBeforeHook = (
  payload: RequestLifecyclePayload
) => MaybePromise<void | false>;

/** Global hook that runs after a declarative request succeeds or fails. */
export type RequestAfterHook = (
  payload: RequestLifecyclePayload
) => MaybePromise<void>;

/** Optional global request hooks configured through createApp(). */
export interface RequestHookOptions {
  beforeRequest?: RequestBeforeHook;
  afterRequest?: RequestAfterHook;
}

/** Application request route handler. */
export type RouteHandler = (
  params: StateRecord,
  context: RequestContext
) => MaybePromise<unknown>;

/** Transform or advanced pipeline request middleware. */
export type RequestMiddleware = (
  params: StateRecord,
  context: RequestContext,
  next?: (params?: StateRecord) => Promise<unknown>
) => MaybePromise<unknown>;

/** Declarative request route with optional auth, roles, and middleware. */
export interface RequestRoute {
  handler: RouteHandler;
  auth?: boolean | string | UnknownRecord;
  roles?: string[];
  middleware?: Array<string | RequestMiddleware>;
  authRedirect?: string;
  redirectOnAuthFailure?: string;
}

/** Named application request route registry. */
export type RequestRouteRegistry = Record<
  string,
  RouteHandler | RequestRoute
>;

/** Values supplied while setting up or cleaning up a plugin. */
export interface PluginContext {
  app: VeloDomApp;
  navigate: VeloDomApp["navigate"];
}

/** Optional cleanup returned or declared by a plugin. */
export type PluginCleanup = (
  context: PluginContext
) => MaybePromise<void>;

/** Plugin setup function. */
export type PluginSetup = (
  context: PluginContext
) => MaybePromise<void | PluginCleanup>;

/** Explicit host surface supplied by an optional plugin package. */
export type PluginCapability = "browser" | "build" | "node";

/** Static plugin metadata validated without executing setup code. */
export interface PluginManifest {
  capabilities: readonly PluginCapability[];
  conflicts?: readonly string[];
  name: string;
  velodom: string;
  version: string;
}

/** Stable result item returned by plugin conformance inspection. */
export interface PluginManifestDiagnostic {
  code: string;
  message: string;
  plugin?: string;
  severity: "error" | "warning";
}

/** Options for static plugin compatibility and target inspection. */
export interface PluginConformanceOptions {
  frameworkVersion?: string;
  target?: PluginCapability;
}

/** Static plugin inspection result; no setup or cleanup code has run. */
export interface PluginConformanceReport {
  compatible: boolean;
  diagnostics: PluginManifestDiagnostic[];
  manifests: PluginManifest[];
}

/** Function-style or object-style application plugin. */
export type VeloDomPlugin = PluginSetup | {
  manifest?: PluginManifest;
  setup: PluginSetup;
  cleanup?: PluginCleanup;
};

/** Reactive methods exposed on optional shared state objects. */
export interface SharedStateMethods {
  _subscribe(callback: () => void): () => void;
  _notify(): void;
}

/** Optional application-owned shared state. */
export type SharedState<TState extends StateRecord = StateRecord> =
  TState & SharedStateMethods;

/** Options for naming an optional shared state plugin registration. */
export interface SharedStatePluginOptions {
  name?: string;
}

/** State and plugin pair returned by createSharedState(). */
export interface SharedStateHandle<
  TState extends StateRecord = StateRecord
> {
  state: SharedState<TState>;
  plugin: VeloDomPlugin;
}

/** Options for the optional request cache wrapper. */
export interface RequestCacheOptions {
  /** Freshness in milliseconds; legacy zero means retained until clear/eviction. */
  ttlMs?: number;
  /** Maximum retained results and tracked reads; zero disables caching. Default 100. */
  maxEntries?: number;
  /** App-owned public/session/tenant scope; a change fences previous pending reads. */
  scope?: string | (() => string);
  key?: (
    url: RequestInfo | URL,
    options?: UnknownRecord
  ) => string;
}

/** Application-owned request cache wrapper. */
export interface RequestCache {
  requestJson(
    url: RequestInfo | URL,
    options?: UnknownRecord
  ): Promise<unknown>;
  /** Invalidates all entries or a base key, including pending completion writes. */
  clear(key?: string): void;
  readonly size: number;
}

/** Explicit retries; cancelled contexts and AbortError are never retried. */
export interface RequestRetryOptions {
  retries?: number;
  /** Abortable pause between attempts, with timer/listener cleanup. */
  delayMs?: number;
  shouldRetry?: (
    error: unknown,
    attempt: number
  ) => boolean;
}

/** Options for the optional browser devtools bridge. */
export interface DevtoolsPluginOptions {
  globalName?: string;
  enabled?: boolean;
  eventLimit?: number;
}

/** Read-only summary exposed through the optional development bridge. */
export interface DevtoolsSnapshot {
  events: DevtoolsEventRecord[];
  protocolVersion: number;
  route: DevtoolsRouteSnapshot | null;
  scopes: DevtoolsScopeSnapshot[];
  sharedStateNames: string[];
}

/** Optional development bridge installed only by createDevtoolsPlugin(). */
export interface DevtoolsBridge {
  readonly app: VeloDomApp;
  readonly protocolVersion: number;
  clearEvents(): void;
  highlight(id: string): boolean;
  inspect(): DevtoolsSnapshot;
  navigate: VeloDomApp["navigate"];
  subscribe(callback: (event: DevtoolsEventRecord) => void): () => void;
}

/** Options for the optional native-form validation plugin. */
export interface ValidationPluginOptions {
  selector?: string;
  reportValidity?: boolean;
  markInvalidFields?: boolean;
}

/** Context assembled from one explicitly enhanced native form submission. */
export interface ProgressiveFormRequestContext {
  action: URL;
  form: HTMLFormElement;
  formData: FormData;
  method: "GET" | "POST";
}

/** Successful progressive-form response delivered to optional callbacks. */
export interface ProgressiveFormResponseContext extends ProgressiveFormRequestContext {
  data: unknown;
  response: Response;
}

/** Application-owned options for the optional progressive native-form bridge. */
export interface ProgressiveFormsPluginOptions {
  /** Exact additional HTTP(S) origins allowed to receive form submissions. */
  allowedActionOrigins?: readonly string[];
  /** Exact additional HTTP(S) origins allowed as navigation destinations. */
  allowedRedirectOrigins?: readonly string[];
  /** Only enable for a backend that guarantees safe HTTP redirect destinations. */
  followHttpRedirects?: boolean;
  credentials?: RequestCredentials;
  fetch?: typeof fetch;
  headers?: Record<string, string> | ((
    context: ProgressiveFormRequestContext
  ) => Record<string, string>);
  onRedirect?: (
    url: URL,
    context: ProgressiveFormResponseContext
  ) => MaybePromise<void>;
  selector?: string;
}

/** Complete public application configuration. */
export interface VeloDomAppOptions {
  adapter: ResourceAdapter;
  routes?: RequestRouteRegistry;
  middleware?: Record<string, RequestMiddleware>;
  auth?: AuthOptions;
  requestHooks?: RequestHookOptions;
  plugins?: VeloDomPlugin[];
  router?: RouterOptions;
  errorBoundary?: ErrorBoundaryHook;
}

/** Mounted VeloDom application control surface. */
export interface VeloDomApp {
  mount(): Promise<unknown>;
  destroy(): Promise<void>;
  navigate(path: string, pagePath?: string): Promise<unknown>;
  /** Clears page-data variants by logical name, or all pages; never fetches/remounts. */
  invalidatePageData(page?: string): void;
  /** Freshly reads the mounted page's data; updates state.data without remounting. */
  refetchPageData(): Promise<unknown>;
  direction?: DirectionController;
  shared?: Record<string, SharedState>;
}

/** Abortable cleanup scope shared by pages and components. */
export interface LifecycleContext {
  signal: AbortSignal;
  onCleanup(callback: () => MaybePromise<void>): () => void;
  [key: string]: unknown;
}

/** Context supplied to page init, mounted, and destroy hooks. */
export interface PageScriptContext<
  TState extends StateRecord = StateRecord
> {
  el: HTMLElement;
  props: StateRecord;
  refs: Record<string, HTMLElement | HTMLElement[]>;
  state: TState;
  data: unknown;
  ctx: LifecycleContext & {
    page: string;
    route: RouteLocation;
    params: Record<string, string>;
    query: Record<string, string | string[]>;
    meta: UnknownRecord;
    /** Explicit invalidation; logical page names, no argument means all pages. */
    invalidatePageData: VeloDomApp["invalidatePageData"];
    /** Re-reads this page's data without replacing drafts, DOM or hooks. */
    refetchPageData: VeloDomApp["refetchPageData"];
    /** Present when the optional direction plugin is installed. */
    direction?: DirectionController;
  };
}

/** Context supplied to component hooks with strongly typed props. */
export interface ComponentScriptContext<
  TState extends StateRecord = StateRecord,
  TProps extends StateRecord = StateRecord
> extends Omit<PageScriptContext<TState>, "props"> {
  props: TProps;
}
