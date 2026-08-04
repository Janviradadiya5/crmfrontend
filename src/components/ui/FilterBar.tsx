import { Input } from './Input';

interface FilterOption {
  label: string;
  value: string;
}

interface FilterBarProps {
  filters: Array<{
    key: string;
    label: string;
    type: 'text' | 'select';
    options?: FilterOption[];
  }>;
  onFilterChange: (key: string, value: string) => void;
  onClear: () => void;
}

export function FilterBar({ filters, onFilterChange, onClear }: FilterBarProps) {
  return (
    <div className="bg-white rounded-lg shadow-card border border-surface-variant p-4 mb-6">
      <div className="flex flex-wrap gap-4 items-end">
        {filters.map((filter) => (
          <div key={filter.key} className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-2">{filter.label}</label>
            {filter.type === 'text' ? (
              <Input
                placeholder={`Search by ${filter.label.toLowerCase()}...`}
                onChange={(e) => onFilterChange(filter.key, e.target.value)}
              />
            ) : (
              <select
                onChange={(e) => onFilterChange(filter.key, e.target.value)}
                className="w-full h-10 px-3 border border-gray-300 rounded-md focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20 text-sm"
              >
                <option value="">All {filter.label}</option>
                {filter.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        ))}
        <button
          onClick={onClear}
          className="px-4 py-2 text-sm text-gray-600 hover:text-secondary transition-colors"
        >
          Clear Filters
        </button>
      </div>
    </div>
  );
}
