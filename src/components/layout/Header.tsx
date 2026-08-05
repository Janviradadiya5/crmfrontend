import { Search, Grid3X3, History, ArrowUp, ArrowDown, User, Building, Briefcase, FileText, Ticket, LogOut, ChevronDown, Loader2, Sun, Moon, Monitor, X } from 'lucide-react';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useThemeStore } from '@/stores/themeStore';
import { NotificationBell } from './NotificationBell';
import { useGlobalSearch } from '@/hooks/useSearch';
import { useRoles } from '@/hooks/useRoles';

const RECENT_SEARCHES_KEY = 'crm_recent_searches';
const MAX_RECENT_SEARCHES = 5;

export function Header() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const { data: rolesData } = useRoles();
  const navigate = useNavigate();
  
  const initials = useMemo(() => 
    user ? `${user.first_name?.charAt(0) || ''}${user.last_name?.charAt(0) || ''}` : 'U', 
    [user]
  );
  
  const name = useMemo(() => 
    user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : 'User', 
    [user]
  );
  
  const role = useMemo(() => {
    console.log('[Header] Debug - user:', user);
    console.log('[Header] Debug - rolesData:', rolesData);
    console.log('[Header] Debug - user.role_id:', user?.role_id);
    console.log('[Header] Debug - user.role_name:', user?.role_name);
    
    if (!user?.role_id) {
      console.log('[Header] No role_id, returning User');
      return 'User';
    }
    
    const foundRole = rolesData?.data?.find(r => r.id === user.role_id);
    console.log('[Header] Debug - foundRole:', foundRole);
    
    const result = foundRole?.name || user.role_name || 'User';
    console.log('[Header] Debug - final result:', result);
    return result;
  }, [rolesData?.data, user?.role_id, user?.role_name, user]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const { data: searchResults, isLoading: isSearching } = useGlobalSearch(searchQuery);

  // Load recent searches from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (stored) {
        setRecentSearches(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Failed to load recent searches:', e);
    }
  }, []);

  // Save recent searches to localStorage when they change
  const saveRecentSearch = useCallback((query: string) => {
    if (!query.trim() || query.length < 3) return;
    
    setRecentSearches(prev => {
      const filtered = prev.filter(s => s.toLowerCase() !== query.toLowerCase());
      const updated = [query, ...filtered].slice(0, MAX_RECENT_SEARCHES);
      
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      } catch (e) {
        console.error('Failed to save recent searches:', e);
      }
      
      return updated;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch (e) {
      console.error('Failed to clear recent searches:', e);
    }
  }, []);

  // Save search when user navigates to a result
  const handleSearchResultClick = useCallback((urlPath: string) => {
    if (searchQuery.trim()) {
      saveRecentSearch(searchQuery);
    }
    navigate(urlPath);
    setIsSearchOpen(false);
    setSearchQuery('');
  }, [searchQuery, saveRecentSearch, navigate]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSearchOpen(false);
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      <header className="crm-topbar" role="banner">
        {/* Search */}
        <div 
          className="crm-search-box" 
          style={{ position: 'relative', cursor: 'pointer' }} 
          onClick={() => setIsSearchOpen(true)}
          role="button"
          tabIndex={0}
          aria-label="Open search (Cmd+K)"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsSearchOpen(true);
            }
          }}
        >
          <Search style={{ width: 14, height: 14, color: '#9ca3af', flexShrink: 0 }} aria-hidden="true" />
          <span>Search CRM... (Cmd+K)</span>
        </div>

        {/* Right side */}
        <div className="crm-topbar-right" role="navigation" aria-label="User actions">
          <NotificationBell />
          <button 
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}
            aria-label="Grid view"
          >
            <Grid3X3 style={{ width: 18, height: 18, color: '#6b7280' }} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingLeft: 12, borderLeft: '1px solid #e5e7eb', position: 'relative' }}>
            <button
              className="crm-avatar"
              style={{ width: 34, height: 34, fontSize: 13, cursor: 'pointer' }}
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              aria-expanded={isUserMenuOpen}
              aria-haspopup="true"
              aria-label={`User menu for ${name}`}
            >
              {initials || 'U'}
            </button>
            <button 
              style={{ cursor: 'pointer', background: 'none', border: 'none', textAlign: 'left' }}
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              aria-expanded={isUserMenuOpen}
              aria-haspopup="true"
            >
              <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', lineHeight: 1.3 }}>{name}</div>
              <div style={{ fontSize: 10, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: 2 }}>{role} <ChevronDown size={10} aria-hidden="true" /></div>
            </button>
            
            {/* User Dropdown Menu */}
            {isUserMenuOpen && (
              <div 
                style={{ position: 'absolute', top: '100%', right: 0, marginTop: 8, background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)', minWidth: 200, zIndex: 100 }}
                role="menu"
                aria-label="User menu"
              >
                <button
                  style={{ padding: '10px 16px', fontSize: 13, color: '#374151', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
                  onClick={() => { navigate('/users/me'); setIsUserMenuOpen(false); }}
                  role="menuitem"
                >
                  <User size={14} aria-hidden="true" /> Profile
                </button>
                <div style={{ height: 1, background: '#e5e7eb' }} role="separator" />
                <div style={{ padding: '8px 16px', fontSize: 11, fontWeight: 600, color: '#6b7280', letterSpacing: 0.5 }}>THEME</div>
                <button
                  style={{ padding: '10px 16px', fontSize: 13, color: '#374151', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, background: theme === 'light' ? '#f3f4f6' : 'transparent', width: '100%', border: 'none', textAlign: 'left' }}
                  onClick={() => { setTheme('light'); setIsUserMenuOpen(false); }}
                  role="menuitem"
                >
                  <Sun size={14} aria-hidden="true" /> Light
                </button>
                <button
                  style={{ padding: '10px 16px', fontSize: 13, color: '#374151', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, background: theme === 'dark' ? '#f3f4f6' : 'transparent', width: '100%', border: 'none', textAlign: 'left' }}
                  onClick={() => { setTheme('dark'); setIsUserMenuOpen(false); }}
                  role="menuitem"
                >
                  <Moon size={14} aria-hidden="true" /> Dark
                </button>
                <button
                  style={{ padding: '10px 16px', fontSize: 13, color: '#374151', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, background: theme === 'system' ? '#f3f4f6' : 'transparent', width: '100%', border: 'none', textAlign: 'left' }}
                  onClick={() => { setTheme('system'); setIsUserMenuOpen(false); }}
                  role="menuitem"
                >
                  <Monitor size={14} aria-hidden="true" /> System
                </button>
                <div style={{ height: 1, background: '#e5e7eb' }} role="separator" />
                <button
                  style={{ padding: '10px 16px', fontSize: 13, color: '#dc2626', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
                  onClick={() => { logout(); navigate('/login'); setIsUserMenuOpen(false); }}
                  role="menuitem"
                >
                  <LogOut size={14} aria-hidden="true" /> Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Global Search Modal */}
      {isSearchOpen && (
        <div 
          style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: '10vh' }}
          role="dialog"
          aria-modal="true"
          aria-label="Global search"
        >
          <div 
            style={{ position: 'absolute', inset: 0, background: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(4px)' }} 
            onClick={() => setIsSearchOpen(false)}
            aria-hidden="true"
          />
          
          <div style={{ position: 'relative', background: 'white', width: '100%', maxWidth: 700, borderRadius: 12, boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e5e7eb' }}>
              <Search size={18} color="#6b7280" aria-hidden="true" />
              <input 
                autoFocus
                placeholder="Search CRM..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ flex: 1, border: 'none', outline: 'none', padding: '0 12px', fontSize: 16 }}
                aria-label="Search input"
              />
              {isSearching && <Loader2 size={16} className="animate-spin" color="#6b7280" aria-hidden="true" />}
              <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', background: '#f3f4f6', padding: '2px 6px', borderRadius: 4, border: '1px solid #e5e7eb' }}>ESC</div>
            </div>
            
            <div style={{ maxHeight: '60vh', overflowY: 'auto', padding: '12px 0' }} role="listbox" aria-label="Search results">
              {searchQuery.length < 3 && (
                <>
                  <div style={{ padding: '8px 20px', fontSize: 11, fontWeight: 600, color: '#6b7280', letterSpacing: 0.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    RECENT SEARCHES
                    {recentSearches.length > 0 && (
                      <button
                        onClick={clearRecentSearches}
                        style={{ fontSize: 11, color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500 }}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  {recentSearches.length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                      No recent searches
                    </div>
                  ) : (
                    recentSearches.map((search, index) => (
                      <button
                        key={index}
                        style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', color: '#374151', fontSize: 14, width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
                        onClick={() => { setSearchQuery(search); }}
                        role="option"
                      >
                        <History size={14} color="#9ca3af" aria-hidden="true" /> {search}
                      </button>
                    ))
                  )}
                </>
              )}
              
              {searchQuery.length >= 3 && (
                <>
                  {searchResults?.leads && searchResults.leads.length > 0 && (
                    <>
                      <div style={{ padding: '8px 20px', fontSize: 11, fontWeight: 600, color: '#6b7280', letterSpacing: 0.5 }}>LEADS</div>
                      {searchResults.leads.map((lead, index) => (
                        <button 
                          key={lead.id}
                          style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', background: '#f8fafc', width: '100%', border: 'none', textAlign: 'left' }}
                          onClick={() => handleSearchResultClick(lead.url_path)}
                          role="option"
                          aria-label={`${lead.title} - ${lead.subtitle}`}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{ width: 32, height: 32, borderRadius: 6, background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden="true">
                              <User size={16} />
                            </div>
                            <div>
                              <div style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>{lead.title}</div>
                              <div style={{ fontSize: 12, color: '#6b7280' }}>{lead.subtitle}</div>
                            </div>
                          </div>
                          <div style={{ fontSize: 12, fontWeight: 500, background: '#f3f4f6', color: '#374151', padding: '2px 8px', borderRadius: 4 }}>{lead.status}</div>
                        </button>
                      ))}
                    </>
                  )}
                  
                  {searchResults?.customers && searchResults.customers.length > 0 && (
                    <>
                      <div style={{ padding: '16px 20px 8px', fontSize: 11, fontWeight: 600, color: '#6b7280', letterSpacing: 0.5 }}>CUSTOMERS</div>
                      {searchResults.customers.map((customer) => (
                        <button 
                          key={customer.id}
                          style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
                          onClick={() => handleSearchResultClick(customer.url_path)}
                          role="option"
                          aria-label={`${customer.title} - ${customer.subtitle}`}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{ width: 32, height: 32, borderRadius: 6, background: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden="true">
                              <Building size={16} />
                            </div>
                            <div>
                              <div style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>{customer.title}</div>
                              <div style={{ fontSize: 12, color: '#6b7280' }}>{customer.subtitle}</div>
                            </div>
                          </div>
                          <div style={{ fontSize: 12, fontWeight: 500, background: '#ecfdf5', color: '#059669', padding: '2px 8px', borderRadius: 4 }}>{customer.status}</div>
                        </button>
                      ))}
                    </>
                  )}
                  
                  {searchResults?.deals && searchResults.deals.length > 0 && (
                    <>
                      <div style={{ padding: '16px 20px 8px', fontSize: 11, fontWeight: 600, color: '#6b7280', letterSpacing: 0.5 }}>DEALS</div>
                      {searchResults.deals.map((deal) => (
                        <button 
                          key={deal.id}
                          style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
                          onClick={() => handleSearchResultClick(deal.url_path)}
                          role="option"
                          aria-label={`${deal.title} - ${deal.subtitle}`}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{ width: 32, height: 32, borderRadius: 6, background: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden="true">
                              <Briefcase size={16} />
                            </div>
                            <div>
                              <div style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>{deal.title}</div>
                              <div style={{ fontSize: 12, color: '#6b7280' }}>{deal.subtitle}</div>
                            </div>
                          </div>
                          <div style={{ fontSize: 12, fontWeight: 500, background: '#f3f4f6', color: '#374151', padding: '2px 8px', borderRadius: 4 }}>{deal.status}</div>
                        </button>
                      ))}
                    </>
                  )}

                  {searchResults?.invoices && searchResults.invoices.length > 0 && (
                    <>
                      <div style={{ padding: '16px 20px 8px', fontSize: 11, fontWeight: 600, color: '#6b7280', letterSpacing: 0.5 }}>INVOICES</div>
                      {searchResults.invoices.map((invoice) => (
                        <button
                          key={invoice.id}
                          style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
                          onClick={() => handleSearchResultClick(invoice.url_path)}
                          role="option"
                          aria-label={`${invoice.title} - ${invoice.subtitle}`}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{ width: 32, height: 32, borderRadius: 6, background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden="true">
                              <FileText size={16} />
                            </div>
                            <div>
                              <div style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>{invoice.title}</div>
                              <div style={{ fontSize: 12, color: '#6b7280' }}>{invoice.subtitle}</div>
                            </div>
                          </div>
                          <div style={{ fontSize: 12, fontWeight: 500, background: '#f3f4f6', color: '#374151', padding: '2px 8px', borderRadius: 4 }}>{invoice.status}</div>
                        </button>
                      ))}
                    </>
                  )}

                  {searchResults?.tickets && searchResults.tickets.length > 0 && (
                    <>
                      <div style={{ padding: '16px 20px 8px', fontSize: 11, fontWeight: 600, color: '#6b7280', letterSpacing: 0.5 }}>TICKETS</div>
                      {searchResults.tickets.map((ticket) => (
                        <button
                          key={ticket.id}
                          style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
                          onClick={() => handleSearchResultClick(ticket.url_path)}
                          role="option"
                          aria-label={`${ticket.title} - ${ticket.subtitle}`}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{ width: 32, height: 32, borderRadius: 6, background: '#f5f3ff', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden="true">
                              <Ticket size={16} />
                            </div>
                            <div>
                              <div style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>{ticket.title}</div>
                              <div style={{ fontSize: 12, color: '#6b7280' }}>{ticket.subtitle}</div>
                            </div>
                          </div>
                          <div style={{ fontSize: 12, fontWeight: 500, background: '#f3f4f6', color: '#374151', padding: '2px 8px', borderRadius: 4 }}>{ticket.status}</div>
                        </button>
                      ))}
                    </>
                  )}

                  {!isSearching && (!searchResults || Object.keys(searchResults).every(key => !searchResults[key as keyof typeof searchResults] || searchResults[key as keyof typeof searchResults].length === 0)) && (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280', fontSize: 14 }} role="status">No results found</div>
                  )}
                </>
              )}

            </div>
            
            <div style={{ background: '#f9fafb', padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#6b7280' }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ background: 'white', padding: '2px 4px', border: '1px solid #e5e7eb', borderRadius: 4 }}><ArrowUp size={12} aria-hidden="true"/></span> <span style={{ background: 'white', padding: '2px 4px', border: '1px solid #e5e7eb', borderRadius: 4 }}><ArrowDown size={12} aria-hidden="true"/></span> to navigate</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ background: 'white', padding: '2px 6px', border: '1px solid #e5e7eb', borderRadius: 4, fontWeight: 500 }}>Enter</span> to select</span>
              </div>
              <div>Search powered by CRM</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
