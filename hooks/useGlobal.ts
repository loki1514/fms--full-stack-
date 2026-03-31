import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { MMKV } from 'react-native-mmkv';
import { useAuth } from './useAuth';

const storage = new MMKV({ id: 'global-storage' });

interface GlobalState {
  // Property selection
  selectedPropertyId: string | null;
  selectedPropertyName: string | null;
  
  // Building/Floor selection (for multi-building properties)
  selectedBuildingId: string | null;
  selectedFloorId: string | null;
  
  // Current view context
  currentView: 'dashboard' | 'tickets' | 'vms' | 'utilities' | 'inventory' | 'more';
  
  // Filters that persist across screens
  ticketFilters: {
    status: string[];
    priority: string[];
    assignedTo: string | null;
    dateRange: { start: string | null; end: string | null };
  };
  
  // UI state
  sidebarOpen: boolean;
  activeModal: string | null;
}

interface GlobalContextType extends GlobalState {
  // Property actions
  setProperty: (propertyId: string, propertyName: string) => void;
  clearProperty: () => void;
  
  // Building/Floor actions
  setBuilding: (buildingId: string) => void;
  setFloor: (floorId: string) => void;
  clearBuildingFloor: () => void;
  
  // View actions
  setCurrentView: (view: GlobalState['currentView']) => void;
  
  // Filter actions
  setTicketFilters: (filters: Partial<GlobalState['ticketFilters']>) => void;
  resetTicketFilters: () => void;
  
  // UI actions
  toggleSidebar: () => void;
  setActiveModal: (modal: string | null) => void;
}

const defaultState: GlobalState = {
  selectedPropertyId: null,
  selectedPropertyName: null,
  selectedBuildingId: null,
  selectedFloorId: null,
  currentView: 'dashboard',
  ticketFilters: {
    status: [],
    priority: [],
    assignedTo: null,
    dateRange: { start: null, end: null },
  },
  sidebarOpen: false,
  activeModal: null,
};

const GlobalContext = createContext<GlobalContextType | undefined>(undefined);

export function GlobalProvider({ children }: { children: React.ReactNode }) {
  const { membership } = useAuth();
  const [state, setState] = useState<GlobalState>(() => {
    // Load from MMKV on init
    const saved = storage.getString('global-state');
    if (saved) {
      try {
        return { ...defaultState, ...JSON.parse(saved) };
      } catch {
        return defaultState;
      }
    }
    return defaultState;
  });

  // Persist to MMKV whenever state changes
  useEffect(() => {
    storage.set('global-state', JSON.stringify(state));
  }, [state]);

  // Auto-select first property if user has properties and none selected
  useEffect(() => {
    const properties = membership?.properties || [];
    if (properties.length > 0 && !state.selectedPropertyId) {
      const first = properties[0];
      setState(prev => ({
        ...prev,
        selectedPropertyId: first.id,
        selectedPropertyName: first.name,
      }));
    }
  }, [membership?.properties, state.selectedPropertyId]);

  const setProperty = useCallback((propertyId: string, propertyName: string) => {
    setState(prev => ({
      ...prev,
      selectedPropertyId: propertyId,
      selectedPropertyName: propertyName,
      // Clear building/floor when property changes
      selectedBuildingId: null,
      selectedFloorId: null,
    }));
  }, []);

  const clearProperty = useCallback(() => {
    setState(prev => ({
      ...prev,
      selectedPropertyId: null,
      selectedPropertyName: null,
      selectedBuildingId: null,
      selectedFloorId: null,
    }));
  }, []);

  const setBuilding = useCallback((buildingId: string) => {
    setState(prev => ({
      ...prev,
      selectedBuildingId: buildingId,
    }));
  }, []);

  const setFloor = useCallback((floorId: string) => {
    setState(prev => ({
      ...prev,
      selectedFloorId: floorId,
    }));
  }, []);

  const clearBuildingFloor = useCallback(() => {
    setState(prev => ({
      ...prev,
      selectedBuildingId: null,
      selectedFloorId: null,
    }));
  }, []);

  const setCurrentView = useCallback((view: GlobalState['currentView']) => {
    setState(prev => ({ ...prev, currentView: view }));
  }, []);

  const setTicketFilters = useCallback((filters: Partial<GlobalState['ticketFilters']>) => {
    setState(prev => ({
      ...prev,
      ticketFilters: { ...prev.ticketFilters, ...filters },
    }));
  }, []);

  const resetTicketFilters = useCallback(() => {
    setState(prev => ({
      ...prev,
      ticketFilters: defaultState.ticketFilters,
    }));
  }, []);

  const toggleSidebar = useCallback(() => {
    setState(prev => ({ ...prev, sidebarOpen: !prev.sidebarOpen }));
  }, []);

  const setActiveModal = useCallback((modal: string | null) => {
    setState(prev => ({ ...prev, activeModal: modal }));
  }, []);

  const value: GlobalContextType = {
    ...state,
    setProperty,
    clearProperty,
    setBuilding,
    setFloor,
    clearBuildingFloor,
    setCurrentView,
    setTicketFilters,
    resetTicketFilters,
    toggleSidebar,
    setActiveModal,
  };

  return (
    <GlobalContext.Provider value={value}>
      {children}
    </GlobalContext.Provider>
  );
}

export const useGlobal = () => {
  const context = useContext(GlobalContext);
  if (!context) {
    throw new Error('useGlobal must be used within GlobalProvider');
  }
  return context;
};
