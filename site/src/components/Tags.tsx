import { TYPE_LABEL, type ArtifactType } from '../lib/types.ts';

const PATHS = {
  plugin: 'M4 9h16l-1.5-5h-13zM5 9v11h14V9M10 20v-6h4v6', skill: 'M5 4h10l4 4v12H5zM9 12h6M9 16h6', agent: 'M12 3v3M6 6h12v10H6zM9.5 11h.01M14.5 11h.01M9 20h6',
  command: 'M4 6l6 6-6 6M12 18h8', hook: 'M12 4v9a4 4 0 1 1-8 0M12 4h.01M4 13l-2 2M4 13l2 2', mcp: 'M4 5h16v6H4zM4 13h16v6H4zM8 8h.01M8 16h.01',
  runs: 'M13 3L5 14h6l-1 7 8-11h-6z', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',
};
export const Icon = ({ name, size = 18 }: { name: keyof typeof PATHS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
);
export const TypeTag = ({ type }: { type: ArtifactType }) => <span className="type"><Icon name={type} />{TYPE_LABEL[type]}</span>;
export const RunsBadge = () => (
  <span className="runs" title="This plugin includes hooks, servers or executables that can run on your computer."><Icon name="runs" size={16} />Runs code</span>
);
