import { IconSearch } from './icons';

type ServerPanelSearchProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export function ServerPanelSearch({
  value,
  onChange,
  placeholder = 'Search',
}: ServerPanelSearchProps) {
  return (
    <label className="sp-search">
      <IconSearch className="sp-icon sp-search-icon" />
      <input
        className="sp-search-input"
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
